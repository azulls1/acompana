"""La API del portal: contenido, simulador (sin estado en el servidor), seguridad de las escrituras y descargas."""
import pytest
from fastapi.testclient import TestClient

CAB = {"X-Requested-With": "portal-acompana"}


@pytest.fixture
def cliente(sin_base):
    from app import main
    return TestClient(main.app)


def test_contenido_es_el_del_documento(cliente, contenido):
    r = cliente.get("/api/contenido").json()
    assert r["funciones"].keys() == {"percepcion", "motora", "memoria", "emocion"}
    assert r["conclusion"] == contenido["conclusion"] and len(r["referencias"]) == 10
    assert [i["funcion"] for i in r["integrantes"]] == ["percepcion", "motora", "memoria", "emocion"]


def test_modelo_expone_objetos_y_parametros(cliente):
    m = cliente.get("/api/modelo").json()
    assert [o["nombre"] for o in m["objetos"]] == ["Persona", "Medicamento", "Toma", "Situación", "Acción"]
    assert m["parametros"]["umbral_malestar"] == 0.8 and m["parametros"]["bateria_baja"] == 20
    assert {e["id"] for e in m["escenarios"]} >= {"normal", "malestar", "reflejo", "bateria", "bateria_dosis", "envase"}
    assert {p: v["accion_optima"] for p, v in m["perfiles"].items()} == {"receptiva": "insistir", "reacia": "avisar", "sensible": "esperar"}


def test_los_escenarios_de_ejemplo_producen_lo_que_dicen(cliente):
    esperado = {"reflejo": "paro", "malestar": "avisar", "bateria": "recargar", "envase": "esperar"}
    for e in cliente.get("/api/modelo").json()["escenarios"]:
        r = cliente.post("/api/simulador/paso", json={"escenario": e["escenario"]}, headers=CAB).json()
        if e["id"] in esperado:
            assert r["accion"]["clave"] == esperado[e["id"]], e["id"]


def test_las_escrituras_exigen_la_cabecera_del_portal(cliente):
    for ruta in ("/api/simulador/paso", "/api/simulador/entrenamiento", "/api/entregables/generar"):
        assert cliente.post(ruta, json={}).status_code == 403


def test_paso_devuelve_el_rastro_completo(cliente):
    r = cliente.post("/api/simulador/paso", json={}, headers=CAB).json()
    assert r["ruta"] == ["percepcion", "memoria", "emocion", "seleccion", "motora"]
    assert {"situacion", "pasos", "pizarra", "opciones", "metas", "accion", "memoria"} <= r.keys()


def test_refuerzo_ciclo_completo_sin_estado_en_el_servidor(cliente):
    cuerpo = {"escenario": {"franja": "tarde"}, "accion": "insistir", "resultado": "se_altero"}
    r1 = cliente.post("/api/simulador/refuerzo", json=cuerpo, headers=CAB).json()
    assert r1["refuerzo"]["delta"] < 0 and "Q ←" in r1["refuerzo"]["formula"]
    # La memoria vuelve al navegador y se manda otra vez: el valor sigue bajando
    r2 = cliente.post("/api/simulador/refuerzo", json={**cuerpo, "memoria": r1["memoria"]}, headers=CAB).json()
    assert r2["refuerzo"]["despues"] < r1["refuerzo"]["despues"] and r2["refuerzo"]["visitas"] == 2
    # Otra petición sin memoria no ve nada de lo anterior
    r3 = cliente.post("/api/simulador/paso", json={"escenario": {"franja": "tarde"}}, headers=CAB).json()
    assert not r3["valores_aprendidos"]


@pytest.mark.parametrize("cuerpo", [{"escenario": {"polaridad": "furiosa"}}, {"escenario": {"intensidad": 2}},
                                    {"escenario": {"bateria": -1}}, {"escenario": {"contacto": "golpe"}}])
def test_valida_el_escenario(cliente, cuerpo):
    assert cliente.post("/api/simulador/paso", json=cuerpo, headers=CAB).status_code == 422


def test_refuerzo_rechaza_acciones_que_no_son_del_marcador(cliente):
    r = cliente.post("/api/simulador/refuerzo", json={"accion": "paro", "resultado": "acepto"}, headers=CAB)
    assert r.status_code == 422


def test_memoria_con_demasiadas_situaciones_se_rechaza(cliente):
    memoria = {"valores": {f"s{i}": {"insistir": 0, "esperar": 0, "avisar": 0} for i in range(201)}}
    assert cliente.post("/api/simulador/paso", json={"memoria": memoria}, headers=CAB).status_code == 422


def test_entrenamiento_con_celery_en_modo_inmediato(cliente, monkeypatch):
    from app import consultas
    from app.celery_app import celery
    celery.conf.update(task_always_eager=True, task_store_eager_result=False)
    guardado = {}
    monkeypatch.setattr(consultas, "crear_entrenamiento", lambda p: {"id": "e1", "estado": "pendiente"})
    monkeypatch.setattr(consultas, "asignar_tarea_entrenamiento", lambda *a: None)
    monkeypatch.setattr(consultas, "completar_entrenamiento", lambda eid, r, ms: guardado.update(id=eid, r=r))
    monkeypatch.setattr(consultas, "purgar_entrenamientos", lambda *a: None)
    r = cliente.post("/api/simulador/entrenamiento", json={"perfil": "sensible", "episodios": 100}, headers=CAB)
    assert r.status_code == 202 and r.json()["id"] == "e1"
    assert guardado["id"] == "e1" and guardado["r"]["perfil"] == "sensible" and len(guardado["r"]["curva"]) == 10


def test_entrenamiento_valida_los_limites(cliente):
    for cuerpo in ({"episodios": 5}, {"episodios": 5000}, {"perfil": "otra"}, {"epsilon": 0.9}):
        assert cliente.post("/api/simulador/entrenamiento", json=cuerpo, headers=CAB).status_code == 422


def test_cumplimiento_via_api(cliente):
    req = cliente.get("/api/cumplimiento").json()
    assert req and all(q["cumplido"] for q in req)


def test_solo_se_sirven_archivos_del_catalogo(cliente, monkeypatch):
    from app import consultas
    monkeypatch.setattr(consultas, "entregable_por_ruta",
                        lambda ruta: {"ruta": ruta} if ruta.startswith(("documento/", "figuras/", "../")) else None)
    assert cliente.get("/api/entregables/archivo", params={"ruta": "documento/Actividad2_Grupal_Equipo2073F.pdf"}).status_code == 200
    assert cliente.get("/api/entregables/archivo", params={"ruta": "../../etc/passwd"}).status_code == 404
    assert cliente.get("/api/entregables/archivo", params={"ruta": "secreto.txt"}).status_code == 404


def test_no_se_ofrece_la_version_de_revision(sin_base):
    from app import config
    nombres = [p.name for p in config.config().dir_entregables.rglob("*") if p.is_file()]
    assert nombres and not any("REVISION" in n.upper() for n in nombres)


def test_docs_interactivas_apagadas(cliente):
    assert cliente.get("/docs").status_code == 404 and cliente.get("/openapi.json").status_code == 404


def test_una_memoria_llena_cabe_en_el_limite_de_cuerpo_de_traefik():
    """deploy/stack.yml limita el cuerpo de la API (acompana-cuerpo): la memoria más grande que acepta la API debe caber."""
    import json
    import re
    from pathlib import Path
    from app import main, simulador

    limite = int(re.search(r"maxRequestBodyBytes=(\d+)", (Path(__file__).resolve().parents[2] / "deploy" / "stack.yml").read_text()).group(1))
    valores = {f"Medicamento A|manana|negativa_media_{i:03d}": {"insistir": -0.123456, "esperar": 0.123456, "avisar": -0.654321} for i in range(200)}
    episodios = [{"n": i, "situacion": f"Medicamento A|manana|negativa_media_{i:03d}", "accion": "insistir", "resultado": "se_altero",
                  "recompensa": -1.0, "antes": 0.123456, "despues": -0.123456} for i in range(simulador.EPISODIOS_MAX)]
    cuerpo = {"escenario": {}, "memoria": {"valores": valores, "visitas": {k: 99 for k in valores}, "episodios": episodios},
              "accion": "insistir", "resultado": "acepto"}
    assert len(json.dumps(cuerpo)) < limite
    assert main.MemoriaIn(**cuerpo["memoria"]).valores  # y la API la acepta
