"""Cada requisito del enunciado se comprueba contra el contenido y el .docx/.pdf entregados."""


def test_todos_los_requisitos_se_cumplen(sin_base):
    from app import cumplimiento
    req = cumplimiento.requisitos()
    fallan = [(q["id"], q["evidencia"]) for q in req if not q["cumplido"]]
    assert not fallan, fallan
    ids = {q["id"] for q in req}
    assert {f"P{i}" for i in range(1, 8)} | {f"S{i}" for i in range(1, 5)} | {"F1", "F2", "F3"} <= ids


def test_formato_leido_del_propio_documento(sin_base):
    from app import cumplimiento
    d = cumplimiento._documento()
    assert d["fuente"] == "Calibri" and d["puntos"] == 12 and abs(d["interlineado"] - 1.5) < 0.01
    assert 1 <= d["paginas"] <= cumplimiento.MAX_PAGINAS and d["imagenes"] >= 5


def test_detecta_un_texto_que_no_esta_en_el_documento(sin_base, contenido, monkeypatch):
    from app import consultas, cumplimiento
    contenido["funciones"]["emocion"]["algoritmo"] = "Un algoritmo distinto que el documento no dice."
    monkeypatch.setattr(consultas, "contenido", lambda: contenido)
    p6 = next(q for q in cumplimiento.requisitos() if q["id"] == "P6")
    assert not p6["cumplido"]


def test_sin_el_docx_no_falla_y_marca_los_requisitos_como_no_cumplidos(sin_base, monkeypatch, tmp_path):
    """Un clon sin ../entregable no debe dar error 500: los requisitos que dependen del documento quedan sin cumplir."""
    from app import config, cumplimiento
    monkeypatch.setenv("ENTREGABLES_DIR", str(tmp_path))
    config.config.cache_clear()
    req = cumplimiento.requisitos()
    assert req and not any(q["cumplido"] for q in req if q["id"] in {"P1", "P2", "P3", "P4", "P6", "P7", "S2", "S4"})
    assert not any(q["id"].startswith("F") for q in req)  # el formato no se puede comprobar sin documento
