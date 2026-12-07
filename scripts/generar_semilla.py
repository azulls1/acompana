# -*- coding: utf-8 -*-
"""Genera db/migraciones/003_contenido.sql y fuente/contenido.json a partir de fuente/contenido.py (la misma fuente
del .docx y el .pdf entregados). Así el portal nunca dice algo distinto del documento.

La fuente original vive en la carpeta de la actividad (../fuente); se copia a dev/fuente/ para que el repositorio
sea reproducible por sí solo. Las cinco figuras (../fuente/figuras) se copian a docs/figuras/.

Uso:  python3 scripts/generar_semilla.py
"""
import importlib
import json
import re
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
ORIGEN = RAIZ.parent / "fuente"
FUENTE = RAIZ / "fuente"
FIGURAS = RAIZ / "docs" / "figuras"
DESTINO = RAIZ / "db" / "migraciones" / "003_contenido.sql"
ID_CONTENIDO = "actividad2grupal"

# Desglose del enunciado (README de la actividad) y lo que suma puntos
ENUNCIADO = {
    "pasos": [
        "Elegir un problema real.",
        "Analizar las funciones computacionales que necesita el agente.",
        "Elegir las funciones cognitivas que las bioinspiran: cada integrante toma una, de naturaleza distinta.",
        "Elegir un modelo cognitivo de la neurociencia o la psicología para cada función.",
        "Describir brevemente cada modelo, con su esquema si existe.",
        "Transferirlo a la IA: un diagrama de flujo y una descripción del algoritmo por función.",
        "Hacer el diagrama unificado del agente, con su descripción.",
    ],
    "suma_puntos": [
        "Nombrar tecnologías de IA concretas.",
        "Esbozar el modelo de alto nivel: objetos, variables y relaciones.",
        "Elegir con creatividad funciones como la emoción o la motivación.",
        "Citar en APA.",
    ],
    "formato": "5 páginas como máximo, Calibri 12, interlineado 1,5. No hace falta código.",
}
AVISO_REPARTO = ("El reparto de funciones entre los integrantes es una propuesta que el equipo todavía revisa: cada "
                 "integrante puede conservar o cambiar la suya antes de la entrega final.")
NOMBRE_FUNCION = {"percepcion": "Percepción", "motora": "Motora", "memoria": "Memoria", "emocion": "Emoción"}
# Ampliación del portal (no está en el documento como campo): el atajo punteado que dibuja la página de la función motora.
# Su rótulo repite el de la figura 2 del documento (sensor de fuerza o de proximidad → paro).
REFLEJO = {"motora": "Reflejo: sensor de fuerza o de proximidad → paro inmediato"}
URL = re.compile(r"(https?://\S+)")
OBJETO_ATRIBUTOS = re.compile(r"([A-ZÁÉÍÓÚÑ][\wáéíóúñ]+) \(([^)]*)\)")


def referencia_plana(ref: str) -> str:
    """Texto de la referencia tal como sale en el documento: sin los asteriscos que marcan la cursiva."""
    return ref.replace("*", "")


def referencia_segmentos(ref: str) -> list[dict]:
    """La referencia partida en tramos: {t, cursiva} y, para un DOI o una dirección, {t, url}.
    Las cursivas se marcan con *...* en fuente/contenido.py (APA 7: títulos de libros, nombre y volumen de revista)."""
    if ref.count("*") % 2:
        raise ValueError(f"Asteriscos de cursiva sin cerrar en la referencia: {ref[:60]}")
    segmentos = []
    for i, trozo in enumerate(ref.split("*")):
        for parte in URL.split(trozo):
            if not parte:
                continue
            if URL.fullmatch(parte):
                segmentos.append({"t": parte, "url": parte})
            else:
                segmentos.append({"t": parte, "cursiva": bool(i % 2)})
    return segmentos


def objetos_del_documento(texto: str) -> list[dict]:
    """Los objetos del esbozo de alto nivel con sus atributos: «Persona (id, rostro, ánimo), Toma (hora, …)»."""
    return [{"nombre": n, "atributos": [a.strip() for a in atr.split(",")]} for n, atr in OBJETO_ATRIBUTOS.findall(texto)]


def sincronizar() -> None:
    if ORIGEN.is_dir():
        FUENTE.mkdir(exist_ok=True)
        shutil.copy2(ORIGEN / "contenido.py", FUENTE / "contenido.py")
        FIGURAS.mkdir(parents=True, exist_ok=True)
        for f in sorted((ORIGEN / "figuras").glob("*.png")):
            shutil.copy2(f, FIGURAS / f.name)
    # Para `ng serve` y `ng build` locales: /figuras apunta a docs/figuras (en el repo va ignorado)
    enlace = RAIZ / "frontend" / "public" / "figuras"
    if not enlace.exists() and not enlace.is_symlink():
        enlace.symlink_to(Path("..") / ".." / "docs" / "figuras")


def construir() -> dict:
    sys.path.insert(0, str(FUENTE))
    C = importlib.import_module("contenido")
    por_responsable = {t[3]: t for t in C.TABLA_FUNCIONES}
    funciones = {}
    for n, (clave, f) in enumerate(C.FUNCIONES.items(), 1):
        titulo_pie, nota_pie = C.PIES[clave]
        funciones[clave] = {**f, "nombre": NOMBRE_FUNCION[clave], "figura": f"/figuras/funcion_{clave}.png",
                            "pie": {"numero": n, "titulo": titulo_pie, "nota": nota_pie},
                            **({"reflejo": REFLEJO[clave]} if clave in REFLEJO else {})}
    objetos = objetos_del_documento(C.MODELO_ALTO_NIVEL)
    if len(objetos) != 5:
        raise ValueError(f"El modelo de alto nivel del documento debe nombrar cinco objetos con atributos, hay {len(objetos)}")
    return {
        "encabezado": C.ENCABEZADO,
        "titular": C.TITULAR,
        "integrantes": [{"nombre": n, "funcion": k, "funcion_nombre": NOMBRE_FUNCION[k],
                         "titulo": C.FUNCIONES[k]["titulo"], "modelo": por_responsable[n][2],
                         "titular": n == C.TITULAR} for n, k in C.INTEGRANTES],
        "aviso_reparto": AVISO_REPARTO,
        "problema": C.PROBLEMA,
        "tabla_funciones": [{"funcion": a, "bioinspiracion": b, "modelo": m, "responsable": r} for a, b, m, r in C.TABLA_FUNCIONES],
        "funciones": funciones,
        "unificado": C.UNIFICADO,
        "figura_unificada": "/figuras/prototipo_unificado.png",
        "pie_unificado": {"numero": 5, "titulo": C.PIES["union"][0], "nota": C.PIES["union"][1]},
        "modelo_alto_nivel": C.MODELO_ALTO_NIVEL,
        "modelo_objetos": objetos,
        "conclusion": C.CONCLUSION,
        "referencias": [referencia_plana(r) for r in C.REFERENCIAS],
        "referencias_apa": [referencia_segmentos(r) for r in C.REFERENCIAS],
        "enunciado": ENUNCIADO,
    }


def sql(c: dict) -> str:
    js = json.dumps(c, ensure_ascii=False).replace("'", "''")
    return f"""-- ════════════════════════════════════════════════════════════════════════════
-- Acompaña · contenido. GENERADO por scripts/generar_semilla.py desde fuente/contenido.py: no editar a mano.
-- Idempotente: reemplaza el contenido académico; no toca entrenamientos, entregables ni paquetes.
-- ════════════════════════════════════════════════════════════════════════════
begin;
insert into public."Acompana_contenido" (id, datos, actualizado_en)
values ('{ID_CONTENIDO}', '{js}'::jsonb, now())
on conflict (id) do update set datos = excluded.datos, actualizado_en = now();
commit;
"""


if __name__ == "__main__":
    sincronizar()
    c = construir()
    DESTINO.write_text(sql(c), encoding="utf-8")
    (RAIZ / "fuente" / "contenido.json").write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{DESTINO.relative_to(RAIZ)}: {len(c['funciones'])} funciones, {len(c['integrantes'])} integrantes, "
          f"{len(c['referencias'])} referencias, {len(c['modelo_objetos'])} objetos del modelo")
