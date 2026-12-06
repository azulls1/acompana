# -*- coding: utf-8 -*-
"""Contenido único de la Actividad 2 grupal (IACC): prototipo de IA bioinspirado.
De aquí salen el .docx, el .pdf (versión de entrega y versión de revisión del equipo) y la semilla del portal.
Editar este archivo y correr construir.py."""

ENCABEZADO = {
    "actividad": "Actividad 2 grupal. Diseño de un prototipo de IA bioinspirado",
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
     "confundir dos cajas parecidas es frecuente, y la falta de adherencia empeora la enfermedad y aumenta las visitas "
     "a urgencias. El equipo propone Acompaña, un robot doméstico que reconoce a la persona y sus medicamentos, le "
     "acerca la dosis correcta a la hora indicada, recuerda lo que ya ocurrió y adapta su trato al estado de ánimo de "
     "la persona; si algo no va bien, avisa a un familiar. El prototipo se describe a nivel conceptual, sin código."),
    ("Para cumplir su objetivo el agente necesita cuatro funciones computacionales: percibir el entorno, a la persona "
     "y los envases; mover el brazo y la base con seguridad; guardar y recuperar horarios y sucesos; y valorar cada "
     "situación para decidir cómo actuar. La tabla 1 las relaciona con su bioinspiración y su responsable."),
]

TABLA_FUNCIONES = [
    ("Percibir a la persona y los envases", "Percepción visual (Tema 6)", "Marr (1982); Ellis y Young (1992)", "Mauricio Alberto Álvarez Aspeitia"),
    ("Acercar la dosis con el brazo", "Función motora (Tema 6)", "Secuencia jerárquica del control motor", "César Iván Martínez Pérez"),
    ("Guardar horarios y sucesos", "Memoria (Tema 8)", "Atkinson y Shiffrin (1968); Baddeley y Hitch (1974)", "Diego Alfonso Nájera Ortiz"),
    ("Valorar la situación y decidir el trato", "Emoción (Tema 7)", "Marcador somático de Damasio (1994)", "Adonai Samael Hernández Mata"),
]

# Por función: modelo natural (texto), algoritmo artificial (texto), tecnologías de IA, y los pasos de la figura
# (fila superior: modelo natural; fila inferior: algoritmo del robot, paso a paso y en correspondencia).
FUNCIONES = {
    "percepcion": {
        "titulo": "Percepción visual: reconocer a la persona y el medicamento",
        "modelo": ("Marr (1982) explica la visión como una construcción modular en tres representaciones: el bosquejo "
                   "inicial, con cambios de intensidad, bordes y contornos; el esquema 2½D, centrado en el observador; "
                   "y el modelo 3D, centrado en el objeto e independiente del punto de vista. Ellis y Young (1992) "
                   "añaden un cuarto nivel en el que una unidad de reconocimiento accede a la memoria semántica para "
                   "identificar el objeto o el rostro y sus atributos."),
        "algoritmo": ("El robot recorre las mismas etapas. Una cámara RGB-D capta la escena; las primeras capas de una "
                      "red convolucional extraen bordes y texturas (bosquejo inicial); la profundidad y la segmentación "
                      "separan las superficies visibles (2½D); la estimación de pose 6D reconstruye la caja o el pastillero "
                      "y la malla del rostro (3D); por último, un vector de rasgos se compara con la memoria para decir "
                      "quién es la persona y qué medicamento tiene enfrente, y la etiqueta impresa se lee con OCR."),
        "tecnologias": "Redes convolucionales, estimación de pose 6D, reconocimiento facial por vectores de rasgos y OCR, con aprendizaje supervisado.",
        "natural": ["Imagen en la retina", "Bosquejo inicial:\nbordes y brillo", "Esquema 2½D:\nlo visible", "Modelo 3D:\nforma del objeto", "Reconocimiento y\nmemoria semántica"],
        "artificial": ["Cámara RGB-D", "CNN: bordes\ny texturas", "Profundidad y\nsegmentación", "Pose 6D del envase\ny malla del rostro", "Rasgos → identidad,\nmedicamento y OCR"],
    },
    "motora": {
        "titulo": "Función motora: acercar la dosis con seguridad",
        "modelo": ("El control motor humano es jerárquico. Ante un estímulo, interno o externo, se selecciona la acción; "
                   "el área motora suplementaria y la corteza premotora la planifican; la corteza motora primaria la "
                   "programa en órdenes musculares; y la médula espinal la ejecuta. Los reflejos se resuelven en la "
                   "médula sin pasar por los niveles superiores (Universidad Internacional de La Rioja, 2026; Kandel "
                   "et al., 2013)."),
        "algoritmo": ("La meta («entregar la dosis de las 8:00») activa un árbol de comportamiento que elige la acción "
                      "(ir a la cocina, tomar el pastillero, acercarlo). Un planificador de trayectorias calcula un camino "
                      "libre de choques; la cinemática inversa lo convierte en consignas para cada articulación; y un "
                      "control de impedancia mueve el brazo con suavidad. Igual que el reflejo medular, un sensor de fuerza "
                      "o de proximidad detiene el brazo al instante, sin consultar al planificador."),
        "tecnologias": "Árboles de comportamiento, planificación RRT*, cinemática inversa, control de impedancia y aprendizaje por imitación para el agarre.",
        "natural": ["Estímulo\n(interno o externo)", "Selección\nde la acción", "Planificación\n(AMS y premotora)", "Programación\n(corteza motora)", "Ejecución\n(médula y músculo)"],
        "artificial": ["Meta: entregar\nla dosis", "Árbol de\ncomportamiento", "Trayectoria\nsin choques (RRT*)", "Cinemática inversa:\nconsignas", "Control de\nimpedancia"],
        "reflejo": "Reflejo: sensor de fuerza o proximidad → paro inmediato",
    },
    "memoria": {
        "titulo": "Memoria: horarios, sucesos y habilidades",
        "modelo": ("Atkinson y Shiffrin (1968) proponen un sistema de almacenes: la memoria sensorial retiene un instante "
                   "lo que entra por cada sentido; la memoria a corto plazo selecciona y repasa; y la memoria a largo "
                   "plazo guarda contenidos declarativos (semánticos y episódicos) y procedimentales. Baddeley y Hitch "
                   "(1974) describen la memoria operativa como un ejecutivo central que coordina el lazo fonológico y la "
                   "agenda visuoespacial; Baddeley (2000) añade el retén episódico, que integra todo en un suceso."),
        "algoritmo": ("El robot conserva unos segundos de video y audio en un búfer circular. Un gestor de atención, a "
                      "modo de ejecutivo central, pasa a la memoria de trabajo solo lo relevante y la limita a unos "
                      "siete elementos: lo que dijo la persona, su posición en el mapa de la casa y el suceso en curso. "
                      "Al cerrar cada toma, el suceso se consolida con marca de tiempo en la bitácora episódica; los "
                      "medicamentos, dosis e interacciones viven en un grafo semántico; y las rutinas de agarre, como "
                      "políticas aprendidas, en la memoria procedimental."),
        "tecnologias": "Búfer circular, mecanismos de atención, grafo de conocimiento, base de datos vectorial para recuperar sucesos y redes recurrentes o transformers para el contexto.",
        "natural": ["Memoria sensorial\n(icónica y ecoica)", "Ejecutivo central\n(atención)", "Lazo, agenda y\nretén episódico", "Consolidación", "Largo plazo: semántica,\nepisódica y procedimental"],
        "artificial": ["Búfer circular de\nvideo y audio", "Gestor de atención\n(~7 elementos)", "Contexto: diálogo,\nmapa y suceso", "Escritura con\nmarca de tiempo", "Grafo, bitácora\ny políticas"],
    },
    "emocion": {
        "titulo": "Emoción: valorar la situación y decidir el trato",
        "modelo": ("Para Damasio (1994), las emociones son estados del cuerpo que la corteza prefrontal ventromedial "
                   "asocia con situaciones vividas. Al repetirse una situación parecida, ese «marcador somático» se "
                   "reactiva y descarta o favorece opciones antes de razonar, lo que agiliza la decisión (Bechara et "
                   "al., 2000). Toda emoción se describe además por su identidad (básica o secundaria), su polaridad "
                   "y su intensidad, y se expresa en el rostro y la voz (Universidad Internacional de La Rioja, 2026)."),
        "algoritmo": ("El robot estima la emoción de la persona con dos redes, una para la expresión facial y otra para la "
                      "voz, y obtiene polaridad, intensidad y emoción básica. Cada situación (quién, qué toma, a qué hora "
                      "y en qué estado) tiene un valor aprendido por refuerzo a partir de lo que pasó antes: si la persona "
                      "aceptó, se negó o se alteró. Ese valor actúa como marcador somático y ordena las opciones (insistir "
                      "con calma, esperar diez minutos o avisar a la familia) antes de que el planificador las evalúe. El "
                      "robot calcula también su propia etiqueta emocional según cumple sus metas y la expresa con la voz "
                      "y la pantalla."),
        "tecnologias": "Redes convolucionales para la expresión facial, transformers de audio para la voz, aprendizaje por refuerzo (Sutton y Barto, 2018) y síntesis de voz con prosodia.",
        "natural": ["Situación\nvivida", "Estado corporal\n(amígdala)", "Marcador somático\n(corteza ventromedial)", "Sesgo de opciones\nantes de razonar", "Decisión y\nsentimiento"],
        "artificial": ["Rostro, voz\ny contexto", "Polaridad, intensidad\ny emoción básica", "Valor aprendido\npor situación", "Ordena: insistir,\nesperar o avisar", "Acción y etiqueta\nemocional propia"],
    },
}

UNIFICADO = [
    ("Las cuatro funciones se integran alrededor de una memoria de trabajo común, que hace de pizarra compartida "
     "(figura 5). La percepción escribe en ella a quién ve y qué envase tiene enfrente; la memoria aporta la agenda de "
     "tomas, lo ocurrido en las anteriores y los datos del medicamento; la emoción valora la situación y entrega una "
     "lista de opciones ordenada; y la selección de la acción, punto de unión con la función motora, elige la opción "
     "que cumple la meta del momento. La función motora la ejecuta, y su resultado vuelve como refuerzo a la emoción y "
     "como suceso a la memoria episódica."),
    ("Hay dos atajos, como en el cerebro: el reflejo de paro va directo del sensor al motor, y una lectura de malestar "
     "intenso salta la cola y avisa a la familia. La batería funciona como un motivo primario homeostático (Hull, en "
     "Universidad Internacional de La Rioja, 2026): cuando baja, la meta de recargar gana prioridad salvo que haya una "
     "dosis pendiente. El modelo de alto nivel trabaja con cinco objetos: Persona, Medicamento, Toma, Situación y Acción."),
]

CONCLUSION = (
    "Acompaña muestra que la bioinspiración no es una metáfora: cada etapa de un modelo cognitivo se vuelve un paso "
    "concreto del algoritmo, y el marcador somático permite que el robot aprenda de cada toma cómo tratar a cada persona, "
    "que es lo que vuelve aceptable la ayuda en casa."
)

REFERENCIAS = [
    "Atkinson, R. C., y Shiffrin, R. M. (1968). Human memory: A proposed system and its control processes. En K. W. Spence "
    "y J. T. Spence (Eds.), The psychology of learning and motivation (Vol. 2, pp. 89-195). Academic Press.",
    "Baddeley, A. (2000). The episodic buffer: A new component of working memory? Trends in Cognitive Sciences, 4(11), "
    "417-423. https://doi.org/10.1016/S1364-6613(00)01538-2",
    "Baddeley, A. D., y Hitch, G. (1974). Working memory. En G. H. Bower (Ed.), The psychology of learning and motivation "
    "(Vol. 8, pp. 47-89). Academic Press.",
    "Bechara, A., Damasio, H., y Damasio, A. R. (2000). Emotion, decision making and the orbitofrontal cortex. Cerebral "
    "Cortex, 10(3), 295-307. https://doi.org/10.1093/cercor/10.3.295",
    "Damasio, A. R. (1994). Descartes' error: Emotion, reason, and the human brain. Putnam.",
    "Ellis, A. W., y Young, A. W. (1992). Neuropsicología cognitiva humana. Masson.",
    "Kandel, E. R., Schwartz, J. H., Jessell, T. M., Siegelbaum, S. A., y Hudspeth, A. J. (2013). Principles of neural "
    "science (5.ª ed.). McGraw-Hill.",
    "Marr, D. (1982). Vision: A computational investigation into the human representation and processing of visual "
    "information. W. H. Freeman.",
    "Sutton, R. S., y Barto, A. G. (2018). Reinforcement learning: An introduction (2.ª ed.). MIT Press.",
    "Universidad Internacional de La Rioja. (2026). Inteligencia Artificial y Computación Cognitiva: Temas 6, 7 y 8 "
    "[Material de la asignatura]. UNIR México.",
]
