"""Simulador determinista del agente Acompaña (sin servicios externos, sin llaves, sin azar).

Sigue lo que describe fuente/contenido.py (sección «UNIFICADO» y función «emoción»):

    percepción -> memoria de trabajo (pizarra) -> emoción (marcador somático)
               -> selección de la acción -> función motora

* El marcador somático asigna a cada situación (quién, qué toma, a qué hora y en qué estado de ánimo) un valor
  aprendido por refuerzo para cada opción: insistir con calma, esperar diez minutos o avisar a la familia. Esos
  valores ordenan las opciones antes de que el planificador las evalúe y se actualizan con el resultado de la toma.
* Dos atajos, como en el cerebro: el reflejo de paro va directo del sensor al motor, y una lectura de malestar
  intenso salta la cola y avisa a la familia.
* La batería es un motivo primario homeostático: cuando baja, la meta de recargar gana prioridad salvo que haya
  una dosis pendiente.

El servidor no guarda estado: la memoria del robot (valores aprendidos y sucesos) viaja en cada petición y se
devuelve actualizada, de modo que cada navegador tiene su propio robot.
"""
from __future__ import annotations

import copy
from dataclasses import dataclass

# ── Vocabulario ─────────────────────────────────────────────────────────────────────────────────
ACCIONES = ("insistir", "esperar", "avisar")  # las opciones que ordena el marcador somático
RESULTADOS = ("acepto", "se_nego", "se_altero")  # lo que puede pasar con una toma
POLARIDADES = ("negativa", "neutra", "positiva")
FRANJAS = ("manana", "tarde", "noche")
CONTACTOS = ("ninguno", "obstaculo", "contacto")
FRANJA_TEXTO = {"manana": "mañana", "tarde": "tarde", "noche": "noche"}
MEDICAMENTOS = ("Medicamento A", "Medicamento B")  # ejemplos: el documento no fija medicamentos concretos
ESTADOS_ANIMO = ("neutra", *(f"{p}_{n}" for p in ("negativa", "positiva") for n in ("baja", "media", "alta")))
# Todas las claves que el marcador puede generar (medicamento|franja|estado): la memoria que llega del navegador
# solo puede usar estas
CLAVES_SITUACION = frozenset(f"{m}|{f}|{a}" for m in MEDICAMENTOS for f in FRANJAS for a in ESTADOS_ANIMO)

ETIQUETA = {
    "insistir": "Insistir con calma",
    "esperar": "Esperar diez minutos",
    "avisar": "Avisar a la familia",
    "recargar": "Ir a recargar",
    "reposo": "Permanecer en reposo",
    "paro": "Paro inmediato",
}

# ── Parámetros del modelo (se exponen en /api/modelo para que nada quede oculto) ───────────────────
ALFA = 0.3                    # tasa de aprendizaje del refuerzo
UMBRAL_MALESTAR = 0.8         # intensidad desde la que un malestar es «intenso» y salta la cola
BATERIA_BAJA = 20             # % de batería desde el que la recarga se vuelve un motivo
MEMORIA_TRABAJO = 7           # «unos siete elementos» (Miller, 1956, como se citó en UNIR, 2026): gestor de atención
EPISODIOS_MAX = 50            # sucesos que conserva la bitácora episódica del simulador
RECOMPENSA = {"acepto": 1.0, "se_nego": -0.4, "se_altero": -1.0}
COSTO = {"insistir": 0.0, "esperar": 0.05, "avisar": 0.15}  # costo de molestar, tardar o involucrar a la familia
PRIOR = {  # sesgo innato (antes de aprender nada) según la polaridad de la emoción detectada
    "positiva": {"insistir": 0.40, "esperar": 0.10, "avisar": 0.00},
    "neutra": {"insistir": 0.30, "esperar": 0.20, "avisar": 0.05},
    "negativa": {"insistir": 0.15, "esperar": 0.30, "avisar": 0.10},
}
AJUSTE_NEGATIVA = {"insistir": -0.25, "esperar": 0.0, "avisar": 0.30}  # por intensidad, solo si la polaridad es negativa


def fmt(x: float, dec: int = 2, signo: bool = False) -> str:
    """Número con punto decimal (es-MX), como en el documento (los textos del rastro llegan listos para mostrarse)."""
    t = f"{x:+.{dec}f}" if signo else f"{x:.{dec}f}"
    return t.replace("-", "\u2212")


class ErrorSimulador(ValueError):
    """Entrada fuera del vocabulario del simulador."""


@dataclass(frozen=True)
class Escenario:
    hora_dosis: bool = True
    franja: str = "manana"
    medicamento: str = MEDICAMENTOS[0]
    polaridad: str = "neutra"
    intensidad: float = 0.3
    envase_reconocido: bool = True
    bateria: int = 80
    contacto: str = "ninguno"

    def validar(self) -> "Escenario":
        if self.polaridad not in POLARIDADES:
            raise ErrorSimulador("polaridad desconocida")
        if self.franja not in FRANJAS:
            raise ErrorSimulador("franja desconocida")
        if self.contacto not in CONTACTOS:
            raise ErrorSimulador("contacto desconocido")
        if self.medicamento not in MEDICAMENTOS:
            raise ErrorSimulador("medicamento desconocido")
        if not 0 <= self.intensidad <= 1:
            raise ErrorSimulador("la intensidad va de 0 a 1")
        if not 0 <= self.bateria <= 100:
            raise ErrorSimulador("la batería va de 0 a 100")
        return self


# ── Memoria del robot ───────────────────────────────────────────────────────────────────────────
def memoria_vacia() -> dict:
    return {"valores": {}, "visitas": {}, "episodios": []}


def nivel(intensidad: float) -> str:
    return "baja" if intensidad < 0.34 else "media" if intensidad < 0.67 else "alta"


def estado_animo(e: Escenario) -> str:
    """La neutra no distingue intensidad; las otras sí, porque cambian lo que conviene hacer."""
    return "neutra" if e.polaridad == "neutra" else f"{e.polaridad}_{nivel(e.intensidad)}"


def situacion(e: Escenario) -> dict:
    """La situación del marcador somático: quién, qué toma, a qué hora y en qué estado."""
    estado = estado_animo(e)
    return {"clave": f"{e.medicamento}|{e.franja}|{estado}", "quien": "persona mayor", "medicamento": e.medicamento,
            "franja": e.franja, "estado": estado,
            "etiqueta": f"{e.medicamento} · {FRANJA_TEXTO[e.franja]} · {estado.replace('_', ' ')}"}


def malestar_intenso(e: Escenario) -> bool:
    return e.polaridad == "negativa" and e.intensidad >= UMBRAL_MALESTAR


def prior(e: Escenario) -> dict[str, float]:
    v = dict(PRIOR[e.polaridad])
    if e.polaridad == "negativa":
        for a, k in AJUSTE_NEGATIVA.items():
            v[a] += k * e.intensidad
    return {a: round(x, 4) for a, x in v.items()}


def valores_situacion(e: Escenario, memoria: dict) -> tuple[dict[str, float], int]:
    """Valores del marcador para la situación: los aprendidos o, si es nueva, el sesgo innato."""
    clave = situacion(e)["clave"]
    if clave in memoria["valores"]:
        return dict(memoria["valores"][clave]), memoria["visitas"].get(clave, 0)
    return prior(e), 0


def opciones(e: Escenario, memoria: dict) -> list[dict]:
    """Opciones ordenadas por el marcador somático. Las descartadas (vetos de seguridad) van al final."""
    valores, _ = valores_situacion(e, memoria)
    lista = []
    for a in ACCIONES:
        veto = a == "insistir" and not e.envase_reconocido
        lista.append({"accion": a, "etiqueta": ETIQUETA[a], "valor": round(valores[a], 4), "descartada": veto,
                      "motivo": "Envase no verificado: no se acerca una dosis sin identificar el medicamento." if veto else ""})
    lista.sort(key=lambda o: (o["descartada"], -o["valor"], ACCIONES.index(o["accion"])))
    for i, o in enumerate(lista, 1):
        o["rango"] = i
    return lista


def metas(e: Escenario) -> list[dict]:
    """Metas del momento. La batería es un motivo homeostático: su urgencia crece al bajar, pero una dosis
    pendiente siempre la deja en cola."""
    urgencia = round(1 - e.bateria / 100, 2)
    baja = e.bateria <= BATERIA_BAJA
    lista = []
    if e.hora_dosis:
        lista.append({"meta": "entregar_dosis", "etiqueta": "Entregar la dosis", "prioridad": 1.0,
                      "motivo": "Hay una dosis pendiente en la agenda."})
    if baja:
        lista.append({"meta": "recargar", "etiqueta": "Recargar la batería", "prioridad": min(urgencia, 0.99),
                      "motivo": "Batería baja: motivo primario homeostático."
                      + (" Queda en cola mientras haya una dosis pendiente." if e.hora_dosis else "")})
    lista.append({"meta": "reposo", "etiqueta": "Permanecer en reposo", "prioridad": 0.1,
                  "motivo": "Sin dosis pendiente ni necesidad de recargar."})
    lista.sort(key=lambda m: -m["prioridad"])
    return lista


def _relevancia(e: Escenario, visitas: int) -> dict[str, float]:
    """Cuánto pesa cada dato de la pizarra para la decisión del momento (0 a 1). Lo que ya viene en la situación
    o nunca cambia (la persona, el medicamento) pesa poco; lo que puede cambiar la acción (contacto, envase,
    batería baja, opciones ordenadas) pesa mucho."""
    return {
        "opciones ordenadas": 1.0,
        "emoción detectada": 0.95,
        "agenda": 0.9,
        "contacto": 1.0 if e.contacto != "ninguno" else 0.5,
        "envase": 0.9 if not e.envase_reconocido else 0.6,
        "batería": 0.9 if e.bateria <= BATERIA_BAJA else 0.55,
        "tomas anteriores": 0.8 if visitas else 0.5,
        "medicamento": 0.4,
        "persona": 0.3,
    }


def _pizarra(e: Escenario, etapas: tuple[str, ...], memoria: dict) -> list[dict]:
    """Lo que cada función escribió en la pizarra común, limitado a la memoria de trabajo: como máximo
    MEMORIA_TRABAJO entradas, las más relevantes para este escenario (conservan el orden en que se escribieron)."""
    campos = _campos_pizarra(e, etapas, memoria)
    if len(campos) <= MEMORIA_TRABAJO:
        return campos
    _, visitas = valores_situacion(e, memoria)
    peso = _relevancia(e, visitas)
    elegidos = sorted(range(len(campos)), key=lambda i: (-peso.get(campos[i]["campo"], 0.0), i))[:MEMORIA_TRABAJO]
    return [campos[i] for i in sorted(elegidos)]


def _campos_pizarra(e: Escenario, etapas: tuple[str, ...], memoria: dict) -> list[dict]:
    """Todo lo que cada función escribió en la pizarra común, sin recortar."""
    sit = situacion(e)
    _, visitas = valores_situacion(e, memoria)
    ultimo = next((x for x in reversed(memoria["episodios"]) if x["situacion"] == sit["clave"]), None)
    campos = []
    if "percepcion" in etapas:
        campos += [
            {"campo": "contacto", "valor": {"ninguno": "sin contacto ni obstáculo", "obstaculo": "obstáculo cercano",
                                            "contacto": "contacto detectado"}[e.contacto], "escribe": "percepcion"},
            {"campo": "persona", "valor": "persona mayor identificada", "escribe": "percepcion"},
            {"campo": "envase", "valor": "reconocido (forma y etiqueta)" if e.envase_reconocido else "no reconocido",
             "escribe": "percepcion"},
            {"campo": "emoción detectada", "valor": f"{e.polaridad}, intensidad {fmt(e.intensidad)}", "escribe": "percepcion"},
        ]
    if "memoria" in etapas:
        campos += [
            {"campo": "agenda", "valor": "hora de la toma" if e.hora_dosis else "sin toma pendiente", "escribe": "memoria"},
            {"campo": "medicamento", "valor": e.medicamento, "escribe": "memoria"},
            {"campo": "tomas anteriores", "valor": f"{visitas} en esta situación"
             + (f"; la última: {ETIQUETA_RESULTADO[ultimo['resultado']]}" if ultimo else ""), "escribe": "memoria"},
            {"campo": "batería", "valor": f"{e.bateria} %", "escribe": "homeostasis"},
        ]
    if "emocion" in etapas:
        campos.append({"campo": "opciones ordenadas", "valor": " > ".join(o["accion"] for o in opciones(e, memoria)),
                       "escribe": "emocion"})
    return campos


ETIQUETA_RESULTADO = {"acepto": "aceptó la dosis", "se_nego": "se negó", "se_altero": "se alteró"}

_MOTOR = {
    "insistir": ["Árbol de comportamiento: ir hacia la persona y acercar el pastillero",
                 "Planificador RRT*: trayectoria sin choques", "Cinemática inversa: consignas por articulación",
                 "Control de impedancia: movimiento suave del brazo"],
    "esperar": ["Árbol de comportamiento: mantener distancia y atención", "Temporizador de diez minutos; después se reevalúa la situación"],
    "avisar": ["Árbol de comportamiento: abrir el canal con la familia", "Aviso con la situación, la hora y el estado de ánimo detectado"],
    "recargar": ["Árbol de comportamiento: ir a la base", "Planificador RRT*: trayectoria sin choques hasta la base"],
    "reposo": ["Sin metas pendientes: el robot espera la siguiente hora de toma"],
    "paro": ["Paro inmediato del brazo y la base", "No se consulta al planificador; el nivel superior se entera después"],
}


def simular(e: Escenario, memoria: dict | None = None) -> dict:
    """Un ciclo completo del agente para el escenario dado, con su rastro paso a paso."""
    e.validar()
    memoria = memoria or memoria_vacia()
    sit = situacion(e)
    ops = opciones(e, memoria)
    _, visitas = valores_situacion(e, memoria)
    aprendido = visitas > 0
    lista_metas = metas(e)

    # ── Atajo 1: reflejo de paro (sensor -> motor, sin pasar por la memoria, la emoción ni la selección)
    if e.contacto != "ninguno":
        etapas = ("percepcion", "motora")
        pasos = [
            {"etapa": "percepcion", "titulo": "El sensor de fuerza o de proximidad detecta " + (
                "un obstáculo" if e.contacto == "obstaculo" else "un contacto"),
             "detalle": ["El reflejo no pasa por los niveles superiores, como el reflejo medular."]},
            {"etapa": "motora", "titulo": "Reflejo de paro: el brazo se detiene al instante", "detalle": _MOTOR["paro"]},
        ]
        nota = ""
        if malestar_intenso(e):
            nota = "Hay malestar intenso: tras el paro se avisará a la familia."
        elif e.hora_dosis:
            nota = "Tras el paro, el planificador reevalúa la entrega cuando el sensor se libere."
        return _respuesta(e, memoria, sit, ops, lista_metas, etapas, pasos, via="reflejo", accion="paro", meta=None,
                          atajo="reflejo", omitidas=["memoria", "emocion", "seleccion"], nota=nota, aprendido=aprendido)

    # ── Percepción y memoria (pizarra) se ejecutan siempre en el camino cognitivo
    paso_percepcion = {"etapa": "percepcion", "titulo": "Percepción: a quién ve y qué envase tiene enfrente", "detalle": [
        "Persona mayor identificada: sus rasgos faciales se comparan con la memoria a largo plazo.",
        "Envase " + ("reconocido por forma, etiqueta y OCR." if e.envase_reconocido else "NO reconocido: la coincidencia es baja y no corresponde a ningún medicamento de la agenda (el robot repite la captura)."),
        f"Emoción detectada (rostro y voz): {e.polaridad}, intensidad {fmt(e.intensidad)} ({nivel(e.intensidad)}).",
    ]}
    paso_memoria = {"etapa": "memoria", "titulo": "Memoria de trabajo: la pizarra reúne agenda, historia y datos", "detalle": [
        ("Agenda: es hora de la toma de " + e.medicamento + ".") if e.hora_dosis else "Agenda: no hay toma pendiente.",
        f"Situación: {sit['quien']} · {sit['etiqueta']}.",
        f"Esta situación se ha vivido {visitas} {'vez' if visitas == 1 else 'veces'}." if aprendido else "Situación nueva: aún no hay valores aprendidos.",
        f"Batería: {e.bateria} %.",
    ]}

    # ── Atajo 2: malestar intenso (salta la cola de opciones y avisa a la familia)
    if malestar_intenso(e):
        etapas = ("percepcion", "memoria", "emocion", "motora")
        pasos = [paso_percepcion, paso_memoria,
                 {"etapa": "emocion", "titulo": "Emoción: malestar intenso, el marcador dispara el aviso", "detalle": [
                     f"Polaridad negativa con intensidad {fmt(e.intensidad)} (umbral {fmt(UMBRAL_MALESTAR)}).",
                     "Salta la cola: no se compara con insistir ni con esperar."]},
                 {"etapa": "motora", "titulo": "Función motora: avisar a la familia", "detalle": _MOTOR["avisar"]}]
        return _respuesta(e, memoria, sit, ops, lista_metas, etapas, pasos, via="atajo_malestar", accion="avisar",
                          meta="entregar_dosis" if e.hora_dosis else None, atajo="malestar", omitidas=["seleccion"],
                          nota="", aprendido=aprendido)

    # ── Camino completo
    meta = lista_metas[0]["meta"]
    etapas = ("percepcion", "memoria", "emocion", "seleccion", "motora")
    pasos = [paso_percepcion, paso_memoria]
    if meta == "entregar_dosis":
        elegida = next(o for o in ops if not o["descartada"])
        pasos.append({"etapa": "emocion", "titulo": "Emoción: el marcador somático ordena las opciones", "detalle": [
            ("Valores aprendidos por refuerzo para esta situación." if aprendido else "Situación nueva: valores iniciales según la polaridad (sesgo innato)."),
            *[f"{o['rango']}. {o['etiqueta']}: {fmt(o['valor'], 2, True)}" + (" · DESCARTADA: " + o["motivo"] if o["descartada"] else "") for o in ops]]})
        pasos.append({"etapa": "seleccion", "titulo": f"Selección: la meta es entregar la dosis, se elige «{elegida['etiqueta']}»", "detalle": [
            "Elige la primera opción no descartada que cumple la meta del momento.",
            *(["La recarga de batería queda en cola mientras haya una dosis pendiente."] if e.bateria <= BATERIA_BAJA else [])]})
        accion = elegida["accion"]
    else:
        accion = "recargar" if meta == "recargar" else "reposo"
        pasos.append({"etapa": "emocion", "titulo": "Emoción: sin dosis pendiente no hay nada que ordenar", "detalle": [
            "El marcador somático solo ordena las opciones de una toma; aquí no hay toma."]})
        pasos.append({"etapa": "seleccion", "titulo": f"Selección: la meta es «{lista_metas[0]['etiqueta']}»", "detalle": [lista_metas[0]["motivo"]]})
    pasos.append({"etapa": "motora", "titulo": f"Función motora: {ETIQUETA[accion].lower()}", "detalle": _MOTOR[accion]})
    return _respuesta(e, memoria, sit, ops, lista_metas, etapas, pasos, via="planificada", accion=accion, meta=meta,
                      atajo=None, omitidas=[], nota="", aprendido=aprendido)


def _respuesta(e, memoria, sit, ops, lista_metas, etapas, pasos, *, via, accion, meta, atajo, omitidas, nota, aprendido):
    return {
        "situacion": sit,
        "ruta": list(etapas),
        "omitidas": omitidas,
        "atajo": atajo,
        "pasos": pasos,
        "pizarra": _pizarra(e, etapas, memoria),
        "opciones": ops,
        "valores_aprendidos": aprendido,
        "metas": lista_metas,
        "meta": meta,
        "accion": {"clave": accion, "etiqueta": ETIQUETA[accion], "via": via},
        "refuerzo_aplicable": accion in ACCIONES,
        "nota": nota,
    }


# ── Refuerzo: el resultado de la toma vuelve a la emoción y a la memoria episódica ────────────────
def recompensa(accion: str, resultado: str) -> float:
    return round(RECOMPENSA[resultado] - COSTO[accion], 4)


def verificar_decision(e: Escenario, memoria: dict, accion: str) -> None:
    """El refuerzo solo vale para lo que el robot de verdad hizo: la acción que el motor decide para este escenario y
    esta memoria. Si el robot paró por reflejo, recargó o eligió otra opción, no hay nada que reforzar con `accion`."""
    decidida = simular(e, memoria)
    if not decidida["refuerzo_aplicable"]:
        raise ErrorSimulador(f"el robot decidió «{decidida['accion']['etiqueta']}», que no es una opción del marcador: no hay nada que reforzar")
    if decidida["accion"]["clave"] != accion:
        raise ErrorSimulador(f"solo se refuerza la acción que el robot decidió para este escenario y esta memoria: «{decidida['accion']['etiqueta']}»")


def aplicar_refuerzo(e: Escenario, memoria: dict, accion: str, resultado: str) -> tuple[dict, dict]:
    """Actualiza Q(situación, acción) += α·(recompensa − Q). Devuelve (memoria nueva, detalle). No muta la entrada."""
    e.validar()
    if accion not in ACCIONES:
        raise ErrorSimulador("solo se refuerzan las opciones del marcador: insistir, esperar o avisar")
    if resultado not in RESULTADOS:
        raise ErrorSimulador("resultado desconocido")
    nueva = copy.deepcopy(memoria)
    clave = situacion(e)["clave"]
    valores, visitas = valores_situacion(e, nueva)
    antes = valores[accion]
    r = recompensa(accion, resultado)
    despues = round(antes + ALFA * (r - antes), 4)
    valores[accion] = despues
    nueva["valores"][clave] = valores
    nueva["visitas"][clave] = visitas + 1
    nueva["episodios"].append({"n": sum(nueva["visitas"].values()), "situacion": clave, "accion": accion, "resultado": resultado,
                               "recompensa": r, "antes": antes, "despues": despues})
    nueva["episodios"] = nueva["episodios"][-EPISODIOS_MAX:]
    detalle = {"situacion": clave, "accion": accion, "resultado": resultado, "recompensa": r, "antes": antes,
               "despues": despues, "delta": round(despues - antes, 4), "visitas": visitas + 1,
               "formula": f"Q ← Q + α·(r − Q) = {fmt(antes, 4)} + {fmt(ALFA, 1)}·({fmt(r, 2)} − {fmt(antes, 4)}) = {fmt(despues, 4)}"}
    return nueva, detalle
