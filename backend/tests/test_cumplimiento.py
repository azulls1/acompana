"""Cada requisito del enunciado se comprueba contra el contenido y se MIDE en el .docx/.pdf entregados."""
import re
import zipfile

import pytest

PASOS = {f"P{i}" for i in range(1, 8)}
PUNTOS = {f"S{i}" for i in range(1, 5)}
FORMATO = {f"F{i}" for i in range(1, 7)}


def _por_id(req):
    return {q["id"]: q for q in req}


def test_todos_los_requisitos_se_cumplen(sin_base):
    from app import cumplimiento
    req = cumplimiento.requisitos()
    fallan = [(q["id"], q["evidencia"]) for q in req if not q["cumplido"]]
    assert not fallan, fallan
    assert {q["id"] for q in req} == PASOS | PUNTOS | FORMATO


def test_los_siete_pasos_traen_su_evidencia_medida(sin_base):
    from app import cumplimiento
    q = _por_id(cumplimiento.requisitos())
    assert "(World Health Organization [WHO], 2003)" in q["P1"]["evidencia"]
    assert "4 funciones computacionales" in q["P2"]["evidencia"]
    assert "4 de 4 apartados" in q["P3"]["evidencia"] and "Adonai → emoción" in q["P3"]["evidencia"]
    assert "4 párrafos «Modelo cognitivo»" in q["P4"]["evidencia"]
    assert "5 imágenes" in q["P5"]["evidencia"] and "Adaptado de" in q["P5"]["evidencia"]
    assert "4 párrafos «Transferencia a la IA»" in q["P6"]["evidencia"] and "5 pasos" in q["P6"]["evidencia"]
    assert "2 párrafos de integración" in q["P7"]["evidencia"]
    assert all(q[f"P{i}"]["grupo"] == "Los 7 pasos" for i in range(1, 8))


def test_el_modelo_de_alto_nivel_se_valida_con_atributos_y_relaciones(sin_base):
    from app import cumplimiento
    s2 = _por_id(cumplimiento.requisitos())["S2"]
    assert s2["cumplido"] and "5 objetos con 16 atributos" in s2["evidencia"]
    assert "Persona: id, rostro, ánimo" in s2["evidencia"] and "Una persona tiene muchas tomas" in s2["evidencia"]


def test_once_referencias_con_cursiva_y_doi_medidas_en_el_docx(sin_base):
    from app import cumplimiento
    s4 = _por_id(cumplimiento.requisitos())["S4"]
    assert s4["cumplido"] and s4["evidencia"].startswith("11 referencias")
    assert "11 con la cursiva APA medida" in s4["evidencia"] and "4 con DOI" in s4["evidencia"]


def test_formato_leido_del_propio_documento(sin_base):
    from app import cumplimiento
    d = cumplimiento._documento()
    assert d["fuente"] == "Calibri" and d["puntos"] == 12 and abs(d["interlineado"] - 1.5) < 0.01
    assert d["paginas"] == 5 and d["imagenes"] == 5
    cuerpo = d["formato"]["cuerpo"]
    assert cuerpo["caracteres"] > 5000 and cuerpo["conformes"] == cuerpo["caracteres"]  # todo el cuerpo: Calibri 12 a 1,5
    assert set(d["fuentes_pdf"]) <= {"Calibri", "Calibri-Bold", "Calibri-Italic", "Calibri-BoldItalic"}


def test_la_tabla_y_los_pies_a_10_pt_son_un_aviso_no_una_falla(sin_base):
    from app import cumplimiento
    q = _por_id(cumplimiento.requisitos())
    f6 = q["F6"]
    assert f6["cumplido"] and f6["aviso"] and f6["grupo"] == "Formato"
    assert "tabla: Calibri 10 pt · interlineado 1" in f6["evidencia"] and "pies de figura" in f6["evidencia"]
    assert not any(x["aviso"] for i, x in q.items() if i != "F6")  # los demás son cumple o falla, nunca aviso
    fmt = cumplimiento._documento()["formato"]
    assert set(fmt["tabla"]["puntos"]) == {10.0} and set(fmt["tabla"]["interlineados"]) == {1.0}
    assert set(fmt["pie"]["interlineados"]) == {1.0} and 10.0 in fmt["pie"]["puntos"]


def test_las_cinco_paginas_las_cinco_figuras_y_los_cuatro_integrantes(sin_base):
    from app import cumplimiento
    q = _por_id(cumplimiento.requisitos())
    assert q["F1"]["cumplido"] and q["F1"]["evidencia"].startswith("5 páginas")
    assert q["F4"]["cumplido"] and "5 imágenes" in q["F4"]["evidencia"] and "1, 2, 3, 4, 5 en el PDF" in q["F4"]["evidencia"]
    assert q["F5"]["cumplido"] and q["F5"]["evidencia"].startswith("4 de 4 integrantes")


def test_la_concordancia_compara_todos_los_bloques_de_texto(sin_base, contenido):
    from app import cumplimiento
    bloques = cumplimiento._bloques_del_portal(contenido)
    nombres = [n for n, _ in bloques]
    # no solo la conclusión: encabezado, problema, tabla, las cuatro funciones, pies, integración, modelo de alto nivel y referencias
    for esperado in ("título", "problema 1", "tabla 1, fila 4, responsable", "función emocion: tecnologías", "función motora: pie de la figura 2",
                     "unificado 2", "modelo de alto nivel", "pie de la figura 5", "conclusión", "referencia 11"):
        assert esperado in nombres, esperado
    assert len(bloques) >= 60
    f3 = _por_id(cumplimiento.requisitos())["F3"]
    assert f3["cumplido"] and f3["evidencia"].startswith(f"{len(bloques)} de {len(bloques)} bloques")


@pytest.mark.parametrize("campo,cambio", [
    ("conclusion", lambda c: c.__setitem__("conclusion", "Otra conclusión distinta.")),
    ("problema", lambda c: c["problema"].__setitem__(0, c["problema"][0] + " Texto que el documento no tiene.")),
    ("tecnologías", lambda c: c["funciones"]["motora"].__setitem__("tecnologias", "Nada que ver.")),
    ("pie", lambda c: c["funciones"]["memoria"]["pie"].__setitem__("nota", "Elaboración propia.")),
    ("modelo alto nivel", lambda c: c.__setitem__("modelo_alto_nivel", c["modelo_alto_nivel"] + " Algo más.")),
    ("referencia", lambda c: c["referencias"].__setitem__(5, c["referencias"][5] + " (otra edición)")),
])
def test_cualquier_bloque_distinto_rompe_la_concordancia(sin_base, contenido, monkeypatch, campo, cambio):
    from app import consultas, cumplimiento
    cambio(contenido)
    monkeypatch.setattr(consultas, "contenido", lambda: contenido)
    f3 = _por_id(cumplimiento.requisitos())["F3"]
    assert not f3["cumplido"] and "faltan" in f3["evidencia"], campo


def test_detecta_un_texto_que_no_esta_en_el_documento(sin_base, contenido, monkeypatch):
    from app import consultas, cumplimiento
    contenido["funciones"]["emocion"]["algoritmo"] = "Un algoritmo distinto que el documento no dice."
    monkeypatch.setattr(consultas, "contenido", lambda: contenido)
    p6 = next(q for q in cumplimiento.requisitos() if q["id"] == "P6")
    assert not p6["cumplido"]


def _docx_modificado(origen, destino, cambio):
    with zipfile.ZipFile(origen) as z, zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as out:
        for item in z.infolist():
            datos = z.read(item.filename)
            if item.filename == "word/document.xml":
                datos = cambio(datos.decode()).encode()
            out.writestr(item, datos)


def test_mide_de_verdad_el_formato_un_cuerpo_a_11_pt_falla(sin_base, monkeypatch, tmp_path):
    """Si el cuerpo se sale de Calibri 12, el requisito F2 falla: la medición lee los párrafos, no solo el estilo Normal."""
    from app import config, cumplimiento
    base = config.config().dir_entregables
    destino = tmp_path / "documento"
    destino.mkdir()
    for f in (base / "documento").glob("Actividad2_Grupal_Equipo2073F.*"):
        if f.suffix == ".pdf":
            (destino / f.name).write_bytes(f.read_bytes())
    docx = next((base / "documento").glob("*.docx"))
    # El primer párrafo de cuerpo de la sección 1 pasa a 11 pt por formato directo
    def a_11pt(xml):
        i = xml.index("Muchas personas mayores")
        j = xml.rindex("<w:r>", 0, i)
        return xml[:j] + '<w:r><w:rPr><w:sz w:val="22"/></w:rPr>' + xml[j + len("<w:r>"):]
    _docx_modificado(docx, destino / docx.name, a_11pt)
    monkeypatch.setenv("ENTREGABLES_DIR", str(tmp_path))
    config.config.cache_clear()
    f2 = _por_id(cumplimiento.requisitos())["F2"]
    assert not f2["cumplido"]
    n, total = map(int, re.match(r"(\d+) de (\d+) caracteres", f2["evidencia"]).groups())
    assert 0 < n < total


def test_sin_el_docx_no_falla_y_marca_los_requisitos_como_no_cumplidos(sin_base, monkeypatch, tmp_path):
    """Un clon sin ../entregable no debe dar error 500: los requisitos que dependen del documento quedan sin cumplir."""
    from app import config, cumplimiento
    monkeypatch.setenv("ENTREGABLES_DIR", str(tmp_path))
    config.config.cache_clear()
    req = cumplimiento.requisitos()
    assert req and not any(q["cumplido"] for q in req if q["id"] in {"P1", "P2", "P3", "P4", "P5", "P6", "P7", "S1", "S2", "S4"})
    assert not any(q["id"].startswith("F") for q in req)  # el formato no se puede comprobar sin documento
