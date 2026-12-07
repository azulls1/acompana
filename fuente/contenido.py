# -*- coding: utf-8 -*-
"""Contenido único de la Actividad 2 grupal (IACC): prototipo de IA bioinspirado.
De aquí salen el .docx, el .pdf (versión de entrega y versión de revisión del equipo) y la semilla del portal.
Editar este archivo y correr construir.py."""

ENCABEZADO = {
    "actividad": "Actividad 2 grupal: prototipo de IA bioinspirado",
    "asignatura": "Inteligencia Artificial y Computación Cognitiva",
    "universidad": "UNIR México",
    "titulo": "Acompaña: robot bioinspirado para la toma segura de medicamentos en casa",
    "equipo": "Equipo 2073 F",
    "profesora": "Adriana Cervantes Castillo",
    "fecha": "6 de diciembre de 2026",
}

# Cada integrante bioinspira una función de naturaleza distinta (perceptiva, motora, mnésica, emocional).
INTEGRANTES = [
    ("Mauricio Alberto Álvarez Aspeitia", "percepcion"),
    ("César Iván Martínez Pérez", "motora"),
    ("Diego Alfonso Nájera Ortiz", "memoria"),
    ("Adonai Samael Hernández Mata", "emocion"),
]
TITULAR = "Adonai Samael Hernández Mata"

PROBLEMA = [
    ("Muchas personas mayores que viven solas toman varios medicamentos al día. Olvidar una dosis, repetirla o "
     "confundir dos cajas parecidas es frecuente, y la falta de adherencia reduce el beneficio de los tratamientos "
     "crónicos y puede llevar a complicaciones y visitas a urgencias (World Health Organization [WHO], 2003). "
     "Acompaña, el robot doméstico que propone el equipo, reconoce a la persona y sus medicamentos, le acerca la "
     "dosis a la hora indicada, recuerda lo ocurrido y adapta su trato a su estado de ánimo; si algo no va bien, "
     "avisa a un familiar."),
    ("El agente necesita cuatro funciones computacionales: percibir el entorno, a la persona y los envases; mover el "
     "brazo y la base con seguridad; guardar y recuperar horarios y sucesos; y valorar cada situación para decidir "
     "cómo actuar. La tabla 1 las relaciona con su bioinspiración y su responsable."),
]

TABLA_FUNCIONES = [
    ("Percibir a la persona y los envases", "Percepción visual (Tema 6)", "Marr (1982); Ellis y Young (1988/1992)", "Mauricio Alberto Álvarez Aspeitia"),
    ("Acercar la dosis con el brazo", "Función motora (Tema 6)", "Control motor jerárquico (Kandel et al., 2013)", "César Iván Martínez Pérez"),
    ("Guardar horarios y sucesos", "Memoria (Tema 8)", "Atkinson y Shiffrin (1968); Baddeley y Hitch (1974)", "Diego Alfonso Nájera Ortiz"),
    ("Valorar la situación y decidir el trato", "Emoción (Tema 7)", "Marcador somático de Damasio (1994)", "Adonai Samael Hernández Mata"),
]

# Por función: modelo natural (texto), algoritmo artificial (texto), tecnologías de IA, y los pasos de la figura
# (fila superior: modelo natural; fila inferior: algoritmo del robot, paso a paso y en correspondencia).
# Los textos de las cajas son cortos a propósito: la figura se inserta a su tamaño real y el rótulo va a 8,5 pt.
# "condicion": rombo o decisión y retorno de cada figura (ver construir.py).
FUNCIONES = {
    "percepcion": {
        "titulo": "Percepción visual: reconocer a la persona y el medicamento",
        "modelo": ("Marr (1982) explica la visión como una construcción modular en tres representaciones: el bosquejo "
                   "inicial (bordes y contornos), el esquema 2½D, centrado en el observador, y el modelo 3D, centrado en "
                   "el objeto. Ellis y Young (1988/1992) proponen un modelo similar, de cuatro niveles, que termina en "
                   "el reconocimiento: una unidad de reconocimiento accede a la memoria semántica y da las propiedades "
                   "del objeto o del rostro. El robot combina ambos modelos."),
        "algoritmo": ("Una cámara RGB-D capta la escena; las primeras capas de una red convolucional extraen bordes y "
                   "texturas (bosquejo inicial); la profundidad y la segmentación separan las superficies visibles "
                   "(2½D); la pose 6D ubica la caja o el pastillero y un modelo de malla reconstruye el rostro (3D); un "
                   "vector de rasgos se compara con la memoria para saber quién es la persona y qué medicamento tiene "
                   "enfrente, y la etiqueta se lee con OCR. Si la coincidencia es baja, repite la toma."),
        "tecnologias": ("CNN, pose 6D, vectores de rasgos y OCR (aprendizaje supervisado)."),
        "natural": ["Imagen en la\nretina", "Bosquejo inicial:\nbordes y brillo", "Esquema 2½D:\nlo visible", "Modelo 3D:\nforma del objeto", "Reconocimiento y\nmemoria semántica"],
        "artificial": ["Cámara RGB-D", "CNN: bordes\ny texturas", "Profundidad y\nsegmentación", "Pose 6D (envase)\nmalla (rostro)", "Vectores de\nrasgos y OCR"],
    },
    "motora": {
        "titulo": "Función motora: acercar la dosis con seguridad",
        "modelo": ("El control motor humano es jerárquico: ante un estímulo se selecciona la acción; el área motora "
                   "suplementaria y la corteza premotora la planifican; la corteza motora primaria la programa; y la "
                   "médula espinal la ejecuta. Los reflejos se resuelven en la médula sin pasar por los niveles "
                   "superiores (Kandel et al., 2013; Universidad Internacional de La Rioja [UNIR], 2026)."),
        "algoritmo": ("La meta («entregar la dosis de las 8:00») activa un árbol de comportamiento que elige la acción (ir "
                   "a la cocina, tomar el pastillero). Un planificador calcula una trayectoria sin choques; la "
                   "cinemática inversa la convierte en consignas por articulación; y un control de impedancia mueve el "
                   "brazo con suavidad. Como el reflejo medular, un sensor de fuerza o de proximidad detiene el brazo al "
                   "instante, sin consultar al planificador."),
        "tecnologias": ("Árbol de comportamiento, RRT*, cinemática inversa, impedancia e imitación."),
        "natural": ["Estímulo\n(interno o externo)", "Selección\nde la acción", "Planificación\n(AMS y premotora)", "Programación\n(corteza motora)", "Ejecución (médula\ny músculo)"],
        "artificial": ["Meta: entregar\nla dosis", "Árbol de\ncomportamiento", "RRT*: trayectoria\nsin choques", "Cinemática\ninversa", "Control de\nimpedancia"],
    },
    "memoria": {
        "titulo": "Memoria: horarios, sucesos y habilidades",
        "modelo": ("Atkinson y Shiffrin (1968) proponen almacenes: la memoria sensorial retiene un instante lo que entra "
                   "por cada sentido; la de corto plazo selecciona y repasa; y la de largo plazo, cuyos contenidos se "
                   "clasifican en declarativos (semánticos y episódicos) y procedimentales. Baddeley y Hitch (1974) "
                   "describen la memoria operativa como un ejecutivo central que coordina el lazo fonológico y la agenda "
                   "visuoespacial; Baddeley (2000) añade el retén episódico."),
        "algoritmo": ("El robot conserva unos segundos de video y audio en un búfer circular. Un gestor de atención, a modo "
                   "de ejecutivo central, pasa a la memoria de trabajo solo lo relevante, limitado a unos siete "
                   "elementos (Miller, 1956, como se citó en UNIR, 2026): diálogo, posición y suceso en curso. Al cerrar "
                   "la toma, el suceso se consolida con marca de tiempo en la bitácora episódica; los medicamentos viven "
                   "en un grafo semántico y las rutinas de agarre, en la memoria procedimental. Si la tarea lo pide, el "
                   "robot recupera agenda y sucesos previos hacia la memoria de trabajo."),
        "tecnologias": ("Búfer circular, atención o transformers, grafo de conocimiento y base vectorial."),
        "natural": ["Memoria sensorial\n(icónica y ecoica)", "Ejecutivo central\n(atención)", "Lazo, agenda y\nretén episódico", "Consolidación", "Largo plazo:\ndeclarativa y\nprocedimental"],
        "artificial": ["Búfer circular:\nvideo y audio", "Atención\n(transformer):\n~7 elementos", "Memoria de\ntrabajo: diálogo,\nmapa y suceso", "Escritura con\nmarca de tiempo", "Grafo de\nconocimiento y\nbase vectorial"],
    },
    "emocion": {
        "titulo": "Emoción: valorar la situación y decidir el trato",
        "modelo": ("Para Damasio (1994), las emociones son estados del cuerpo que la corteza prefrontal ventromedial "
                   "asocia con situaciones vividas. Al repetirse una situación, ese «marcador somático» se reactiva y "
                   "favorece o descarta opciones antes de razonar (Bechara et al., 2000). Toda emoción tiene identidad, "
                   "polaridad e intensidad y se expresa en rostro y voz (UNIR, 2026)."),
        "algoritmo": ("El robot estima la emoción de la persona con dos redes, una para el rostro y otra para la voz, y "
                   "obtiene polaridad, intensidad y emoción básica. En la analogía, el estado corporal que «lee» es el "
                   "de la persona, no el suyo. Cada situación (quién, qué toma, a qué hora y en qué estado) tiene un "
                   "valor aprendido por refuerzo con el resultado de la toma (aceptó, se negó o se alteró): es su "
                   "marcador somático y ordena las opciones (insistir, esperar diez minutos o avisar a la familia) antes "
                   "de que el planificador las evalúe. El robot calcula también su etiqueta emocional con variables "
                   "internas (batería, metas) y la expresa con voz y pantalla."),
        "tecnologias": ("CNN facial, transformer de audio, aprendizaje por refuerzo (Sutton y Barto, 2018), síntesis de voz."),
        "natural": ["Situación\nvivida", "Estado corporal\n(amígdala)", "Marcador somático\n(prefrontal VM)", "Sesgo de opciones\nantes de razonar", "Decisión y\nsentimiento"],
        "artificial": ["Rostro (CNN) y\nvoz (transformer)", "Polaridad,\nintensidad y\nemoción básica", "Valor Q por\nsituación\n(refuerzo)", "Ordena: insistir,\nesperar o avisar", "Acción y voz\n(síntesis TTS)"],
    },
}

UNIFICADO = [
    ("Las cuatro funciones se integran alrededor de una memoria de trabajo común, que hace de pizarra compartida "
     "(figura 5). La percepción escribe en ella a quién ve y qué envase tiene enfrente, y lee la memoria a largo plazo "
     "para reconocerlos; la memoria aporta la agenda, lo ocurrido antes y los datos del medicamento; la emoción valora "
     "la situación y entrega opciones ordenadas; y la selección de la acción (árbol de comportamiento), punto de unión "
     "con la función motora, elige la opción que cumple la meta. La función motora la ejecuta y su resultado vuelve "
     "como refuerzo a la emoción y como suceso a la memoria episódica. Tecnologías: pizarra o memoria de trabajo "
     "compartida, árbol de comportamiento para la selección y aprendizaje por refuerzo para el valor de cada opción."),
    ("Hay dos atajos, como en el cerebro: el reflejo de paro va del sensor de fuerza al motor, y un malestar intenso "
     "salta la cola y avisa a la familia. La batería es un motivo primario homeostático (Hull, 1943, como se citó en "
     "UNIR, 2026): la necesidad (batería baja) genera un impulso, el robot actúa para recargar y el impulso se reduce; "
     "esa meta gana prioridad salvo que haya una dosis pendiente."),
]

MODELO_ALTO_NIVEL = ("El prototipo trabaja con cinco objetos y sus atributos: Persona (id, rostro, ánimo), Toma (hora, dosis, estado), "
                     "Medicamento (nombre, dosis, envase), Situación (persona, medicamento, franja, estado) y Acción (insistir, "
                     "esperar, avisar). Una persona tiene muchas tomas y cada toma es de un medicamento; cada situación guarda "
                     "sus valores Q, uno por acción.")

CONCLUSION = (
    "Acompaña muestra que la bioinspiración no es una metáfora: cada etapa de un modelo cognitivo se vuelve un paso "
    "concreto del algoritmo, y el marcador somático permite que el robot aprenda de cada toma cómo tratar a cada persona."
)

# Las cursivas se marcan con *...* y construir.py las convierte en runs (APA 7: títulos de libros, nombre y volumen de revista).
REFERENCIAS = [
    "Atkinson, R. C., y Shiffrin, R. M. (1968). Human memory: A proposed system and its control processes. En K. W. Spence "
    "y J. T. Spence (Eds.), *The psychology of learning and motivation* (Vol. 2, pp. 89–195). Academic Press. "
    "https://doi.org/10.1016/S0079-7421(08)60422-3",
    "Baddeley, A. (2000). The episodic buffer: A new component of working memory? *Trends in Cognitive Sciences, 4*(11), "
    "417–423. https://doi.org/10.1016/S1364-6613(00)01538-2",
    "Baddeley, A. D., y Hitch, G. (1974). Working memory. En G. H. Bower (Ed.), *The psychology of learning and motivation* "
    "(Vol. 8, pp. 47–89). Academic Press. https://doi.org/10.1016/S0079-7421(08)60452-1",
    "Bechara, A., Damasio, H., y Damasio, A. R. (2000). Emotion, decision making and the orbitofrontal cortex. *Cerebral "
    "Cortex, 10*(3), 295–307. https://doi.org/10.1093/cercor/10.3.295",
    "Damasio, A. R. (1994). *Descartes' error: Emotion, reason, and the human brain*. G. P. Putnam's Sons.",
    "Ellis, A. W., y Young, A. W. (1992). *Neuropsicología cognitiva humana*. Masson. (Obra original publicada en 1988)",
    "Kandel, E. R., Schwartz, J. H., Jessell, T. M., Siegelbaum, S. A., y Hudspeth, A. J. (Eds.). (2013). *Principles of neural "
    "science* (5.ª ed.). McGraw-Hill.",
    "Marr, D. (1982). *Vision: A computational investigation into the human representation and processing of visual "
    "information*. W. H. Freeman.",
    "Sutton, R. S., y Barto, A. G. (2018). *Reinforcement learning: An introduction* (2.ª ed.). MIT Press.",
    "Universidad Internacional de La Rioja. (2026). *Inteligencia Artificial y Computación Cognitiva: Temas 6, 7 y 8* "
    "[Material de la asignatura]. UNIR México.",
    "World Health Organization. (2003). *Adherence to long-term therapies: Evidence for action* (E. Sabaté, Ed.). "
    "https://iris.who.int/handle/10665/42682",
]

# Pies de figura: (título en cursiva, nota). APA 7: «Adaptado de…» cuando el esquema sintetiza un modelo publicado.
PIES = {
    "percepcion": ("Percepción visual.", "Adaptado de Marr (1982) y Ellis y Young (1988/1992)."),
    "motora": ("Función motora.", "Adaptado de Kandel et al. (2013) y UNIR (2026)."),
    "memoria": ("Memoria.", "Adaptado de Atkinson y Shiffrin (1968) y Baddeley y Hitch (1974)."),
    "emocion": ("Emoción.", "Adaptado de Damasio (1994)."),
    "union": ("Integración de las cuatro funciones en el prototipo Acompaña.", "Elaboración propia."),
}
