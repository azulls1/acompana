"""El contenido que el portal publica es el del documento corregido: modelo de alto nivel con atributos y relaciones,
once referencias con cursivas y DOI, pies de figura APA y la cita de la OMS. Todo sale de fuente/contenido.py."""
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

DEV = Path(__file__).resolve().parents[2]


@pytest.fixture
def cliente(sin_base):
    from app import main
    return TestClient(main.app)


def test_la_copia_de_la_fuente_es_la_de_la_actividad():
    """dev/fuente/contenido.py es copia de ../fuente/contenido.py; si la actividad existe, no pueden diferir."""
    origen = DEV.parent / "fuente" / "contenido.py"
    if not origen.exists():
        pytest.skip("clon sin la carpeta de la actividad")
    assert (DEV / "fuente" / "contenido.py").read_bytes() == origen.read_bytes()


def test_la_api_trae_el_modelo_de_alto_nivel_con_atributos_y_relaciones(cliente):
    r = cliente.get("/api/contenido").json()
    assert [o["nombre"] for o in r["modelo_objetos"]] == ["Persona", "Toma", "Medicamento", "Situación", "Acción"]
    assert {o["nombre"]: o["atributos"] for o in r["modelo_objetos"]}["Situación"] == ["persona", "medicamento", "franja", "estado"]
    texto = r["modelo_alto_nivel"]
    assert "Persona (id, rostro, ánimo)" in texto and "Una persona tiene muchas tomas" in texto and "valores Q" in texto


def test_los_objetos_del_documento_son_los_que_el_portal_programa(cliente):
    """El esbozo del documento y backend/app/modelo.py nombran los mismos cinco objetos."""
    doc = {o["nombre"] for o in cliente.get("/api/contenido").json()["modelo_objetos"]}
    portal = {o["nombre"] for o in cliente.get("/api/modelo").json()["objetos"]}
    assert doc == portal and len(doc) == 5


def test_hay_once_referencias_con_cursivas_y_doi(cliente):
    r = cliente.get("/api/contenido").json()
    assert len(r["referencias"]) == len(r["referencias_apa"]) == 11
    assert not any("*" in x for x in r["referencias"])  # el texto plano es el del documento, sin marcas
    for plana, segmentos in zip(r["referencias"], r["referencias_apa"]):
        assert "".join(s["t"] for s in segmentos) == plana
        assert any(s.get("cursiva") for s in segmentos), plana  # todas llevan título o revista en cursiva (APA 7)
    urls = [s["url"] for seg in r["referencias_apa"] for s in seg if s.get("url")]
    assert sum(u.startswith("https://doi.org/") for u in urls) == 4 and len(urls) == 5  # 4 DOI y la dirección de la OMS


def test_las_referencias_nuevas_estan(cliente):
    refs = " ".join(cliente.get("/api/contenido").json()["referencias"])
    for esperado in ("(Eds.). (2013)", "Obra original publicada en 1988", "World Health Organization. (2003)",
                     "G. P. Putnam's Sons", "S0079-7421(08)60422-3", "S0079-7421(08)60452-1"):
        assert esperado in refs, esperado


def test_el_problema_cita_a_la_oms_y_los_pies_son_apa(cliente):
    r = cliente.get("/api/contenido").json()
    assert "(World Health Organization [WHO], 2003)" in r["problema"][0]
    pies = [v["pie"] for v in r["funciones"].values()] + [r["pie_unificado"]]
    assert [p["numero"] for p in pies] == [1, 2, 3, 4, 5]
    assert all(p["titulo"].endswith(".") and p["nota"] for p in pies)
    assert all(p["nota"].startswith("Adaptado de") for p in pies[:4]) and pies[4]["nota"] == "Elaboración propia."


def test_las_citas_secundarias_y_la_frase_de_tecnologias(cliente):
    r = cliente.get("/api/contenido").json()
    assert "Miller, 1956, como se citó en UNIR, 2026" in r["funciones"]["memoria"]["algoritmo"]
    assert "Hull, 1943, como se citó en UNIR, 2026" in r["unificado"][1]
    assert r["unificado"][0].count("Tecnologías:") == 1 and "árbol de comportamiento" in r["unificado"][0]
    assert "Ellis y Young (1988/1992)" in r["funciones"]["percepcion"]["modelo"]
    # los cuatro textos reescritos de las funciones
    assert all(len(v["modelo"]) > 200 and len(v["algoritmo"]) > 200 and v["tecnologias"].endswith(".") for v in r["funciones"].values())


def test_el_motor_mantiene_el_atajo_del_reflejo_con_el_rotulo_del_documento(cliente):
    r = cliente.get("/api/contenido").json()
    assert r["funciones"]["motora"]["reflejo"] == "Reflejo: sensor de fuerza o de proximidad → paro inmediato"
    assert "sensor de fuerza o de proximidad" in r["funciones"]["motora"]["algoritmo"]


def test_el_simulador_usa_los_mismos_rotulos_que_el_documento():
    from app import simulador as S
    r = S.simular(S.Escenario(contacto="obstaculo"))
    assert "sensor de fuerza o de proximidad" in r["pasos"][0]["titulo"]
    e = S.simular(S.Escenario(envase_reconocido=False))
    assert any("memoria a largo plazo" in d for d in e["pasos"][0]["detalle"])


def test_la_semilla_sql_lleva_el_contenido_nuevo():
    sql = (DEV / "db" / "migraciones" / "003_contenido.sql").read_text(encoding="utf-8")
    assert "modelo_alto_nivel" in sql and "referencias_apa" in sql and "pie_unificado" in sql
    assert len(re.findall(r"https://doi\.org/", sql)) >= 4
