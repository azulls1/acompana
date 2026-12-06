"""Entrenamiento del marcador somático con una persona simulada (tarea de Celery).

Repite una misma situación muchas veces: el robot elige con su marcador (con una pizca de exploración), la persona
simulada responde según su perfil y el resultado vuelve como refuerzo. Es determinista: la misma semilla da la
misma curva. Los perfiles son parámetros ilustrativos del simulador, no datos de personas reales.
"""
from __future__ import annotations

import random

from . import simulador as S

# Probabilidad de cada resultado (acepto, se_nego, se_altero) según la opción que use el robot.
PERFILES = {
    "receptiva": {"nombre": "Receptiva", "descripcion": "Acepta casi siempre que se insista con calma.",
                  "insistir": (0.85, 0.12, 0.03), "esperar": (0.70, 0.25, 0.05), "avisar": (0.80, 0.15, 0.05)},
    "reacia": {"nombre": "Reacia", "descripcion": "Se niega si se insiste; la familia sí la convence.",
               "insistir": (0.25, 0.55, 0.20), "esperar": (0.55, 0.40, 0.05), "avisar": (0.80, 0.15, 0.05)},
    "sensible": {"nombre": "Sensible", "descripcion": "Se altera si se insiste; con tiempo y espacio acepta.",
                 "insistir": (0.15, 0.35, 0.50), "esperar": (0.70, 0.25, 0.05), "avisar": (0.60, 0.30, 0.10)},
}
BLOQUE = 10  # episodios por punto de la curva


def esperado(perfil: str, accion: str) -> float:
    """Recompensa esperada de una opción para ese perfil (lo que el marcador debería terminar aprendiendo)."""
    p = PERFILES[perfil][accion]
    return round(sum(pr * S.RECOMPENSA[r] for pr, r in zip(p, S.RESULTADOS)) - S.COSTO[accion], 4)


def accion_optima(perfil: str) -> str:
    return max(S.ACCIONES, key=lambda a: esperado(perfil, a))


def entrenar(perfil: str, episodios: int = 200, semilla: int = 7, epsilon: float = 0.1,
             escenario: S.Escenario | None = None) -> dict:
    if perfil not in PERFILES:
        raise S.ErrorSimulador("perfil desconocido")
    e = (escenario or S.Escenario()).validar()
    rng = random.Random(semilla)
    memoria = S.memoria_vacia()
    clave = S.situacion(e)["clave"]
    curva, bloque = [], {"aceptadas": 0, "recompensa": 0.0, "n": 0}
    elegidas = {a: 0 for a in S.ACCIONES}
    recientes = {a: 0 for a in S.ACCIONES}  # lo que elige en el último tercio, cuando ya aprendió
    for i in range(1, episodios + 1):
        ops = [o for o in S.opciones(e, memoria) if not o["descartada"]]
        explora = rng.random() < epsilon
        accion = rng.choice(ops)["accion"] if explora else ops[0]["accion"]
        u = rng.random()  # resultado de la toma según el perfil de la persona simulada
        pa, pn, _ = PERFILES[perfil][accion]
        resultado = "acepto" if u < pa else "se_nego" if u < pa + pn else "se_altero"
        memoria, det = S.aplicar_refuerzo(e, memoria, accion, resultado)
        elegidas[accion] += 1
        if i > episodios * 2 // 3:
            recientes[accion] += 1
        bloque["aceptadas"] += resultado == "acepto"
        bloque["recompensa"] += det["recompensa"]
        bloque["n"] += 1
        if i % BLOQUE == 0 or i == episodios:
            v = memoria["valores"][clave]
            curva.append({"episodio": i, "tasa_aceptacion": round(bloque["aceptadas"] / bloque["n"], 3),
                          "recompensa_media": round(bloque["recompensa"] / bloque["n"], 3),
                          "valores": {a: round(v[a], 4) for a in S.ACCIONES}})
            bloque = {"aceptadas": 0, "recompensa": 0.0, "n": 0}
    final = S.opciones(e, memoria)
    optima = accion_optima(perfil)
    preferida = max(S.ACCIONES, key=lambda a: (recientes[a], -S.ACCIONES.index(a)))  # la que más usa al final
    return {
        "perfil": perfil, "episodios": episodios, "semilla": semilla, "epsilon": epsilon, "situacion": S.situacion(e),
        "curva": curva, "valores_finales": {o["accion"]: o["valor"] for o in final},
        "orden_final": [o["accion"] for o in final], "accion_optima": optima,
        "esperado": {a: esperado(perfil, a) for a in S.ACCIONES},
        "elegidas": elegidas, "preferida": preferida, "aprendio": preferida == optima,
    }
