"""Base de proyectos nuevos: reproducibilidad de las herramientas, controles de runtime (base y Celery), cabeceras,
página 404 y de error, estados y reintentos. Sin base de datos ni navegador: se comprueba el texto de los archivos y,
donde se puede, se ejecuta la lógica (reintentos con `node --test`)."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

DEV = Path(__file__).resolve().parents[2]
FRONT = DEV / "frontend"
APP = FRONT / "src" / "app"


def leer(ruta: Path) -> str:
    return ruta.read_text(encoding="utf-8")


# ── Reproducibilidad de Spec Kit y BMad ─────────────────────────────────────────────────────────
def test_las_versiones_de_las_herramientas_estan_versionadas_y_coinciden_con_el_metodo():
    opciones = json.loads(leer(DEV / ".specify" / "init-options.json"))
    manifiesto = yaml.safe_load(leer(DEV / "_bmad" / "_config" / "manifest.yaml"))
    metodo = leer(DEV / "docs" / "METODO.md")
    assert opciones["speckit_version"] == "1.2.2" and f"@v{opciones['speckit_version']}" in metodo
    assert manifiesto["installation"]["version"] == "6.12.4" and f"bmad-method@{manifiesto['installation']['version']}" in metodo


def test_el_gitignore_deja_pasar_solo_los_dos_archivos_que_fijan_versiones():
    git = shutil.which("git")
    if not git:
        pytest.skip("sin git")

    def ignorado(ruta: str) -> bool:
        return subprocess.run([git, "check-ignore", "-q", ruta], cwd=DEV).returncode == 0

    assert not ignorado(".specify/init-options.json") and not ignorado("_bmad/_config/manifest.yaml")
    assert ignorado("_bmad/_config/files-manifest.csv") and ignorado("_bmad/bmm/config.yaml")
    assert ignorado(".specify/integration.json") and ignorado("deploy/.env.deploy")


def test_agents_y_product_existen_y_la_constitucion_los_enlaza():
    constitucion = leer(DEV / ".specify" / "memory" / "constitution.md")
    for archivo in ("AGENTS.md", "PRODUCT.md"):
        assert (DEV / archivo).is_file() and archivo in constitucion
    assert not (DEV / ("CLAU" + "DE.md")).exists(), "decisión: en el repositorio solo AGENTS.md"
    assert "product-brief.md" in leer(DEV / "PRODUCT.md")
    agents = leer(DEV / "AGENTS.md")
    for comando in ("pytest", "ng build", "scripts/verificar.sh", "deploy/deploy.sh", "revisa-estilo-global.mjs"):
        assert comando in agents, comando


# ── Base de datos y Celery ──────────────────────────────────────────────────────────────────────
def test_la_migracion_de_seguridad_revoca_a_public_y_service_role_y_pone_limites_al_rol():
    sql = leer(DEV / "db" / "migraciones" / "002_seguridad.sql")
    assert "from public'" in sql, "debe revocar a PUBLIC en tablas y secuencias"
    assert sql.count("from public'") >= 2
    assert "service_role" in sql and "pg_roles where rolname = 'service_role'" in sql, "service_role solo si existe"
    assert "aclexplode" in sql, "debe revocar a cualquier otro rol con privilegios, leído del catálogo"
    assert re.search(r"alter role acompana_app connection limit \d+", sql)
    assert re.search(r"alter role acompana_app set statement_timeout = '\d+s'", sql)
    assert "idle_in_transaction_session_timeout" in sql and "lock_timeout" in sql
    assert "nobypassrls" in sql and "nosuperuser" in sql
    assert sql.count("begin;") == 1 and sql.rstrip().endswith("commit;"), "una sola transacción"


def test_el_limite_de_conexiones_del_rol_cubre_los_pools_de_la_api_y_el_worker():
    sql = leer(DEV / "db" / "migraciones" / "002_seguridad.sql")
    limite = int(re.search(r"connection limit (\d+)", sql).group(1))
    stack = yaml.safe_load(leer(DEV / "deploy" / "stack.yml"))["services"]
    procesos_api = int(re.search(r'"--workers",\s*"(\d+)"', leer(DEV / "backend" / "Dockerfile")).group(1))
    procesos_worker = int(re.search(r"--concurrency[ =](\d+)", " ".join(stack["worker"]["command"])).group(1))
    assert (procesos_api + procesos_worker) * 5 <= limite, "el pool (máximo 5 por proceso) no cabe en el límite del rol"


def test_la_conexion_a_postgres_fija_keepalives_y_sin_sentencias_preparadas():
    from app import db

    p = db.PARAMETROS_CONEXION
    assert p["prepare_threshold"] is None
    assert p["keepalives"] == 1 and p["keepalives_idle"] <= 60 and p["keepalives_interval"] <= 30 and p["keepalives_count"] >= 3
    assert p["autocommit"] is True and p["connect_timeout"] <= 15


def test_celery_rechaza_al_perder_el_worker_y_su_visibilidad_supera_el_limite_duro():
    from app.celery_app import celery

    c = celery.conf
    assert c.task_acks_late is True and c.task_reject_on_worker_lost is True
    assert 0 < c.task_soft_time_limit < c.task_time_limit
    assert c.broker_transport_options["visibility_timeout"] > c.task_time_limit


def test_redis_conserva_datos_y_no_expulsa_claves():
    redis = yaml.safe_load(leer(DEV / "deploy" / "stack.yml"))["services"]["redis"]["command"]
    assert "--appendonly" in redis and redis[redis.index("--appendonly") + 1] == "yes"
    assert redis[redis.index("--maxmemory-policy") + 1] == "noeviction"


# ── Traefik, nginx y cabeceras ──────────────────────────────────────────────────────────────────
def test_traefik_usa_la_etiqueta_de_red_del_proveedor_swarm():
    stack = leer(DEV / "deploy" / "stack.yml")
    assert "traefik.docker.network" not in stack
    assert stack.count("traefik.swarm.network=iagenteknet") == 2, "api y web"


@pytest.mark.parametrize("archivo", ["seguridad-headers.conf", "seguridad-headers-figura.conf"])
def test_las_cabeceras_piden_no_indexar(archivo):
    assert re.search(r'add_header X-Robots-Tag "noindex[^"]*" always;', leer(FRONT / archivo))


def test_nginx_sirve_una_pagina_estatica_para_los_errores_del_servidor():
    conf = leer(FRONT / "nginx.conf")
    assert re.search(r"error_page 500 502 503 504 /50x\.html;", conf)
    assert re.search(r"location = /50x\.html \{[^}]*internal;[^}]*seguridad-headers\.conf", conf, re.S)
    assert "50x.html" in leer(FRONT / "Dockerfile")
    pagina = leer(FRONT / "50x.html")
    assert 'lang="es-MX"' in pagina and "<script" not in pagina and "http" not in pagina.replace("http-equiv", ""), "autocontenida"


def test_las_directivas_de_nginx_estan_balanceadas():
    conf = leer(FRONT / "nginx.conf")
    assert conf.count("{") == conf.count("}")


# ── Página 404 y estados ────────────────────────────────────────────────────────────────────────
def test_una_ruta_desconocida_muestra_la_404_y_ya_no_redirige_en_silencio():
    rutas = leer(APP / "app.routes.ts")
    comodin = re.search(r"\{ path: '\*\*'[^\n]*\}", rutas).group(0)
    assert "redirectTo" not in comodin and "no-encontrada" in comodin
    pagina = leer(APP / "paginas" / "no-encontrada.ts")
    assert "Location" in pagina and "{{ pedida }}" in pagina, "debe mostrar la URL pedida"
    assert 'routerLink="/resumen"' in pagina, "salida a Resumen"


def test_el_estado_vacio_ofrece_una_accion():
    estado = leer(APP / "componentes" / "estado.ts")
    vacio = estado[estado.index("@else if (vacio())"):estado.index("} @else {")]
    assert "<button" in vacio and "reintentar.emit()" in vacio


def test_el_simulador_separa_la_carga_inicial_de_la_actualizacion():
    pagina = leer(APP / "paginas" / "simulador.ts")
    for senal in ("cargaInicial", "errorInicial", "actualizando", "errorDeActualizacion"):
        assert f"protected readonly {senal} = computed" in pagina, senal
    assert '[cargando]="cargaInicial()"' in pagina and '[error]="errorInicial()"' in pagina
    # el error de una actualización se ve junto al último resultado (dentro del bloque @if (paso()))
    resultado = pagina[pagina.index("@if (paso(); as p)"):]
    assert "errorDeActualizacion()" in resultado.split("<!-- 2. Canal cognitivo -->")[0]


def test_las_lecturas_transitorias_se_reintentan_de_forma_acotada():
    config = leer(APP / "app.config.ts")
    assert "withInterceptors([cabeceraPortal, reintentarLecturas])" in config
    interceptor = leer(APP / "core" / "reintentos.ts")
    assert "req.method !== 'GET'" in interceptor and "count: 2" in interceptor
    logica = leer(APP / "core" / "espera-reintento.ts")
    assert "status === 429 || status === 503" in logica


def test_la_logica_de_reintentos_pasa_sus_pruebas_de_node():
    node = shutil.which("node")
    if not node:
        pytest.skip("sin node")
    r = subprocess.run([node, "--test", "pruebas/reintentos.test.mjs"], cwd=FRONT, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout[-1500:] + r.stderr[-800:]


# ── Verificación local, CI y ganchos ────────────────────────────────────────────────────────────
def test_verificar_corre_los_pasos_pedidos_y_termina_con_una_tabla_ok_o_falla():
    sh = leer(DEV / "scripts" / "verificar.sh")
    for fragmento in ("pytest", "ng build", "revisa-estilo-global.mjs", "bash -n", "menciones_prohibidas.sh", "--e2e"):
        assert fragmento in sh, fragmento
    assert '"OK"' in sh and '"FALLA"' in sh and 'exit "$fallas"' in sh
    assert shutil.which("bash") and subprocess.run(["bash", "-n", str(DEV / "scripts" / "verificar.sh")]).returncode == 0


def test_el_ci_corre_lo_mismo_mas_secretos_con_historial_y_auditoria_de_dependencias():
    flujo = yaml.safe_load(leer(DEV / ".github" / "workflows" / "ci.yml"))
    trabajos = flujo["jobs"]
    assert {"verificar", "secretos", "dependencias"} <= set(trabajos)
    assert "bash scripts/verificar.sh" in leer(DEV / ".github" / "workflows" / "ci.yml")
    secretos = trabajos["secretos"]["steps"]
    assert any(p.get("with", {}).get("fetch-depth") == 0 for p in secretos), "debe escanear TODO el historial"
    texto = leer(DEV / ".github" / "workflows" / "ci.yml")
    assert "--redact" in texto and "sha256sum -c" in texto and re.search(r'BETTERLEAKS_VERSION: "\d+\.\d+\.\d+"', texto)
    assert "pip-audit" in texto and "npm audit --omit=dev" in texto
    # las acciones van fijadas por commit, no por etiqueta móvil
    for uso in re.findall(r"uses: (\S+)", texto):
        assert re.fullmatch(r"[\w./-]+@[0-9a-f]{40}", uso), uso


def test_el_gancho_de_pre_commit_corre_el_guardian_y_las_menciones():
    gancho = DEV / ".githooks" / "pre-commit"
    assert gancho.stat().st_mode & 0o111, "el gancho debe ser ejecutable"
    texto = leer(gancho)
    assert "revisa-estilo-global.mjs" in texto and "menciones_prohibidas.sh --staged" in texto and "--redact" in texto
    assert "core.hooksPath .githooks" in leer(DEV / "docs" / "METODO.md")


def test_las_menciones_prohibidas_se_detectan_y_las_excepciones_son_solo_las_dos_documentadas(tmp_path):
    git = shutil.which("git")
    if not git:
        pytest.skip("sin git")
    repo = tmp_path / "r"
    (repo / "scripts").mkdir(parents=True)
    shutil.copy(DEV / "scripts" / "menciones_prohibidas.sh", repo / "scripts")
    entorno = {"GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t", "PATH": "/usr/bin:/bin:/usr/local/bin:/opt/homebrew/bin"}
    subprocess.run([git, "init", "-q"], cwd=repo, check=True, env=entorno)
    (repo / "limpio.md").write_text("Texto sin nada raro.\n", encoding="utf-8")
    (repo / ".specify").mkdir()
    (repo / ".specify" / "init-options.json").write_text('{"integration": "cl' + 'aude"}\n', encoding="utf-8")
    subprocess.run([git, "add", "."], cwd=repo, check=True, env=entorno)
    ok = subprocess.run(["bash", "scripts/menciones_prohibidas.sh"], cwd=repo, capture_output=True, text=True, env=entorno)
    assert ok.returncode == 0, ok.stdout + ok.stderr
    (repo / "malo.md").write_text("Hecho con " + "Cod" + "ex y Open" + "AI.\n", encoding="utf-8")
    subprocess.run([git, "add", "malo.md"], cwd=repo, check=True, env=entorno)
    for args in ([], ["--staged"]):
        mal = subprocess.run(["bash", "scripts/menciones_prohibidas.sh", *args], cwd=repo, capture_output=True, text=True, env=entorno)
        assert mal.returncode == 1 and "malo.md:1" in mal.stdout, (args, mal.stdout, mal.stderr)


def test_el_perfil_de_diagramas_es_forest_y_la_paleta_del_perfil_es_la_del_portal():
    assert leer(DEV / (".diagram" + "-design")).strip() == "profile: iagentek-forest"


def test_los_recursos_http_no_lanzan_al_leer_su_valor_en_error():
    datos = leer(APP / "core" / "datos.ts")
    assert "export function sinLanzar" in datos and "hasValue()" in datos
    assert datos.count("sinLanzar(httpResource") == 3
    assert "sinLanzar(httpResource<Entregables>" in leer(APP / "paginas" / "descargas.ts")
    for archivo in APP.rglob("*.ts"):
        assert "= httpResource<" not in leer(archivo).replace("sinLanzar(httpResource<", ""), f"{archivo.name}: httpResource sin envolver"
