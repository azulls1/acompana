"""Modelo de alto nivel (los cinco objetos del documento) y escenarios de ejemplo del simulador.

Los objetos y sus nombres vienen de fuente/contenido.py («Persona, Medicamento, Toma, Situación y Acción»). Las
variables que se listan aquí son las que el simulador usa de verdad, para que el modelo y el código no se separen.
"""
from . import entrenamiento, simulador as S

OBJETOS = [
    {"nombre": "Persona", "descripcion": "La persona mayor que vive sola y a quien el robot acompaña.",
     "variables": ["estado de ánimo: polaridad (negativa, neutra o positiva) e intensidad de 0 a 1",
                   "perfil de respuesta aprendido (acepta, se niega o se altera)"]},
    {"nombre": "Medicamento", "descripcion": "Lo que se debe tomar, con su envase.",
     "variables": ["nombre", "envase reconocido o no por la percepción"]},
    {"nombre": "Toma", "descripcion": "Una dosis programada en la agenda y su desenlace.",
     "variables": ["franja del día (mañana, tarde o noche)", "hora de la dosis: pendiente o no",
                   "resultado: aceptó, se negó o se alteró"]},
    {"nombre": "Situación", "descripcion": "Lo que el marcador somático reconoce: quién, qué toma, a qué hora y en qué estado.",
     "variables": ["clave = medicamento | franja | estado de ánimo", "valor aprendido por cada opción (Q)",
                   "veces vivida"]},
    {"nombre": "Acción", "descripcion": "Lo que el robot decide y ejecuta.",
     "variables": ["insistir con calma, esperar diez minutos o avisar a la familia (las ordena el marcador)",
                   "recargar y reposo (metas del robot)", "paro inmediato (reflejo)",
                   "vía: planificada, atajo de malestar o reflejo"]},
]

RELACIONES = [
    {"de": "Persona", "a": "Toma", "texto": "recibe", "cardinalidad": "1 a N"},
    {"de": "Medicamento", "a": "Toma", "texto": "se entrega en", "cardinalidad": "1 a N"},
    {"de": "Toma", "a": "Situación", "texto": "ocurre en", "cardinalidad": "N a 1"},
    {"de": "Situación", "a": "Acción", "texto": "valora (marcador somático)", "cardinalidad": "1 a 3"},
    {"de": "Acción", "a": "Toma", "texto": "produce el resultado de", "cardinalidad": "N a 1"},
    {"de": "Toma", "a": "Situación", "texto": "su resultado refuerza el valor de", "cardinalidad": "N a 1"},
]

ESCENARIOS = [
    {"id": "normal", "nombre": "Toma sin novedad", "descripcion": "Hora de la dosis, ánimo neutro, envase reconocido y batería llena.",
     "escenario": {"hora_dosis": True, "franja": "manana", "polaridad": "neutra", "intensidad": 0.3, "envase_reconocido": True, "bateria": 90, "contacto": "ninguno"}},
    {"id": "enojo", "nombre": "Persona molesta", "descripcion": "Ánimo negativo de intensidad media: el marcador desaconseja insistir.",
     "escenario": {"hora_dosis": True, "franja": "tarde", "polaridad": "negativa", "intensidad": 0.55, "envase_reconocido": True, "bateria": 80, "contacto": "ninguno"}},
    {"id": "alegre", "nombre": "Persona de buen humor", "descripcion": "Ánimo positivo: favorece insistir con calma.",
     "escenario": {"hora_dosis": True, "franja": "manana", "polaridad": "positiva", "intensidad": 0.6, "envase_reconocido": True, "bateria": 80, "contacto": "ninguno"}},
    {"id": "envase", "nombre": "Envase no reconocido", "descripcion": "La percepción no identifica la caja: el marcador descarta insistir.",
     "escenario": {"hora_dosis": True, "franja": "noche", "polaridad": "neutra", "intensidad": 0.3, "envase_reconocido": False, "bateria": 70, "contacto": "ninguno"}},
    {"id": "malestar", "nombre": "Malestar intenso", "descripcion": "Polaridad negativa de intensidad alta: salta la cola y avisa a la familia.",
     "escenario": {"hora_dosis": True, "franja": "tarde", "polaridad": "negativa", "intensidad": 0.92, "envase_reconocido": True, "bateria": 75, "contacto": "ninguno"}},
    {"id": "reflejo", "nombre": "Obstáculo en el camino", "descripcion": "El sensor detecta un obstáculo: el reflejo de paro va directo al motor.",
     "escenario": {"hora_dosis": True, "franja": "manana", "polaridad": "neutra", "intensidad": 0.3, "envase_reconocido": True, "bateria": 85, "contacto": "obstaculo"}},
    {"id": "bateria", "nombre": "Batería baja sin dosis", "descripcion": "Sin dosis pendiente, la meta de recargar gana prioridad.",
     "escenario": {"hora_dosis": False, "franja": "tarde", "polaridad": "neutra", "intensidad": 0.3, "envase_reconocido": True, "bateria": 12, "contacto": "ninguno"}},
    {"id": "bateria_dosis", "nombre": "Batería baja con dosis pendiente", "descripcion": "La dosis pendiente deja la recarga en cola.",
     "escenario": {"hora_dosis": True, "franja": "manana", "polaridad": "neutra", "intensidad": 0.3, "envase_reconocido": True, "bateria": 12, "contacto": "ninguno"}},
]


def modelo() -> dict:
    """Objetos, relaciones y todos los parámetros del simulador: nada queda oculto."""
    return {
        "objetos": OBJETOS,
        "relaciones": RELACIONES,
        "parametros": {
            "alfa": S.ALFA, "umbral_malestar": S.UMBRAL_MALESTAR, "bateria_baja": S.BATERIA_BAJA,
            "memoria_trabajo": S.MEMORIA_TRABAJO, "recompensa": S.RECOMPENSA, "costo": S.COSTO, "prior": S.PRIOR,
            "ajuste_negativa": S.AJUSTE_NEGATIVA,
        },
        "vocabulario": {"acciones": S.ACCIONES, "resultados": S.RESULTADOS, "polaridades": S.POLARIDADES,
                        "franjas": S.FRANJAS, "contactos": S.CONTACTOS, "medicamentos": S.MEDICAMENTOS,
                        "etiquetas": S.ETIQUETA},
        "perfiles": {k: {"nombre": v["nombre"], "descripcion": v["descripcion"],
                         "accion_optima": entrenamiento.accion_optima(k)} for k, v in entrenamiento.PERFILES.items()},
        "escenarios": ESCENARIOS,
    }
