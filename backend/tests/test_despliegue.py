"""Despliegue: deploy/deploy.sh, deploy/stack.yml y las migraciones. No hay Docker ni Postgres en las pruebas, así que
se comprueba el texto de los archivos y, donde se puede, se ejecuta el fragmento de bash que importa."""
import re
import subprocess
from pathlib import Path

import pytest
import yaml

DEV = Path(__file__).resolve().parents[2]
DEPLOY = (DEV / "deploy" / "deploy.sh").read_text(encoding="utf-8")
STACK = yaml.safe_load((DEV / "deploy" / "stack.yml").read_text(encoding="utf-8"))
ESQUEMA = (DEV / "db" / "migraciones" / "001_esquema.sql").read_text(encoding="utf-8")


def _comando_de_seguridad() -> str:
    """El comando de deploy.sh que aplica 002_seguridad.sql, con sus continuaciones (hasta el cierre del `if`)."""
    m = re.search(r"^(if [^\n]*002_seguridad\.sql[^\n]*\n.*?^fi)$|^(psql_ [^\n]*002_seguridad\.sql[^\n]*)$", DEPLOY, re.M | re.S)
    assert m, "deploy.sh ya no aplica 002_seguridad.sql"
    return m.group(1) or m.group(2)


# ── 1. La migración de seguridad no puede ignorar su error ───────────────────────────────────────
def test_la_migracion_de_seguridad_no_ignora_su_error():
    comando = _comando_de_seguridad()
    assert not re.search(r"\|\|\s*true\s*$", comando.splitlines()[0]), "un `|| true` sobre todo el pipeline descarta el error de psql"
    # Se ejecuta el fragmento con un psql_ que falla: el script debe terminar con error antes de seguir
    guion = f"""set -euo pipefail
ACOMPANA_DB_PASSWORD=x
psql_() {{ echo "ERROR: falla simulada" >&2; return 3; }}
{comando}
echo SIGUE_EL_DESPLIEGUE
"""
    r = subprocess.run(["bash", "-c", guion], capture_output=True, text=True, cwd=DEV)
    assert r.returncode != 0 and "SIGUE_EL_DESPLIEGUE" not in r.stdout


def test_la_migracion_de_seguridad_sigue_si_solo_hay_avisos():
    """El filtro de NOTICE no debe tumbar el despliegue cuando psql termina bien y grep no deja nada."""
    guion = f"""set -euo pipefail
ACOMPANA_DB_PASSWORD=x
psql_() {{ echo "NOTICE: ya existe" >&2; return 0; }}
{_comando_de_seguridad()}
echo SIGUE_EL_DESPLIEGUE
"""
    r = subprocess.run(["bash", "-c", guion], capture_output=True, text=True, cwd=DEV)
    assert r.returncode == 0 and "SIGUE_EL_DESPLIEGUE" in r.stdout


def test_las_tablas_nacen_con_rls_y_sin_privilegios_en_la_misma_transaccion():
    """La RLS y el REVOKE van en 001_esquema.sql, antes del commit que crea las tablas."""
    cuerpo = ESQUEMA.split("begin;", 1)[1].rsplit("commit;", 1)[0]
    tablas = re.findall(r'create table if not exists public\."(Acompana_\w+)"', cuerpo)
    assert len(tablas) >= 4
    for t in tablas:
        assert re.search(rf'alter table public\."{t}"\s+enable row level security', cuerpo), t
        assert re.search(rf'alter table public\."{t}"\s+force row level security', cuerpo), t
        assert re.search(rf'revoke all on public\."{t}"\s+from anon, authenticated', cuerpo), t
        # y después de crearla, no antes
        assert cuerpo.index(f'create table if not exists public."{t}"') < cuerpo.index(f'revoke all on public."{t}"')


# ── 5. Redis no pierde trabajos aceptados ────────────────────────────────────────────────────────
def test_redis_no_desaloja_y_persiste_en_un_volumen():
    redis = STACK["services"]["redis"]
    cmd = " ".join(redis["command"])
    assert "--maxmemory-policy noeviction" in cmd and "allkeys" not in cmd
    assert "--appendonly yes" in cmd
    montajes = redis.get("volumes", [])
    assert any(str(v).endswith(":/data") and str(v).startswith("redis_datos") for v in montajes)
    assert "redis_datos" in STACK["volumes"]


# ── 10. La verificación final falla si el portal falla ───────────────────────────────────────────
def test_la_verificacion_final_usa_curl_fail_con_reintentos():
    finales = [l for l in DEPLOY.splitlines() if l.lstrip().startswith("curl") and "$DOMINIO" in l]
    assert len(finales) == 2 and any("/api/health" in l for l in finales)
    for l in finales:
        for opcion in ("--fail", "--retry 10", "--retry-delay 3", "--retry-all-errors"):
            assert opcion in l, f"falta {opcion} en: {l}"


# ── 9. /api/simulador/paso tiene un límite propio, más holgado que el de las escrituras pesadas ─────────────
def _etiquetas_api() -> dict[str, str]:
    etiquetas = {}
    for linea in STACK["services"]["api"]["deploy"]["labels"]:
        clave, _, valor = str(linea).partition("=")
        etiquetas[clave.removeprefix("traefik.")] = valor
    return etiquetas


def _por_segundo(mw: str) -> float:
    et = _etiquetas_api()
    periodo = et[f"http.middlewares.{mw}.ratelimit.period"]
    segundos = float(periodo[:-1]) * {"s": 1, "m": 60, "h": 3600}[periodo[-1]]
    return float(et[f"http.middlewares.{mw}.ratelimit.average"]) / segundos


def test_el_paso_del_simulador_tiene_su_propio_router_y_limite():
    et = _etiquetas_api()
    regla = et["http.routers.acompana-api-paso.rule"]
    assert "/api/simulador/paso" in regla and "Method(`POST`)" in regla
    assert "acompana-limite-paso" in et["http.routers.acompana-api-paso.middlewares"].split(",")
    assert "acompana-limite-escritura" not in et["http.routers.acompana-api-paso.middlewares"]
    # Debe ganarle al router de escrituras (priority más alta) o su regla nunca se aplica
    assert int(et["http.routers.acompana-api-paso.priority"]) > int(et["http.routers.acompana-api-escritura.priority"])
    assert et["http.routers.acompana-api-paso.service"] == "acompana-api"


def test_el_limite_del_paso_es_mas_holgado_que_el_de_las_escrituras_pesadas():
    et = _etiquetas_api()
    assert _por_segundo("acompana-limite-paso") > _por_segundo("acompana-limite-escritura")
    assert int(et["http.middlewares.acompana-limite-paso.ratelimit.burst"]) > int(et["http.middlewares.acompana-limite-escritura.ratelimit.burst"])
    # Alcanza para el recálculo normal: el frontend espera 250 ms entre peticiones, es decir, 4 por segundo sostenidas
    assert _por_segundo("acompana-limite-paso") >= 4
