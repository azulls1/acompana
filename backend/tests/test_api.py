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
    assert r["conclusion"] == contenido["conclusion"] and len(r["referencias"]) == 11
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
    escenario = {"franja": "tarde"}
    cuerpo = {"escenario": escenario, "accion": "insistir", "resultado": "se_altero"}
    r1 = cliente.post("/api/simulador/refuerzo", json=cuerpo, headers=CAB).json()
    assert r1["refuerzo"]["delta"] < 0 and "Q ←" in r1["refuerzo"]["formula"]
    # La memoria vuelve al navegador y se manda otra vez: con ella el robot decide otra cosa (insistir ya no es lo primero)
    paso = cliente.post("/api/simulador/paso", json={"escenario": escenario, "memoria": r1["memoria"]}, headers=CAB).json()
    assert paso["accion"]["clave"] == "esperar" and paso["valores_aprendidos"]
    r2 = cliente.post("/api/simulador/refuerzo", json={"escenario": escenario, "memoria": r1["memoria"], "accion": "esperar",
                                                       "resultado": "acepto"}, headers=CAB).json()
    assert r2["refuerzo"]["accion"] == "esperar" and r2["refuerzo"]["visitas"] == 2 and r2["refuerzo"]["delta"] > 0
    # Otra petición sin memoria no ve nada de lo anterior
    r3 = cliente.post("/api/simulador/paso", json={"escenario": escenario}, headers=CAB).json()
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


@pytest.mark.parametrize("nombre,tipo", [
    ("a.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    ("A.DOCX", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    ("leeme.md", "text/markdown; charset=utf-8"),
    ("config.yaml", "text/plain; charset=utf-8"),
    ("config.yml", "text/plain; charset=utf-8"),
    ("doc.pdf", "application/pdf"),
    ("figura.png", "image/png"),
    ("paquete.zip", "application/zip"),
])
@pytest.mark.parametrize("ver", [False, True])
def test_tipo_de_contenido_por_extension(cliente, monkeypatch, tmp_path, nombre, tipo, ver):
    """.docx, .md y .yaml no dependen del tipo que conozca el sistema: salen con su tipo, con descarga y en línea."""
    from app import config, consultas
    (tmp_path / nombre).write_bytes(b"contenido")
    monkeypatch.setenv("ENTREGABLES_DIR", str(tmp_path))
    config.config.cache_clear()
    monkeypatch.setattr(consultas, "entregable_por_ruta", lambda ruta: {"ruta": ruta})
    r = cliente.get("/api/entregables/archivo", params={"ruta": nombre, "ver": ver})
    assert r.status_code == 200 and r.headers["content-type"] == tipo


def test_el_docx_real_del_catalogo_sale_con_su_tipo(cliente, monkeypatch):
    from app import config, consultas
    monkeypatch.setattr(consultas, "entregable_por_ruta", lambda ruta: {"ruta": ruta})
    docx = next(p for p in config.config().dir_entregables.rglob("*.docx"))
    ruta = docx.relative_to(config.config().dir_entregables).as_posix()
    r = cliente.get("/api/entregables/archivo", params={"ruta": ruta})
    assert r.headers["content-type"] == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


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
    claves = sorted(simulador.CLAVES_SITUACION)  # todas las situaciones que el marcador puede tener
    valores = {k: {"insistir": -0.123456, "esperar": 0.123456, "avisar": -0.654321} for k in claves}
    episodios = [{"n": i, "situacion": claves[i % len(claves)], "accion": "insistir", "resultado": "se_altero",
                  "recompensa": -1.0, "antes": 0.123456, "despues": -0.123456} for i in range(simulador.EPISODIOS_MAX)]
    cuerpo = {"escenario": {}, "memoria": {"valores": valores, "visitas": {k: 99 for k in valores}, "episodios": episodios},
              "accion": "insistir", "resultado": "acepto"}
    assert len(json.dumps(cuerpo)) < limite
    assert main.MemoriaIn(**cuerpo["memoria"]).valores  # y la API la acepta


# ── 6. La memoria inválida es un 422, nunca un 500 ───────────────────────────────────────────────
SIT = "Medicamento A|manana|neutra"
VALORES_OK = {"insistir": 0.1, "esperar": 0.2, "avisar": 0.3}
EPISODIO_OK = {"n": 1, "situacion": SIT, "accion": "insistir", "resultado": "acepto", "recompensa": 1.0, "antes": 0.3, "despues": 0.5}

MEMORIAS_INVALIDAS = {
    "valores sin una acción": {"valores": {SIT: {"insistir": 0.1, "esperar": 0.2}}},
    "valores con una acción de más": {"valores": {SIT: {**VALORES_OK, "paro": 1.0}}},
    "valor no numérico": {"valores": {SIT: {**VALORES_OK, "avisar": "mucho"}}},
    "valor booleano": {"valores": {SIT: {**VALORES_OK, "avisar": True}}},
    "valor fuera de rango": {"valores": {SIT: {**VALORES_OK, "avisar": 1e300}}},
    "valores no es un diccionario": {"valores": [VALORES_OK]},
    "situación inventada": {"valores": {"cualquier cosa": VALORES_OK}},
    "visitas con situación inventada": {"visitas": {"cualquier cosa": 1}},
    "visitas negativas": {"visitas": {SIT: -1}},
    "visitas decimales": {"visitas": {SIT: 1.5}},
    "visitas booleanas": {"visitas": {SIT: True}},
    "visitas enormes": {"visitas": {SIT: 10**12}},
    "episodio vacío": {"episodios": [{}]},
    "episodio que no es objeto": {"episodios": ["x"]},
    "episodio sin resultado": {"episodios": [{k: v for k, v in EPISODIO_OK.items() if k != "resultado"}]},
    "episodio con resultado inventado": {"episodios": [{**EPISODIO_OK, "resultado": "gritó"}]},
    "episodio con acción inventada": {"episodios": [{**EPISODIO_OK, "accion": "paro"}]},
    "episodio con situación inventada": {"episodios": [{**EPISODIO_OK, "situacion": "x"}]},
    "episodio con n negativo": {"episodios": [{**EPISODIO_OK, "n": -3}]},
    "episodio con recompensa de texto": {"episodios": [{**EPISODIO_OK, "recompensa": "alta"}]},
    "campo desconocido": {"basura": 1},
}


@pytest.mark.parametrize("memoria", MEMORIAS_INVALIDAS.values(), ids=MEMORIAS_INVALIDAS.keys())
def test_memoria_invalida_es_422_en_paso_y_en_refuerzo(cliente, memoria):
    r = cliente.post("/api/simulador/paso", json={"memoria": memoria}, headers=CAB)
    assert r.status_code == 422, r.text
    r = cliente.post("/api/simulador/refuerzo", json={"memoria": memoria, "accion": "insistir", "resultado": "acepto"}, headers=CAB)
    assert r.status_code == 422, r.text


@pytest.mark.parametrize("valor", ["NaN", "Infinity", "-Infinity"])
def test_memoria_con_numeros_no_finitos_es_422(cliente, valor):
    """JSON no admite NaN ni Infinity, pero Python los lee: el modelo de entrada debe rechazarlos."""
    cuerpo = ('{"memoria": {"valores": {"%s": {"insistir": %s, "esperar": 0, "avisar": 0}}}}' % (SIT, valor))
    r = cliente.post("/api/simulador/paso", content=cuerpo, headers={**CAB, "content-type": "application/json"})
    assert r.status_code == 422, r.text


def test_memoria_valida_con_enteros_y_flotantes_se_acepta(cliente):
    memoria = {"valores": {SIT: {"insistir": 0, "esperar": 1, "avisar": -0.5}}, "visitas": {SIT: 3}, "episodios": [EPISODIO_OK]}
    r = cliente.post("/api/simulador/paso", json={"memoria": memoria}, headers=CAB)
    assert r.status_code == 200 and r.json()["valores_aprendidos"]
    assert r.json()["memoria"]["valores"][SIT]["avisar"] == -0.5


def test_toda_situacion_que_genera_el_motor_es_una_clave_valida():
    """Si el motor crea una clave que la API rechaza, el robot dejaría de poder usar su propia memoria."""
    import itertools
    from app import simulador as S
    for med, franja, pol, inten in itertools.product(S.MEDICAMENTOS, S.FRANJAS, S.POLARIDADES, (0.0, 0.2, 0.34, 0.5, 0.67, 0.99, 1.0)):
        e = S.Escenario(medicamento=med, franja=franja, polaridad=pol, intensidad=inten)
        assert S.situacion(e)["clave"] in S.CLAVES_SITUACION


def test_la_memoria_que_devuelve_el_motor_vuelve_a_entrar_sin_error(cliente):
    memoria = None
    for franja in ("manana", "tarde", "noche"):
        escenario = {"franja": franja, "polaridad": "negativa", "intensidad": 0.5}
        paso = cliente.post("/api/simulador/paso", json={"escenario": escenario, **({"memoria": memoria} if memoria else {})}, headers=CAB).json()
        r = cliente.post("/api/simulador/refuerzo", json={"escenario": escenario, "accion": paso["accion"]["clave"], "resultado": "se_nego",
                                                          **({"memoria": memoria} if memoria else {})}, headers=CAB)
        assert r.status_code == 200, r.text
        memoria = r.json()["memoria"]


# ── 4. El refuerzo solo acepta la acción que el motor decidió ────────────────────────────────────
def _refuerzo(cliente, escenario, accion, memoria=None):
    cuerpo = {"escenario": escenario, "accion": accion, "resultado": "acepto", **({"memoria": memoria} if memoria else {})}
    return cliente.post("/api/simulador/refuerzo", json=cuerpo, headers=CAB)


def test_no_se_refuerza_insistir_despues_de_un_paro(cliente):
    r = _refuerzo(cliente, {"contacto": "obstaculo"}, "insistir")
    assert r.status_code == 422 and "reforzar" in r.json()["detail"]


def test_no_se_refuerza_insistir_con_un_envase_no_reconocido(cliente):
    escenario = {"envase_reconocido": False}
    assert cliente.post("/api/simulador/paso", json={"escenario": escenario}, headers=CAB).json()["accion"]["clave"] == "esperar"
    assert _refuerzo(cliente, escenario, "insistir").status_code == 422
    assert _refuerzo(cliente, escenario, "esperar").status_code == 200


def test_no_se_refuerza_una_accion_distinta_de_la_decidida(cliente):
    escenario = {"polaridad": "positiva", "intensidad": 0.6}  # el marcador prefiere insistir
    assert cliente.post("/api/simulador/paso", json={"escenario": escenario}, headers=CAB).json()["accion"]["clave"] == "insistir"
    assert _refuerzo(cliente, escenario, "avisar").status_code == 422
    assert _refuerzo(cliente, escenario, "insistir").status_code == 200


def test_no_se_refuerza_una_meta_del_robot_aunque_la_accion_sea_valida(cliente):
    escenario = {"hora_dosis": False, "bateria": 10}  # el robot va a recargar
    assert _refuerzo(cliente, escenario, "esperar").status_code == 422


def test_el_refuerzo_se_valida_contra_la_memoria_enviada(cliente):
    """La decisión depende de lo aprendido: tras castigar insistir, el motor decide esperar y insistir ya no se refuerza."""
    escenario = {}
    r1 = _refuerzo(cliente, escenario, "insistir").json()
    memoria = r1["memoria"]
    for _ in range(5):
        r = cliente.post("/api/simulador/refuerzo", json={"escenario": escenario, "memoria": memoria, "accion": cliente.post(
            "/api/simulador/paso", json={"escenario": escenario, "memoria": memoria}, headers=CAB).json()["accion"]["clave"],
            "resultado": "se_altero"}, headers=CAB)
        assert r.status_code == 200
        memoria = r.json()["memoria"]
    decidida = cliente.post("/api/simulador/paso", json={"escenario": escenario, "memoria": memoria}, headers=CAB).json()["accion"]["clave"]
    otra = next(a for a in ("insistir", "esperar", "avisar") if a != decidida)
    assert _refuerzo(cliente, escenario, otra, memoria).status_code == 422
    assert _refuerzo(cliente, escenario, decidida, memoria).status_code == 200


def test_el_atajo_de_malestar_si_se_puede_reforzar_con_avisar(cliente):
    escenario = {"polaridad": "negativa", "intensidad": 0.95}
    assert _refuerzo(cliente, escenario, "avisar").status_code == 200
    assert _refuerzo(cliente, escenario, "insistir").status_code == 422
