# -*- coding: utf-8 -*-
"""Arma la carpeta entregables/ (lo que se hornea en la imagen del backend) y su catálogo:
- el .docx y el .pdf de entrega (../entregable/; NO la versión de revisión del equipo) y el paquete de entrega con un LEEME;
- las cinco figuras del documento (../fuente/figuras/), los diagramas del portal y las figuras isométricas (docs/figuras/).
Escribe db/catalogo_entregables.sql (upsert de Acompana_entregables) que deploy.sh aplica en Supabase maestría.

Uso:  python3 scripts/preparar_entregables.py   (después de scripts/generar_semilla.py)
"""
import hashlib
import os
import shutil
import sys
import time
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
ACTIVIDAD = RAIZ.parent
DESTINO = RAIZ / "entregables"
NOMBRE_DOC = "Actividad2_Grupal_Equipo2073F"
URL = "https://" + os.getenv("DOMINIO", "acompana.iagentek.com.mx")
REPO = os.getenv("REPO", "https://github.com/azulls1/acompana")

sys.path.insert(0, str(RAIZ / "fuente"))
import contenido as C  # noqa: E402

FIGURAS = [
    ("funcion_percepcion.png", "Figura 1 · Percepción: Marr; Ellis y Young", "Modelo natural arriba y algoritmo del robot abajo"),
    ("funcion_motora.png", "Figura 2 · Función motora: control jerárquico con reflejo", "Modelo natural arriba y algoritmo del robot abajo"),
    ("funcion_memoria.png", "Figura 3 · Memoria: Atkinson y Shiffrin; Baddeley", "Modelo natural arriba y algoritmo del robot abajo"),
    ("funcion_emocion.png", "Figura 4 · Emoción: marcador somático de Damasio", "Modelo natural arriba y algoritmo del robot abajo"),
    ("prototipo_unificado.png", "Figura 5 · Diagrama unificado del agente", "Las cuatro funciones alrededor de la memoria de trabajo"),
]


def leeme() -> str:
    e = C.ENCABEZADO
    equipo = "\n".join(f"- {n}: {C.FUNCIONES[k]['titulo']}" for n, k in C.INTEGRANTES)
    return f"""# {e['actividad']}

**{e['titulo']}**
**Asignatura:** {e['asignatura']} · {e['universidad']}
**{e['equipo']}** · Profesora: {e['profesora']}

## Integrantes y función cognitiva

{equipo}

(El reparto es una propuesta que el equipo revisa antes de la entrega final.)

## Archivos

| Archivo | Qué es |
|---|---|
| `{NOMBRE_DOC}.docx` | El documento de la actividad (5 páginas como máximo, Calibri 12, interlineado 1,5) |
| `{NOMBRE_DOC}.pdf` | El mismo documento en PDF |

## Dónde está cada paso del enunciado

| Paso | En el documento | En el portal |
|---|---|---|
| 1-2. Problema y funciones | Sección 1 y tabla 1 | {URL}/problema |
| 3-6. Una función cognitiva por integrante: modelo, esquema y algoritmo | Sección 2 (2.1 a 2.4) y figuras 1 a 4 | {URL}/funcion/percepcion |
| 7. Diagrama unificado | Sección 3 y figura 5 | {URL}/unificado |
| Modelo de alto nivel | Sección 3 (cinco objetos con atributos y relaciones) | {URL}/modelo |
| Referencias APA | Al final (11, con cursivas y DOI) | {URL}/referencias |

Portal con el simulador del agente (marcador somático con aprendizaje por refuerzo): **{URL}** · código: {REPO}
"""


def main() -> None:
    catalogo: list[tuple] = []  # (ruta, nombre, tipo, criterio, detalle)

    def agregar(origen: Path | None, ruta: str, nombre: str, tipo: str, criterio: str, detalle: str):
        d = DESTINO / ruta
        d.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(origen, d)
        catalogo.append((ruta, nombre, tipo, criterio, detalle))

    doc = ACTIVIDAD / "entregable"
    if not doc.exists():  # clon del repositorio sin la carpeta de la actividad: se reutiliza lo ya preparado
        print("Sin ../entregable: se conserva entregables/ tal como está en el repositorio")
        return
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    DESTINO.mkdir()
    docx, pdf = doc / f"{NOMBRE_DOC}.docx", doc / f"{NOMBRE_DOC}.pdf"
    agregar(docx, f"documento/{NOMBRE_DOC}.docx", "Documento de la actividad (Word)", "Documento", "Entrega",
            "Versión de entrega · 5 páginas como máximo · Calibri 12 · interlineado 1,5")
    agregar(pdf, f"documento/{NOMBRE_DOC}.pdf", "Documento de la actividad (PDF)", "PDF", "Entrega",
            "El mismo documento en PDF, listo para leer")
    # ZIP determinista: misma fecha interna (la del .docx) → mismo SHA-256 si el contenido no cambió
    fecha = time.localtime(docx.stat().st_mtime)[:6]
    with zipfile.ZipFile(DESTINO / "documento" / f"{NOMBRE_DOC}_Entrega.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for nombre, datos in [(f"{NOMBRE_DOC}.docx", docx.read_bytes()), (f"{NOMBRE_DOC}.pdf", pdf.read_bytes()),
                              ("LEEME.md", leeme().encode())]:
            info = zipfile.ZipInfo(f"{NOMBRE_DOC}/{nombre}", date_time=fecha)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, datos)
    catalogo.append((f"documento/{NOMBRE_DOC}_Entrega.zip", "Paquete de entrega", "Paquete", "Entrega",
                     "Documento .docx + .pdf y un LEEME que ubica cada paso del enunciado"))
    for archivo, nombre, detalle in FIGURAS:
        agregar(ACTIVIDAD / "fuente" / "figuras" / archivo, f"figuras/{archivo}", nombre, "Figura", "Figuras", detalle)
    # diagramas del portal y figuras isométricas interactivas (PNG a 2x de docs/figuras)
    for f in sorted((RAIZ / "docs/figuras/diagramas").glob("*.png")):
        agregar(f, f"figuras/{f.name}", f.stem.replace("-", " ").capitalize(), "Figura", "Figuras", "Diagrama · PNG 2x")
    titulos = {"anatomia-robot": "El robot por dentro", "anatomia-marcador": "El marcador somático"}
    for f in sorted((RAIZ / "docs/figuras").glob("anatomia*/*.png")):
        agregar(f, f"figuras/{f.name}", titulos.get(f.stem, f.stem), "Figura", "Figuras", "Figura isométrica interactiva · PNG 2x")

    filas = []
    for orden, (ruta, nombre, tipo, criterio, detalle) in enumerate(catalogo):
        datos = (DESTINO / ruta).read_bytes()
        filas.append((ruta, nombre, tipo, criterio, detalle, len(datos), hashlib.sha256(datos).hexdigest(), orden))

    def q(v):
        return str(v) if isinstance(v, int) else "'" + str(v).replace("'", "''") + "'"

    sql = ["-- GENERADO por scripts/preparar_entregables.py — catálogo de entregables", "begin;",
           'delete from public."Acompana_entregables";',
           'insert into public."Acompana_entregables" (ruta, nombre, tipo, criterio, detalle, bytes, sha256, orden) values',
           ",\n".join("    (" + ", ".join(q(v) for v in f) + ")" for f in filas) + ";", "commit;", ""]
    (RAIZ / "db" / "catalogo_entregables.sql").write_text("\n".join(sql), encoding="utf-8")
    total = sum(f[5] for f in filas)
    print(f"✓ entregables/: {len(filas)} archivos · {total / 1e6:.1f} MB · catálogo en db/catalogo_entregables.sql")


if __name__ == "__main__":
    main()
