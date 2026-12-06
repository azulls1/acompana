"""Generación del ZIP de entregables: reserva atómica del paquete pendiente y publicación atómica del archivo.
No hay Postgres en las pruebas: la tabla se simula con un diccionario que respeta el índice único parcial
«Acompana_paquetes_un_pendiente» (un solo paquete con estado = 'pendiente')."""
import re
import threading
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

CAB = {"X-Requested-With": "portal-acompana"}
DEV = Path(__file__).resolve().parents[2]


class TablaFalsa:
    """Imita las sentencias de consultas.reservar_paquete sobre una tabla en memoria, con el cerrojo que da el índice único."""

    def __init__(self):
        self.filas, self.cerrojo, self.n = [], threading.Lock(), 0

    def uno(self, sql, params=()):
        s = " ".join(sql.split())
        with self.cerrojo:  # cada sentencia es atómica, como en Postgres
            if s.startswith("update") and "interval '2 minutes'" in s:
                return None
            if s.startswith("insert") and "default values" in s:
                if "on conflict do nothing" in s and any(f["estado"] == "pendiente" for f in self.filas):
                    return None
                self.n += 1
                self.filas.append({"id": f"p{self.n}", "estado": "pendiente"})
                return dict(self.filas[-1])
            if s.startswith("select") and "estado = 'pendiente'" in s:
                return next((dict(f) for f in self.filas if f["estado"] == "pendiente"), None)
        raise AssertionError(f"sentencia no prevista: {s[:80]}")


@pytest.fixture
def tabla(monkeypatch):
    from app import consultas
    t = TablaFalsa()
    monkeypatch.setattr(consultas, "uno", t.uno)
    return t


# ── Reserva atómica ──────────────────────────────────────────────────────────────────────────────
def test_dos_reservas_seguidas_comparten_el_mismo_paquete(tabla):
    from app import consultas
    a, nuevo_a = consultas.reservar_paquete()
    b, nuevo_b = consultas.reservar_paquete()
    assert nuevo_a and not nuevo_b and a["id"] == b["id"] and len(tabla.filas) == 1


def test_reservas_simultaneas_crean_un_solo_paquete(tabla):
    from app import consultas
    salida, barrera = [], threading.Barrier(12)

    def pedir():
        barrera.wait()
        salida.append(consultas.reservar_paquete())

    hilos = [threading.Thread(target=pedir) for _ in range(12)]
    [h.start() for h in hilos]
    [h.join() for h in hilos]
    assert sum(1 for _, nuevo in salida if nuevo) == 1 and len({p["id"] for p, _ in salida}) == 1 and len(tabla.filas) == 1


def test_la_reserva_no_es_consultar_y_luego_insertar():
    """La sentencia de reserva debe resolver el conflicto en la base (ON CONFLICT), no en Python."""
    import inspect
    from app import consultas
    fuente = inspect.getsource(consultas.reservar_paquete)
    assert "on conflict do nothing" in fuente
    esquema = (DEV / "db" / "migraciones" / "001_esquema.sql").read_text(encoding="utf-8")
    assert re.search(r'create unique index if not exists "Acompana_paquetes_un_pendiente"[^;]*where estado = \'pendiente\'', esquema)


def test_el_endpoint_no_consulta_y_luego_inserta(sin_base, monkeypatch, tmp_path):
    """Dos POST seguidos: el primero encola, el segundo reutiliza; y nunca se usa el par consultar/insertar de antes."""
    from app import config, consultas, main, tareas

    monkeypatch.setenv("PAQUETES_DIR", str(tmp_path))
    config.config.cache_clear()
    pendiente = {}
    encolados = []

    def reservar():
        if pendiente:
            return pendiente, False
        pendiente.update(id="pk1", estado="pendiente")
        return dict(pendiente), True

    monkeypatch.setattr(consultas, "reservar_paquete", reservar)
    monkeypatch.setattr(consultas, "ultimo_paquete", lambda: None)
    monkeypatch.setattr(consultas, "asignar_tarea_paquete", lambda *a: None)
    monkeypatch.setattr(consultas, "paquete_en_curso", lambda: pytest.fail("consultar y luego insertar deja una ventana de carrera"))
    monkeypatch.setattr(consultas, "crear_paquete", lambda: pytest.fail("consultar y luego insertar deja una ventana de carrera"))
    monkeypatch.setattr(tareas.generar_entregable, "apply_async", lambda args, task_id: encolados.append(args) or type("R", (), {"id": task_id}))
    c = TestClient(main.app)
    r1 = c.post("/api/entregables/generar", headers=CAB)
    r2 = c.post("/api/entregables/generar", headers=CAB)
    assert r1.status_code == r2.status_code == 202
    assert r1.json() == {"paquete_id": "pk1"} and r2.json() == {"paquete_id": "pk1", "reutilizado": True}
    assert encolados == [["pk1"]]


# ── Publicación atómica del archivo ──────────────────────────────────────────────────────────────
@pytest.fixture
def entorno_zip(sin_base, monkeypatch, tmp_path):
    from app import config, consultas
    origen = tmp_path / "entregables"
    origen.mkdir()
    (origen / "a.txt").write_text("hola")
    (origen / "b.txt").write_text("mundo")
    paquetes = tmp_path / "paquetes"
    monkeypatch.setenv("ENTREGABLES_DIR", str(origen))
    monkeypatch.setenv("PAQUETES_DIR", str(paquetes))
    config.config.cache_clear()
    registro = {"completados": [], "fallos": []}
    monkeypatch.setattr(consultas, "entregables", lambda: [{"ruta": "a.txt", "sha256": "1" * 64}, {"ruta": "b.txt", "sha256": "2" * 64}])
    monkeypatch.setattr(consultas, "completar_paquete", lambda *a: registro["completados"].append(a))
    monkeypatch.setattr(consultas, "fallar_paquete", lambda *a: registro["fallos"].append(a))
    monkeypatch.setattr(consultas, "purgar_paquetes", lambda *a: None)
    monkeypatch.setattr(consultas, "paquetes_recientes", lambda *a: [])
    yield paquetes, registro
    config.config.cache_clear()


def test_el_zip_se_escribe_en_part_y_se_publica_completo(entorno_zip, monkeypatch):
    from app import tareas
    paquetes, registro = entorno_zip
    vistos = []
    escribir = zipfile.ZipFile.write

    def espiar(self, *a, **k):
        vistos.append(sorted(p.name for p in paquetes.iterdir()))  # lo que ve otro proceso mientras se escribe
        return escribir(self, *a, **k)

    monkeypatch.setattr(zipfile.ZipFile, "write", espiar)
    r = tareas.generar_entregable("abcdef12-0000")
    assert vistos and all(len(v) == 1 and v[0].endswith(".zip.part") for v in vistos), vistos
    finales = sorted(p.name for p in paquetes.iterdir())
    assert finales == [r["archivo"]] and r["archivo"].endswith(".zip")  # sin restos «.part»
    with zipfile.ZipFile(paquetes / r["archivo"]) as z:
        assert z.testzip() is None and "Acompana_Actividad2/MANIFIESTO_SHA256.txt" in z.namelist()
    assert registro["completados"] and not registro["fallos"]


def test_si_falla_la_escritura_no_queda_ni_zip_ni_part(entorno_zip, monkeypatch):
    from app import tareas
    paquetes, registro = entorno_zip

    def romper(self, *a, **k):
        raise OSError("disco lleno")

    monkeypatch.setattr(zipfile.ZipFile, "write", romper)
    with pytest.raises(OSError):
        tareas.generar_entregable("abcdef12-0000")
    assert list(paquetes.iterdir()) == [] and registro["fallos"] and not registro["completados"]


def test_la_purga_ignora_los_part_y_respeta_los_zip_recien_publicados(tmp_path, monkeypatch):
    from app import consultas, tareas
    monkeypatch.setattr(consultas, "purgar_paquetes", lambda *a: None)
    monkeypatch.setattr(consultas, "paquetes_recientes", lambda *a: [{"archivo": "vigente.zip"}])
    viejo = time.time() - tareas.GRACIA_HUERFANOS - 60
    archivos = {"vigente.zip": viejo, "huerfano_viejo.zip": viejo, "huerfano_nuevo.zip": time.time(),
                "en_escritura.zip.part": viejo}  # un .part nunca se purga, aunque parezca viejo
    import os
    for nombre, t in archivos.items():
        (tmp_path / nombre).write_text("x")
        os.utime(tmp_path / nombre, (t, t))
    tareas._purgar(tmp_path)
    assert sorted(p.name for p in tmp_path.iterdir()) == ["en_escritura.zip.part", "huerfano_nuevo.zip", "vigente.zip"]
