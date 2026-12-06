"""Cumplimiento del enunciado (7 pasos, lo que suma puntos y el formato), comprobado en el servidor: cada requisito
se busca en el contenido del portal y en el .docx/.pdf entregados (nada se marca a mano)."""
import html
import logging
import re
import zipfile

from pypdf import PdfReader

from . import consultas
from .config import config

logging.getLogger("pypdf").setLevel(logging.ERROR)  # avisos inofensivos del PDF que exporta Word

MAX_PAGINAS = 5


def _norm(t: str) -> str:
    """Espacios normales: Word usa espacios de no separación y el texto se parte en tramos."""
    return re.sub(r"\s+", " ", html.unescape(t).replace(" ", " ").replace(" ", " ")).strip()


def _req(id_: str, grupo: str, texto: str, cumplido: bool, evidencia: str, ruta: str) -> dict:
    return {"id": id_, "grupo": grupo, "texto": texto, "cumplido": cumplido, "evidencia": evidencia, "ruta": ruta}


def _documento() -> dict | None:
    """Texto, estilo Normal, imágenes y páginas del documento entregado (.docx y su .pdf exportado por Word)."""
    base = config().dir_entregables
    docx = next(iter(sorted(base.glob("documento/*.docx"))), None)
    pdf = next(iter(sorted(base.glob("documento/*.pdf"))), None)
    if not docx:
        return None
    with zipfile.ZipFile(docx) as z:
        estilos = z.read("word/styles.xml").decode()
        documento = z.read("word/document.xml").decode()
        imagenes = [n for n in z.namelist() if n.startswith("word/media/")]
    normal = re.search(r'<w:style [^>]*w:styleId="Normal".*?</w:style>', estilos, re.S)
    bloque = normal.group(0) if normal else ""
    fuente = re.search(r'w:ascii="([^"]+)"', bloque)
    tam = re.search(r'<w:sz w:val="(\d+)"', bloque)
    linea = re.search(r'<w:spacing [^>]*w:line="(\d+)"', bloque)
    texto = "".join(re.findall(r"<w:t(?: [^>]*)?>([^<]*)</w:t>", documento))
    lector = PdfReader(pdf) if pdf else None
    return {"archivo": docx.name, "texto": _norm(texto), "fuente": fuente.group(1) if fuente else None,
            "puntos": int(tam.group(1)) / 2 if tam else None,
            "interlineado": int(linea.group(1)) / 240 if linea else 1.0,
            "imagenes": len(imagenes), "paginas": len(lector.pages) if lector else None}


def _frag(s: str, n: int = 70) -> str:
    return _norm(s)[:n]


def requisitos() -> list[dict]:
    c = consultas.contenido()
    doc = _documento()
    en_doc = (lambda s: _frag(s) in doc["texto"]) if doc else (lambda s: False)
    f = c["funciones"]
    out: list[dict] = []

    out.append(_req("P1", "Los 7 pasos", "1. Elegir un problema real", bool(c["problema"]) and en_doc(c["problema"][0]),
                    "Adherencia a los medicamentos de personas mayores que viven solas, en la sección 1 del documento", "/problema"))
    out.append(_req("P2", "Los 7 pasos", "2. Analizar las funciones computacionales que necesita el agente",
                    len(c["tabla_funciones"]) >= 4 and all(en_doc(x["funcion"]) for x in c["tabla_funciones"]),
                    "; ".join(x["funcion"] for x in c["tabla_funciones"]), "/problema"))
    funciones_integrantes = [i["funcion"] for i in c["integrantes"]]
    out.append(_req("P3", "Los 7 pasos", "3. Cada integrante elige una función cognitiva, de naturaleza distinta",
                    len(set(funciones_integrantes)) == 4 and all(_norm(i["nombre"]) in doc["texto"] for i in c["integrantes"]) if doc else False,
                    "Perceptiva, motora, mnésica y emocional: " + ", ".join(i["nombre"].split()[0] for i in c["integrantes"]), "/equipo"))
    out.append(_req("P4", "Los 7 pasos", "4. Elegir un modelo cognitivo para cada función",
                    all(en_doc(f[k]["modelo"]) for k in f),
                    "Marr y Ellis y Young; control motor jerárquico; Atkinson y Shiffrin con Baddeley; marcador somático de Damasio", "/funcion/percepcion"))
    out.append(_req("P5", "Los 7 pasos", "5. Describir cada modelo con su esquema",
                    bool(doc) and doc["imagenes"] >= 5 and all(en_doc(f[k]["modelo"]) for k in f),
                    f"{doc['imagenes'] if doc else 0} figuras en el documento; en cada una el modelo natural va arriba", "/funcion/memoria"))
    out.append(_req("P6", "Los 7 pasos", "6. Transferir cada modelo a la IA: diagrama de flujo y algoritmo",
                    all(en_doc(f[k]["algoritmo"]) for k in f),
                    "Cada figura pone abajo el algoritmo del robot, paso a paso y en correspondencia", "/funcion/emocion"))
    out.append(_req("P7", "Los 7 pasos", "7. Diagrama unificado del agente, con su descripción",
                    all(en_doc(p) for p in c["unificado"]), "Figura 5 y dos párrafos de integración", "/unificado"))

    out.append(_req("S1", "Suma puntos", "Nombrar tecnologías de IA concretas", all(en_doc(f[k]["tecnologias"]) for k in f),
                    "CNN, pose 6D, OCR, RRT*, grafo de conocimiento, transformers, aprendizaje por refuerzo…", "/funcion/percepcion"))
    out.append(_req("S2", "Suma puntos", "Esbozar el modelo de alto nivel: objetos, variables y relaciones",
                    en_doc("Persona, Medicamento, Toma, Situación y Acción"),
                    "Persona, Medicamento, Toma, Situación y Acción", "/modelo"))
    out.append(_req("S3", "Suma puntos", "Elegir con creatividad la emoción", "emocion" in f and "marcador somático" in f["emocion"]["modelo"],
                    "Marcador somático de Damasio (1994); parte de " + c["titular"], "/funcion/emocion"))
    refs = c["referencias"]
    out.append(_req("S4", "Suma puntos", "Citar en APA", len(refs) >= 8 and all(en_doc(r) for r in refs),
                    f"{len(refs)} referencias, todas presentes en el documento", "/referencias"))

    if doc:
        out.append(_req("F1", "Formato", f"Extensión máxima de {MAX_PAGINAS} páginas", (doc["paginas"] or 99) <= MAX_PAGINAS,
                        f"{doc['paginas']} páginas en el PDF exportado por Word", "/descargas"))
        out.append(_req("F2", "Formato", "Calibri 12 e interlineado 1,5",
                        doc["fuente"] == "Calibri" and doc["puntos"] == 12 and abs(doc["interlineado"] - 1.5) < 0.01,
                        f"Estilo Normal: {doc['fuente']} {doc['puntos']:g} pt · interlineado {doc['interlineado']:g}", "/descargas"))
        out.append(_req("F3", "Formato", "El documento entregado dice lo mismo que el portal",
                        en_doc(c["conclusion"]) and en_doc(c["problema"][1]),
                        "La conclusión y el planteamiento aparecen tal cual en el .docx", "/descargas"))
    return out
