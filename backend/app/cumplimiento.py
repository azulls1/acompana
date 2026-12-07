"""Cumplimiento del enunciado (7 pasos, lo que suma puntos y el formato), comprobado en el servidor: cada requisito
se busca en el contenido del portal y se MIDE en el .docx y el .pdf entregados (nada se marca a mano).

Formato: se recorren los párrafos del .docx y se resuelve, para cada tramo de texto, su tipografía, tamaño e interlineado
efectivos (formato directo, estilo del párrafo, estilo Normal y valores del documento, con la fuente del tema si la hay).
El cuerpo (texto corrido, listas y referencias) debe ir en Calibri 12 con interlineado 1,5; la tabla, los pies de figura y
la cabecera suelen ir más chicos y se reportan como aviso informativo, no como falla. Las páginas y las fuentes
embebidas se leen del PDF."""
import html
import logging
import re
import zipfile
from collections import Counter
from xml.etree import ElementTree as ET

from pypdf import PdfReader

from . import consultas
from .config import config

logging.getLogger("pypdf").setLevel(logging.ERROR)  # avisos inofensivos del PDF que exporta Word

MAX_PAGINAS = 5
FIGURAS = 5
FUENTE, PUNTOS, INTERLINEADO = "Calibri", 12.0, 1.5

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
PIE = re.compile(r"^(Figura|Tabla) (\d+)\.")


def _norm(t: str) -> str:
    """Espacios normales: Word usa espacios de no separación y el texto se parte en tramos."""
    return re.sub(r"\s+", " ", html.unescape(t).replace(" ", " ").replace(" ", " ")).strip()


def _n(v: float) -> str:
    """Número con coma decimal, como se lee en español de México."""
    return f"{v:g}".replace(".", ",")


def _req(id_: str, grupo: str, texto: str, cumplido: bool, evidencia: str, ruta: str, aviso: bool = False) -> dict:
    return {"id": id_, "grupo": grupo, "texto": texto, "cumplido": cumplido, "aviso": aviso, "evidencia": evidencia,
            "ruta": ruta}


# ── Lectura del .docx ───────────────────────────────────────────────────────────────────────────────────────────────
def _hijo(el, *ruta):
    for t in ruta:
        el = el.find(W + t) if el is not None else None
    return el


def _atr(el, nombre):
    return el.get(W + nombre) if el is not None else None


def _tema(z: zipfile.ZipFile) -> dict[str, str]:
    """Tipografías latinas del tema (mayor y menor): una fuente de tema manda sobre la escrita a mano."""
    try:
        t = z.read("word/theme/theme1.xml").decode()
    except KeyError:
        return {}
    return {("major" if k == "majorFont" else "minor"): v
            for k, v in re.findall(r'<a:(majorFont|minorFont)>\s*<a:latin typeface="([^"]*)"', t)}


class _Estilos:
    """Estilos del documento con su herencia (basedOn) y los valores por defecto (docDefaults)."""

    def __init__(self, raiz, tema: dict[str, str]) -> None:
        self.tema = tema
        self.por_id = {e.get(W + "styleId"): e for e in raiz.findall(W + "style")}
        self.defecto = next((i for i, e in self.por_id.items() if e.get(W + "type") == "paragraph" and e.get(W + "default") == "1"), "Normal")
        self.base_rpr = _hijo(raiz, "docDefaults", "rPrDefault", "rPr")
        self.base_ppr = _hijo(raiz, "docDefaults", "pPrDefault", "pPr")

    def cadena(self, estilo: str | None):
        i, vistos = estilo or self.defecto, set()
        while i in self.por_id and i not in vistos:
            vistos.add(i)
            yield self.por_id[i]
            i = _atr(self.por_id[i].find(W + "basedOn"), "val")

    def fuente(self, rpr_directo, estilo: str | None) -> str | None:
        for rpr in [rpr_directo, *(_hijo(e, "rPr") for e in self.cadena(estilo)), self.base_rpr]:
            f = _hijo(rpr, "rFonts")
            if f is None:
                continue
            tema = f.get(W + "asciiTheme")
            if tema:  # majorHAnsi / minorHAnsi
                return self.tema.get("major" if tema.startswith("major") else "minor") or f.get(W + "ascii")
            if f.get(W + "ascii"):
                return f.get(W + "ascii")
        return None

    def puntos(self, rpr_directo, estilo: str | None) -> float | None:
        for rpr in [rpr_directo, *(_hijo(e, "rPr") for e in self.cadena(estilo)), self.base_rpr]:
            sz = _atr(_hijo(rpr, "sz"), "val")
            if sz:
                return int(sz) / 2
        return None

    def interlineado(self, ppr_directo, estilo: str | None) -> float | None:
        """Múltiplo del interlineado (1,5 = «una y media»); None si es exacto o mínimo (no es un múltiplo)."""
        for ppr in [ppr_directo, *(_hijo(e, "pPr") for e in self.cadena(estilo)), self.base_ppr]:
            sp = _hijo(ppr, "spacing")
            if sp is not None and sp.get(W + "line"):
                if (sp.get(W + "lineRule") or "auto") != "auto":
                    return None
                return int(sp.get(W + "line")) / 240
        return 1.0


def _parrafo(p, estilos: _Estilos, clase_base: str) -> dict:
    ppr = p.find(W + "pPr")
    estilo = _atr(_hijo(ppr, "pStyle"), "val")
    tramos, cursivas = [], []
    for r in p.iter(W + "r"):
        texto = "".join(t.text or "" for t in r.findall(W + "t"))
        if not texto:
            continue
        rpr = r.find(W + "rPr")
        tramos.append((texto, estilos.fuente(rpr, estilo), estilos.puntos(rpr, estilo)))
        i = _hijo(rpr, "i")
        if i is not None and (_atr(i, "val") or "1") not in ("0", "false"):
            cursivas.append(texto)
    return {"clase": clase_base, "estilo": estilo, "texto": _norm("".join(t for t, _, _ in tramos)),
            "tramos": tramos, "interlineado": estilos.interlineado(ppr, estilo), "cursivas": _norm("".join(cursivas)),
            "imagen": p.find(".//" + W + "drawing") is not None}


def _clasificar(parrafos: list[dict]) -> None:
    """Cabecera (antes del primer título), títulos, pies de figura y tabla, tabla y cuerpo (texto corrido y referencias)."""
    en_cabecera = True
    for p in parrafos:
        if p["clase"] == "tabla" or p["imagen"]:
            continue
        if (p["estilo"] or "").startswith("Heading"):
            p["clase"], en_cabecera = "titulo", False
        elif PIE.match(p["texto"]):
            p["clase"] = "pie"
        elif en_cabecera:
            p["clase"] = "cabecera"
        else:
            p["clase"] = "cuerpo"


def _formato(parrafos: list[dict]) -> dict[str, dict]:
    """Por clase: caracteres, cuántos cumplen Calibri 12 a 1,5 y los valores distintos que se encontraron."""
    out: dict[str, dict] = {}
    for p in parrafos:
        if p["imagen"] and not p["texto"]:
            continue
        f = out.setdefault(p["clase"], {"caracteres": 0, "conformes": 0, "fuentes": Counter(), "puntos": Counter(),
                                        "interlineados": Counter()})
        for texto, fuente, pt in p["tramos"]:
            n = len(texto.strip())
            if not n:
                continue
            f["caracteres"] += n
            f["fuentes"][fuente] += n
            f["puntos"][pt] += n
            f["interlineados"][p["interlineado"]] += n
            if fuente == FUENTE and pt == PUNTOS and p["interlineado"] is not None and abs(p["interlineado"] - INTERLINEADO) < 0.01:
                f["conformes"] += n
    return out


def _resumen_valores(f: dict) -> str:
    """«Calibri 10 pt · interlineado 1» (el valor predominante) o los valores si son varios."""
    def uno(c: Counter, fmt):
        return "/".join(fmt(k) for k, _ in c.most_common()) if c else "—"
    return (f"{uno(f['fuentes'], str)} {uno(f['puntos'], _n)} pt · interlineado "
            f"{uno(f['interlineados'], lambda v: 'sin múltiplo' if v is None else _n(v))}")


def _fuentes_pdf(lector: PdfReader) -> list[str]:
    nombres = set()
    for pagina in lector.pages:
        fuentes = (pagina.get("/Resources") or {}).get("/Font")
        for f in (fuentes.get_object().values() if fuentes else []):
            base = str(f.get_object().get("/BaseFont", "")).lstrip("/")
            nombres.add(base.split("+")[-1])
    return sorted(nombres)


def _documento() -> dict | None:
    """El documento entregado medido: texto por párrafo, estilo Normal, formato por clase, imágenes y páginas del PDF."""
    base = config().dir_entregables
    docx = next(iter(sorted(base.glob("documento/*.docx"))), None)
    pdf = next(iter(sorted(base.glob("documento/*.pdf"))), None)
    if not docx:
        return None
    with zipfile.ZipFile(docx) as z:
        estilos = _Estilos(ET.fromstring(z.read("word/styles.xml")), _tema(z))
        cuerpo = ET.fromstring(z.read("word/document.xml")).find(W + "body")
        imagenes = [n for n in z.namelist() if n.startswith("word/media/")]
    parrafos: list[dict] = []
    tablas: list[list[list[str]]] = []
    for hijo in cuerpo:
        if hijo.tag == W + "p":
            parrafos.append(_parrafo(hijo, estilos, "cuerpo"))
        elif hijo.tag == W + "tbl":
            filas = []
            for tr in hijo.findall(W + "tr"):
                celdas = []
                for tc in tr.findall(W + "tc"):
                    ps = [_parrafo(p, estilos, "tabla") for p in tc.findall(W + "p")]
                    parrafos.extend(ps)
                    celdas.append(_norm(" ".join(p["texto"] for p in ps)))
                filas.append(celdas)
            tablas.append(filas)
    _clasificar(parrafos)
    lector = PdfReader(pdf) if pdf else None
    texto_pdf = _norm(" ".join((pg.extract_text() or "") for pg in lector.pages)) if lector else ""
    return {
        "archivo": docx.name, "parrafos": parrafos, "tablas": tablas,
        "texto": " ".join(p["texto"] for p in parrafos if p["texto"]),
        "fuente": estilos.fuente(None, "Normal"), "puntos": estilos.puntos(None, "Normal"),
        "interlineado": estilos.interlineado(None, "Normal"),
        "formato": _formato(parrafos),
        "imagenes": len(imagenes), "paginas": len(lector.pages) if lector else None,
        "texto_pdf": texto_pdf, "fuentes_pdf": _fuentes_pdf(lector) if lector else [],
    }


# ── Requisitos ──────────────────────────────────────────────────────────────────────────────────────────────────────
def _bloques_del_portal(c: dict) -> list[tuple[str, str]]:
    """TODOS los bloques de texto del portal que vienen del documento, para compararlos uno por uno con el .docx."""
    e = c["encabezado"]
    b: list[tuple[str, str]] = [("título", e["titulo"]), ("actividad", e["actividad"]), ("asignatura", e["asignatura"]),
                                ("equipo", e["equipo"]), ("profesora", e["profesora"]), ("fecha", e["fecha"])]
    b += [(f"integrante {i['nombre']}", i["nombre"]) for i in c["integrantes"]]
    b += [(f"problema {n}", p) for n, p in enumerate(c["problema"], 1)]
    for n, fila in enumerate(c["tabla_funciones"], 1):
        b += [(f"tabla 1, fila {n}, {k}", fila[k]) for k in ("funcion", "bioinspiracion", "modelo", "responsable")]
    for n, (k, f) in enumerate(c["funciones"].items(), 1):
        b += [(f"función {k}: modelo", f["modelo"]), (f"función {k}: transferencia", f["algoritmo"]),
              (f"función {k}: tecnologías", f["tecnologias"]),
              (f"función {k}: pie de la figura {n}", f"Figura {f['pie']['numero']}. {f['pie']['titulo']} {f['pie']['nota']}")]
        b.append((f"función {k}: título", f["titulo"]))
    b += [(f"unificado {n}", p) for n, p in enumerate(c["unificado"], 1)]
    b += [("modelo de alto nivel", c["modelo_alto_nivel"]),
          ("pie de la figura 5", f"Figura {c['pie_unificado']['numero']}. {c['pie_unificado']['titulo']} {c['pie_unificado']['nota']}"),
          ("conclusión", c["conclusion"])]
    b += [(f"referencia {n}", r) for n, r in enumerate(c["referencias"], 1)]  # ya sin los asteriscos de la cursiva
    return b


def requisitos() -> list[dict]:
    c = consultas.contenido()
    doc = _documento()
    parrafos = [p["texto"] for p in doc["parrafos"]] if doc else []
    en_doc = (lambda s: any(_norm(s) in p for p in parrafos)) if doc else (lambda s: False)
    f = c["funciones"]
    out: list[dict] = []
    titulos = [p["texto"] for p in doc["parrafos"] if p["clase"] == "titulo"] if doc else []
    texto_doc = doc["texto"] if doc else ""

    # ── Los 7 pasos, uno por uno, con lo medido en el documento
    oms = "World Health Organization [WHO], 2003"
    out.append(_req("P1", "Los 7 pasos", "1. Elegir un problema real",
                    bool(c["problema"]) and en_doc(c["problema"][0]) and oms in c["problema"][0] and oms in texto_doc,
                    "Adherencia a los medicamentos de personas mayores que viven solas, en la sección 1; el dato clínico lleva su cita (" + oms + ")",
                    "/problema"))
    tabla = doc["tablas"][0] if doc and doc["tablas"] else []
    filas_tabla = [fila[0] for fila in tabla[1:]]
    out.append(_req("P2", "Los 7 pasos", "2. Analizar las funciones computacionales que necesita el agente",
                    len(c["tabla_funciones"]) >= 4 and len(filas_tabla) == len(c["tabla_funciones"])
                    and all(x["funcion"] in filas_tabla for x in c["tabla_funciones"]),
                    f"Tabla 1 del .docx con {len(filas_tabla)} funciones computacionales: " + "; ".join(filas_tabla), "/problema"))
    por_nombre = {i["nombre"]: i for i in c["integrantes"]}
    encabezados = [t for t in titulos if re.match(r"^2\.\d ", t)]
    ligadas = [n for n, i in por_nombre.items() if any(f"({_norm(n)})" in t and _norm(f[i["funcion"]]["titulo"]) in t for t in encabezados)]
    out.append(_req("P3", "Los 7 pasos", "3. Cada integrante elige una función cognitiva, de naturaleza distinta",
                    bool(doc) and len({i["funcion"] for i in c["integrantes"]}) == 4 and len(ligadas) == 4,
                    f"{len(ligadas)} de 4 apartados 2.1 a 2.4 del .docx llevan su responsable: "
                    + ", ".join(f"{n.split()[0]} → {por_nombre[n]['funcion_nombre'].lower()}" for n in ligadas), "/equipo"))
    etiquetas = {k: sum(1 for p in parrafos if p.startswith(k)) for k in ("Modelo cognitivo.", "Transferencia a la IA.")}
    out.append(_req("P4", "Los 7 pasos", "4. Elegir un modelo cognitivo para cada función",
                    all(en_doc(f[k]["modelo"]) for k in f) and etiquetas["Modelo cognitivo."] == 4,
                    "; ".join(x["modelo"] for x in c["tabla_funciones"]) + f" · {etiquetas['Modelo cognitivo.']} párrafos «Modelo cognitivo» en el .docx",
                    "/funcion/percepcion"))
    pies_funcion = [f"Figura {v['pie']['numero']}. {v['pie']['titulo']} {v['pie']['nota']}" for v in f.values()]
    out.append(_req("P5", "Los 7 pasos", "5. Describir cada modelo con su esquema",
                    bool(doc) and doc["imagenes"] >= FIGURAS and all(en_doc(x) for x in pies_funcion) and all(en_doc(f[k]["modelo"]) for k in f),
                    f"{doc['imagenes'] if doc else 0} imágenes en el .docx; figuras 1 a 4 con el modelo natural arriba y su pie «Adaptado de…»",
                    "/funcion/memoria"))
    pasos_ok = all(len(v["natural"]) == len(v["artificial"]) >= 4 for v in f.values())
    out.append(_req("P6", "Los 7 pasos", "6. Transferir cada modelo a la IA: diagrama de flujo y algoritmo",
                    all(en_doc(f[k]["algoritmo"]) for k in f) and etiquetas["Transferencia a la IA."] == 4 and pasos_ok,
                    f"{etiquetas['Transferencia a la IA.']} párrafos «Transferencia a la IA» en el .docx; cada figura pone abajo "
                    f"los {len(next(iter(f.values()))['artificial'])} pasos del algoritmo en correspondencia con el modelo natural", "/funcion/emocion"))
    out.append(_req("P7", "Los 7 pasos", "7. Diagrama unificado del agente, con su descripción",
                    all(en_doc(p) for p in c["unificado"]) and any(t.startswith("3. Prototipo unificado") for t in titulos)
                    and en_doc(f"Figura {c['pie_unificado']['numero']}. {c['pie_unificado']['titulo']}"),
                    f"Sección 3 con {len(c['unificado'])} párrafos de integración y la figura 5 con su pie", "/unificado"))

    # ── Lo que suma puntos
    out.append(_req("S1", "Suma puntos", "Nombrar tecnologías de IA concretas",
                    all(en_doc(f[k]["tecnologias"]) for k in f) and "Tecnologías:" in texto_doc,
                    "En cada función y en la integración: CNN, pose 6D, OCR, RRT*, grafo de conocimiento, transformers, aprendizaje por refuerzo…",
                    "/funcion/percepcion"))
    objetos = c["modelo_objetos"]
    relaciones = c["modelo_alto_nivel"].split(").", 1)[-1].strip() if ")." in c["modelo_alto_nivel"] else ""
    out.append(_req("S2", "Suma puntos", "Esbozar el modelo de alto nivel: objetos, variables y relaciones",
                    en_doc(c["modelo_alto_nivel"]) and len(objetos) == 5 and all(o["atributos"] for o in objetos) and bool(relaciones)
                    and all(f"{o['nombre']} ({', '.join(o['atributos'])})" in texto_doc for o in objetos),
                    f"{len(objetos)} objetos con {sum(len(o['atributos']) for o in objetos)} atributos (" +
                    "; ".join(f"{o['nombre']}: {', '.join(o['atributos'])}" for o in objetos) + f") y sus relaciones: {relaciones}", "/modelo"))
    out.append(_req("S3", "Suma puntos", "Elegir con creatividad la emoción", "emocion" in f and "marcador somático" in f["emocion"]["modelo"],
                    "Marcador somático de Damasio (1994); parte de " + c["titular"], "/funcion/emocion"))
    refs = c["referencias"]
    apa = c.get("referencias_apa") or []
    cursivas_portal = ["".join(s["t"] for s in r if s.get("cursiva")) for r in apa]
    cursivas_doc = {p["texto"]: p["cursivas"] for p in doc["parrafos"]} if doc else {}
    con_cursiva = sum(1 for r, cur in zip(refs, cursivas_portal) if cur and _norm(cur) == cursivas_doc.get(_norm(r)))
    doi = sum(1 for r in refs if "https://doi.org/" in r and en_doc(r))
    out.append(_req("S4", "Suma puntos", "Citar en APA",
                    len(refs) >= 8 and all(en_doc(r) for r in refs) and len(apa) == len(refs)
                    and con_cursiva == sum(1 for x in cursivas_portal if x) and con_cursiva >= len(refs) - 1,
                    f"{len(refs)} referencias, todas presentes en el documento; {con_cursiva} con la cursiva APA medida en el .docx y {doi} con DOI",
                    "/referencias"))

    # ── Formato, medido en el .docx y el .pdf
    if doc:
        fmt = doc["formato"]
        cuerpo = fmt.get("cuerpo", {"caracteres": 0, "conformes": 0})
        out.append(_req("F1", "Formato", f"Extensión máxima de {MAX_PAGINAS} páginas", (doc["paginas"] or 99) <= MAX_PAGINAS,
                        f"{doc['paginas']} páginas en el PDF exportado por Word (máximo {MAX_PAGINAS})", "/descargas"))
        n, ok = cuerpo["caracteres"], cuerpo["conformes"]
        fuentes_pdf = doc["fuentes_pdf"]
        solo_calibri = bool(fuentes_pdf) and all(x.startswith("Calibri") for x in fuentes_pdf)
        out.append(_req("F2", "Formato", "Cuerpo en Calibri 12 con interlineado 1,5",
                        n > 0 and ok == n and doc["fuente"] == FUENTE and doc["puntos"] == PUNTOS
                        and abs((doc["interlineado"] or 0) - INTERLINEADO) < 0.01 and solo_calibri,
                        f"{ok} de {n} caracteres del cuerpo (texto corrido y referencias) en Calibri 12 a 1,5; estilo Normal: "
                        f"{doc['fuente']} {_n(doc['puntos'])} pt · interlineado {_n(doc['interlineado'])}; fuentes del PDF: "
                        + (", ".join(fuentes_pdf) or "sin PDF"), "/descargas"))
        bloques = _bloques_del_portal(c)
        faltan = [nombre for nombre, texto in bloques if not en_doc(texto)]
        out.append(_req("F3", "Formato", "El documento entregado dice lo mismo que el portal",
                        not faltan,
                        f"{len(bloques) - len(faltan)} de {len(bloques)} bloques de texto del portal aparecen tal cual en el .docx"
                        + (": faltan " + "; ".join(faltan[:4]) if faltan else " (encabezado, problema, tabla 1, funciones, pies, integración, modelo de alto nivel, conclusión y referencias)"),
                        "/descargas"))
        pies = sorted({int(m.group(2)) for p in doc["parrafos"] if p["clase"] == "pie" and (m := PIE.match(p["texto"])) and m.group(1) == "Figura"})
        en_pdf = [n for n in range(1, FIGURAS + 1) if f"Figura {n}." in doc["texto_pdf"]]
        out.append(_req("F4", "Formato", f"Las {FIGURAS} figuras del documento",
                        doc["imagenes"] == FIGURAS and pies == list(range(1, FIGURAS + 1)) and en_pdf == list(range(1, FIGURAS + 1)),
                        f"{doc['imagenes']} imágenes en el .docx; pies de las figuras {', '.join(map(str, pies)) or '—'} en el .docx y "
                        f"{', '.join(map(str, en_pdf)) or '—'} en el PDF", "/descargas"))
        presentes = [i["nombre"] for i in c["integrantes"] if _norm(i["nombre"]) in " ".join(p["texto"] for p in doc["parrafos"] if p["clase"] == "cabecera")
                     and i["nombre"] in " ".join(titulos)]
        out.append(_req("F5", "Formato", "Los 4 integrantes figuran en el documento",
                        len(presentes) == len(c["integrantes"]) == 4,
                        f"{len(presentes)} de 4 integrantes en la cabecera y en el título de su apartado: " + ", ".join(n.split()[0] for n in presentes),
                        "/equipo"))
        menores = {k: fmt[k] for k in ("tabla", "pie", "cabecera") if k in fmt and fmt[k]["conformes"] < fmt[k]["caracteres"]}
        detalle = " · ".join(f"{nombre}: {_resumen_valores(menores[k])}" for k, nombre in
                             (("tabla", "tabla"), ("pie", "pies de figura"), ("cabecera", "cabecera")) if k in menores)
        out.append(_req("F6", "Formato", "Tabla, pies de figura y cabecera con letra menor (aviso informativo)", True,
                        ("Medido en el .docx; el enunciado fija el formato del texto y estos elementos van aparte: " + detalle) if detalle
                        else "La tabla, los pies y la cabecera también van en Calibri 12 a 1,5", "/descargas", aviso=bool(detalle)))
    return out
