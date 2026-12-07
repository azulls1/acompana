<div align="center">

# 🤖 Acompaña · Robot bioinspirado

**Un robot doméstico bioinspirado que ayuda a una persona mayor que vive sola a tomar sus medicamentos, convertido en un portal interactivo, verificable y con un simulador del agente**

![Angular](https://img.shields.io/badge/Angular-22-04202C?logo=angular&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-304040?logo=tailwindcss&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-0.141-5B7065?logo=fastapi&logoColor=white) ![Celery](https://img.shields.io/badge/Celery-5.6-04202C?logo=celery&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-7-304040?logo=redis&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Postgres_15-5B7065?logo=supabase&logoColor=white) ![Docker Swarm](https://img.shields.io/badge/Docker_Swarm-Traefik-04202C?logo=docker&logoColor=white)

**[🌐 Portal en vivo](https://acompana.iagentek.com.mx)** · **[🎬 Video del recorrido](docs/readme/recorrido.mp4)** · **[🧪 Simulador](https://acompana.iagentek.com.mx/simulador)** · **[📦 Descargas](https://acompana.iagentek.com.mx/descargas)** · **[🛡️ Cumplimiento](https://acompana.iagentek.com.mx/cumplimiento)**

*UNIR México · Maestría en Inteligencia Artificial · Inteligencia Artificial y Computación Cognitiva · Actividad 2 grupal*
*Equipo 2073 F · Profesora: Adriana Cervantes Castillo · Diciembre de 2026*

<img src="docs/readme/recorrido.gif" alt="Recorrido animado por el portal Acompaña: resumen, problema y equipo, percepción, emoción con la figura isométrica del marcador somático, diagrama unificado, simulador con refuerzos, reflejo de paro y aviso por malestar, entrenamiento con una persona simulada y descargas" width="100%">

</div>

## ✨ En una mirada

| Problema | Equipo | Documento | Portal | Cumplimiento | Pruebas |
|---|---|---|---|---|---|
| 💊 Adherencia a los medicamentos en personas mayores que viven solas | 👥 **4** integrantes · **4** funciones cognitivas | 📄 **5** páginas · Calibri 12 · interlineado 1,5 · **5** figuras · **11** referencias APA | 🌐 **14** páginas · **2** figuras isométricas · **9** diagramas | ✅ **14/14** comprobaciones | 🧪 **228** pruebas del backend · **12** del recorrido con navegador |

| Función cognitiva | Modelo de la neurociencia o la psicología | Qué hace en el robot |
|---|---|---|
| 👁️ **Percepción** (Tema 6) | Marr (1982) · Ellis y Young (1988/1992) | De la cámara RGB-D al vector de rasgos: reconoce a la persona y el medicamento y lee la etiqueta |
| 🦾 **Motora** (Tema 6) | Control motor jerárquico, con reflejo | Un árbol de comportamiento elige la acción, el planificador traza el camino y el brazo acerca la dosis con suavidad; un sensor detiene todo al instante |
| 🧠 **Memoria** (Tema 8) | Atkinson y Shiffrin (1968) · Baddeley y Hitch (1974) | Búfer, memoria de trabajo como pizarra común, bitácora episódica y grafo de medicamentos |
| ❤️ **Emoción** (Tema 7) | Marcador somático de Damasio (1994) | Valora cada situación, aprende de lo que pasó con `Q ← Q + α(r − Q)` y ordena insistir, esperar o avisar |

Las cuatro funciones se integran alrededor de una **memoria de trabajo común** (la pizarra), con dos atajos como en el cerebro (el **reflejo de paro** y el **aviso por malestar intenso**) y la batería como motivo homeostático.

## 🧭 Contenido

- [Qué es](#-qué-es)
- [El equipo y el reparto de funciones](#-el-equipo-y-el-reparto-de-funciones)
- [Cómo cubre el enunciado](#-cómo-cubre-el-enunciado)
- [Recorrido por el portal](#️-recorrido-por-el-portal)
- [Lo interactivo](#-lo-interactivo)
- [En el celular](#-en-el-celular)
- [Figuras y diagramas](#-figuras-y-diagramas)
- [Arquitectura](#️-arquitectura)
- [Metodología](#-metodología)
- [Diseño](#-diseño)
- [Validación](#-validación)
- [Entregables](#-entregables)
- [Estructura del repositorio](#-estructura-del-repositorio)
- [Reproducir](#️-reproducir)

## 📌 Qué es

### El problema

Muchas personas mayores que viven solas toman varios medicamentos al día. Olvidar una dosis, repetirla o confundir dos cajas
parecidas es frecuente, y la falta de adherencia empeora la enfermedad y aumenta las visitas a urgencias.

### La propuesta

**Acompaña** es un robot doméstico que reconoce a la persona y sus medicamentos, le acerca la dosis correcta a la hora
indicada, recuerda lo que ya ocurrió y adapta su trato al estado de ánimo de la persona; si algo no va bien, avisa a un
familiar. El documento entregado (5 páginas, Calibri 12, interlineado 1,5) lo describe a nivel conceptual, sin código; este
portal lo presenta función por función, lo comprueba contra el enunciado y deja **ver decidir y aprender al agente** en un
simulador.

El agente necesita cuatro funciones computacionales: percibir el entorno, a la persona y los envases; mover el brazo y la
base con seguridad; guardar y recuperar horarios y sucesos; y valorar cada situación para decidir cómo actuar.

Este repositorio mantiene **dos capas que nunca se mezclan**:

| Capa | Qué es | Fuente |
|---|---|---|
| **A. La propuesta académica** | Problema, funciones, modelos, algoritmos, integración, conclusión y referencias APA | `fuente/contenido.py`, el mismo archivo que genera el .docx y el .pdf entregados |
| **B. El portal** | La aplicación que lo presenta, lo verifica y le agrega un simulador | Este repositorio |

> [!NOTE]
> **Una sola fuente de verdad.** El portal no reescribe el texto del documento: lo recibe de la base de datos, que se carga con
> `scripts/generar_semilla.py` desde `fuente/contenido.py`. La página de cumplimiento busca ese mismo texto dentro del .docx
> entregado, así que **el portal no puede decir algo distinto del documento**.

> [!IMPORTANT]
> El simulador, el refuerzo del marcador somático, el entrenamiento con una persona simulada y la verificación de cumplimiento
> son **ampliaciones del portal**: se rotulan así y **no sustituyen al documento**, que sigue siendo la propuesta del equipo.

> [!NOTE]
> **Sin datos personales.** Los medicamentos (A y B), los perfiles de persona y las cifras del simulador son ilustrativos. La
> memoria del robot vive en el navegador de cada visitante; el servidor solo guarda entrenamientos y paquetes ZIP.

## 👥 El equipo y el reparto de funciones

Cada integrante bioinspira una función de **naturaleza distinta** (perceptiva, motora, mnésica y emocional), como pide el
enunciado.

| Integrante | Función | Modelo cognitivo de referencia |
|---|---|---|
| Mauricio Alberto Álvarez Aspeitia | 👁️ Percepción visual | Marr (1982); Ellis y Young (1988/1992) |
| César Iván Martínez Pérez | 🦾 Función motora | Secuencia jerárquica del control motor |
| Diego Alfonso Nájera Ortiz | 🧠 Memoria | Atkinson y Shiffrin (1968); Baddeley y Hitch (1974); Baddeley (2000) |
| **Adonai Samael Hernández Mata** | ❤️ **Emoción** (titular) | Marcador somático de Damasio (1994); Bechara et al. (2000) |

> [!IMPORTANT]
> **El reparto de funciones es una propuesta que el equipo todavía revisa:** cada integrante puede conservar o cambiar la suya
> antes de la entrega final. El portal lo dice en la página [Equipo](https://acompana.iagentek.com.mx/equipo).

**La parte de Adonai es la emoción**, la función que el enunciado dice que se aprecia por la creatividad de incluirla. El
marcador somático de Damasio se vuelve un algoritmo concreto: dos redes estiman la polaridad y la intensidad del ánimo (rostro
y voz); cada situación (medicamento, franja del día y estado de ánimo) tiene un valor aprendido por opción, con un sesgo
innato al principio; el valor ordena **insistir con calma, esperar diez minutos o avisar a la familia** antes de que el
planificador evalúe nada; y tras cada toma se actualiza con el resultado. Es la pieza que el simulador y la figura isométrica
del marcador permiten **manipular**.

## ✅ Cómo cubre el enunciado

Cada requisito se **comprueba en el servidor**: el texto de cada función y del planteamiento se busca en el .docx entregado y
el formato se lee del propio documento (páginas del PDF exportado por Word, fuente e interlineado). Nada se marca a mano:
[ver cumplimiento en vivo](https://acompana.iagentek.com.mx/cumplimiento).

| Paso del enunciado | Cómo lo cubre | Dónde |
|---|---|---|
| **1. Problema real** | Adherencia a los medicamentos de personas mayores que viven solas | [/problema](https://acompana.iagentek.com.mx/problema) |
| **2. Funciones computacionales** | Percibir, mover el brazo, guardar horarios y sucesos, y valorar para decidir (tabla 1) | [/problema](https://acompana.iagentek.com.mx/problema) |
| **3. Funciones cognitivas** | Una por integrante y de naturaleza distinta: perceptiva, motora, mnésica y emocional | [/equipo](https://acompana.iagentek.com.mx/equipo) |
| **4. Un modelo cognitivo por función** | Marr y Ellis y Young; control motor jerárquico; Atkinson y Shiffrin con Baddeley; marcador somático de Damasio | [/funcion/percepcion](https://acompana.iagentek.com.mx/funcion/percepcion) |
| **5. Descripción del modelo con su esquema** | El modelo natural va arriba en cada una de las figuras del documento | [/funcion/memoria](https://acompana.iagentek.com.mx/funcion/memoria) |
| **6. Transferencia a la IA** | Diagrama de flujo y algoritmo por función, etapa por etapa en correspondencia con el modelo natural | [/funcion/emocion](https://acompana.iagentek.com.mx/funcion/emocion) |
| **7. Diagrama unificado** | Figura 5 y dos párrafos: pizarra común, reflejo de paro, aviso por malestar y batería | [/unificado](https://acompana.iagentek.com.mx/unificado) |

**Lo que suma puntos**

| Extra | Evidencia |
|---|---|
| **Tecnologías de IA concretas** | CNN, estimación de pose 6D, OCR, RRT\*, grafo de conocimiento, transformers, aprendizaje por refuerzo y más, nombradas en cada función |
| **Modelo de alto nivel** | Cinco objetos (Persona, Toma, Medicamento, Situación y Acción) con los atributos y las relaciones que esboza el documento, y en el portal sus variables y seis relaciones · [/modelo](https://acompana.iagentek.com.mx/modelo) |
| **Emoción, con creatividad** | Marcador somático de Damasio (1994) como función elegida · [/funcion/emocion](https://acompana.iagentek.com.mx/funcion/emocion) |
| **Referencias en APA** | Once referencias con cursivas APA 7 y enlaces a los DOI, todas presentes en el documento · [/referencias](https://acompana.iagentek.com.mx/referencias) |

<details>
<summary><b>Las 17 comprobaciones del servidor</b></summary>

| Id | Grupo | Requisito | Estado |
|---|---|---|---|
| P1 | Los 7 pasos | 1. Elegir un problema real | ✅ |
| P2 | Los 7 pasos | 2. Analizar las funciones computacionales que necesita el agente | ✅ |
| P3 | Los 7 pasos | 3. Cada integrante elige una función cognitiva, de naturaleza distinta | ✅ |
| P4 | Los 7 pasos | 4. Elegir un modelo cognitivo para cada función | ✅ |
| P5 | Los 7 pasos | 5. Describir cada modelo con su esquema | ✅ |
| P6 | Los 7 pasos | 6. Transferir cada modelo a la IA: diagrama de flujo y algoritmo | ✅ |
| P7 | Los 7 pasos | 7. Diagrama unificado del agente, con su descripción | ✅ |
| S1 | Suma puntos | Nombrar tecnologías de IA concretas | ✅ |
| S2 | Suma puntos | Esbozar el modelo de alto nivel: objetos, variables y relaciones | ✅ |
| S3 | Suma puntos | Elegir con creatividad la emoción | ✅ |
| S4 | Suma puntos | Citar en APA | ✅ |
| F1 | Formato | Extensión máxima de 5 páginas | ✅ |
| F2 | Formato | Cuerpo en Calibri 12 con interlineado 1,5 (medido párrafo por párrafo en el .docx) | ✅ |
| F3 | Formato | El documento entregado dice lo mismo que el portal (todos los bloques de texto) | ✅ |
| F4 | Formato | Las 5 figuras del documento | ✅ |
| F5 | Formato | Los 4 integrantes figuran en el documento | ✅ |
| F6 | Formato | Tabla, pies de figura y cabecera con letra menor (aviso informativo, no es falla) | ⚠️ aviso |

</details>

## 🗺️ Recorrido por el portal

<table>
<tr>
<td width="50%"><img src="docs/readme/01-resumen.png" alt="Resumen"><br><sub><b>Resumen</b> · Presentación de Acompaña, cifras clave y las cuatro funciones cognitivas con su integrante responsable</sub></td>
<td width="50%"><img src="docs/readme/02-problema.png" alt="El problema"><br><sub><b>El problema</b> · La adherencia a los medicamentos en personas mayores que viven solas y la Tabla 1: función, bioinspiración, modelo y responsable</sub></td>
</tr>
<tr>
<td><img src="docs/readme/03-equipo.png" alt="Equipo"><br><sub><b>Equipo</b> · Los cuatro integrantes, cada uno con su función cognitiva y su modelo de la neurociencia o la psicología</sub></td>
<td><img src="docs/readme/04-percepcion.png" alt="Percepción"><br><sub><b>Percepción</b> · Marr (1982) y Ellis y Young (1988/1992): del modelo natural al algoritmo, con su diagrama de flujo</sub></td>
</tr>
<tr>
<td><img src="docs/readme/05-motora.png" alt="Motora"><br><sub><b>Motora</b> · Control motor jerárquico: meta, árbol de comportamiento, planificador RRT*, cinemática inversa y control de impedancia</sub></td>
<td><img src="docs/readme/06-memoria.png" alt="Memoria"><br><sub><b>Memoria</b> · Atkinson y Shiffrin (1968) y Baddeley y Hitch (1974): del búfer sensorial a la memoria de largo plazo</sub></td>
</tr>
<tr>
<td><img src="docs/readme/07-emocion.png" alt="Emoción"><br><sub><b>Emoción</b> · Marcador somático de Damasio (1994): valorar la situación y decidir el trato</sub></td>
<td><img src="docs/readme/08-marcador-somatico.png" alt="Figura del marcador somático"><br><sub><b>Figura del marcador somático</b> · Figura isométrica interactiva: el carro de cada opción se mueve con Q ← Q + α(r − Q) al registrar cómo respondió la persona</sub></td>
</tr>
<tr>
<td><img src="docs/readme/09-unificado.png" alt="Diagrama unificado"><br><sub><b>Diagrama unificado</b> · Figura isométrica «El robot por dentro»: las cinco etapas, el reflejo de paro y el aviso por malestar intenso</sub></td>
<td><img src="docs/readme/10-modelo.png" alt="Modelo de objetos"><br><sub><b>Modelo de objetos</b> · El esbozo del documento (objetos con atributos y relaciones) y los cinco objetos del portal con sus variables</sub></td>
</tr>
<tr>
<td><img src="docs/readme/11-simulador.png" alt="Simulador · escenario inicial"><br><sub><b>Simulador · escenario inicial</b> · Toma sin novedad y el canal cognitivo reproduciendo su recorrido, etapa por etapa</sub></td>
<td><img src="docs/readme/12-simulador-marcador.png" alt="Simulador · marcador somático"><br><sub><b>Simulador · marcador somático</b> · Tras varios refuerzos el marcador reordena las opciones: avisar a la familia pasa a ser la primera</sub></td>
</tr>
<tr>
<td><img src="docs/readme/13-simulador-refuerzo.png" alt="Simulador · refuerzo"><br><sub><b>Simulador · refuerzo</b> · La fórmula Q ← Q + α·(r − Q) con cada sustitución, la memoria del robot y su bitácora de sucesos</sub></td>
<td><img src="docs/readme/14-simulador-reflejo.png" alt="Simulador · reflejo de paro"><br><sub><b>Simulador · reflejo de paro</b> · Con un obstáculo en el camino el sensor va directo al motor y se saltan la memoria, la emoción y la selección</sub></td>
</tr>
<tr>
<td><img src="docs/readme/15-simulador-malestar.png" alt="Simulador · aviso por malestar intenso"><br><sub><b>Simulador · aviso por malestar intenso</b> · Con ánimo negativo de intensidad alta la emoción salta la cola y manda avisar a la familia</sub></td>
<td><img src="docs/readme/16-simulador-entrenamiento.png" alt="Simulador · entrenamiento terminado"><br><sub><b>Simulador · entrenamiento terminado</b> · Una persona simulada entrena al robot en un worker de Celery: orden final del marcador y curvas de aprendizaje</sub></td>
</tr>
<tr>
<td><img src="docs/readme/17-descargas.png" alt="Descargas"><br><sub><b>Descargas</b> · Documento en Word y PDF, paquete de entrega con su SHA-256 y catálogo de archivos</sub></td>
<td></td>
</tr>
</table>

<details>
<summary><b>🎬 Video completo del recorrido (MP4, 78 s)</b></summary>

[docs/readme/recorrido.mp4](docs/readme/recorrido.mp4): resumen, problema y equipo, percepción, emoción con la figura del
marcador, diagrama unificado, simulador con refuerzos, reflejo de paro, aviso por malestar y entrenamiento, y descargas.

</details>

## 🎮 Lo interactivo

| Qué | Dónde | Cómo funciona |
|---|---|---|
| **Figura isométrica «El robot por dentro»** | [/unificado](https://acompana.iagentek.com.mx/unificado) | Las cinco etapas del agente (percepción, memoria, emoción, selección y motora) con el reflejo de paro y el aviso por malestar; se maneja con botones, teclado o arrastrando |
| **Figura isométrica «El marcador somático»** | [/funcion/emocion](https://acompana.iagentek.com.mx/funcion/emocion) | Tres rieles con el valor aprendido de cada opción; al registrar si la persona aceptó, se negó o se alteró, el carro se mueve con `Q ← Q + α(r − Q)` |
| **Simulador del agente** | [/simulador](https://acompana.iagentek.com.mx/simulador) | Eliges o escribes el escenario (hora de la dosis, franja, medicamento, ánimo y su intensidad, envase, batería y obstáculo) o uno de los ocho de ejemplo, y ves el recorrido por las etapas con el valor de cada opción |
| **Refuerzo del marcador somático** | Simulador | Dices cómo respondió la persona y el servidor devuelve la fórmula con cada sustitución, el valor nuevo, la recompensa y el orden antes y después |
| **Memoria del robot** | Simulador | Valores por situación y opción, veces vividas y bitácora de sucesos; **vive en tu navegador** y viaja en cada petición. «Olvidar lo aprendido» la reinicia |
| **Reflejo de paro** | Simulador | Con obstáculo o contacto el sensor va **directo al motor** y se saltan la memoria, la emoción y la selección |
| **Aviso por malestar intenso** | Simulador | Con ánimo negativo de intensidad de 0,8 o más la emoción salta la cola y manda avisar a la familia |
| **Entrenamiento con una persona simulada** | Simulador | Un worker de Celery repite una situación (20 a 500 episodios) con un perfil receptivo, reacio o sensible, con semilla fija y exploración ε; devuelve las curvas del valor de cada opción y de la aceptación |
| **Cumplimiento** | [/cumplimiento](https://acompana.iagentek.com.mx/cumplimiento) | Las 14 comprobaciones contra el .docx y el .pdf, cada una con su evidencia y un enlace a la página |
| **Paquete de entrega** | [/descargas](https://acompana.iagentek.com.mx/descargas) | Un worker genera el ZIP con el documento, su LEEME y un manifiesto SHA-256; el catálogo muestra la huella de cada archivo |

El simulador es **determinista y local**: no usa azar, reloj ni servicios externos de pago, y el servidor no guarda estado del
paso ni del refuerzo. Con la misma semilla, el entrenamiento da la misma curva.

> [!IMPORTANT]
> El simulador y el entrenamiento son **ampliaciones del portal**: ilustran el algoritmo que el documento describe, pero **no
> sustituyen al documento**. Los perfiles de persona y las probabilidades son parámetros de ejemplo, no datos de pacientes.

Todas las animaciones (transiciones entre páginas, gráficas que se dibujan, aparición al desplazarse) **se desactivan si el
sistema pide reducir el movimiento**.

## 📱 En el celular

<p align="center">
<img src="docs/readme/movil-resumen.png" alt="Resumen en celular, con el menú plegado" width="30%">&nbsp;
<img src="docs/readme/movil-simulador.png" alt="Simulador en celular, con el canal cognitivo apilado en una columna" width="30%">&nbsp;
<img src="docs/readme/movil-emocion.png" alt="Emoción en celular, con la figura isométrica del marcador somático y sus controles" width="30%">
</p>

## 🧩 Figuras y diagramas

**Dos figuras isométricas interactivas** (en el portal se manejan paso a paso; el código vive en [`docs/figuras/`](docs/figuras/)):

<table>
<tr>
<td width="50%"><img src="docs/figuras/anatomia-robot/anatomia-robot.png" alt="El robot por dentro"><br><sub><b>El robot por dentro</b> · percepción → memoria → emoción → selección → motora, con el reflejo de paro y el aviso por malestar</sub></td>
<td width="50%"><img src="docs/figuras/anatomia-marcador/anatomia-marcador.png" alt="El marcador somático"><br><sub><b>El marcador somático</b> · un carro por opción, sesgo inicial según la polaridad y el refuerzo Q ← Q + α(r − Q)</sub></td>
</tr>
</table>

**Nueve diagramas** (SVG, PNG y HTML en [`docs/figuras/diagramas/`](docs/figuras/diagramas/)):

<table>
<tr>
<td width="50%"><img src="docs/figuras/diagramas/arquitectura-cognitiva.png" alt="Arquitectura cognitiva unificada de Acompaña"><br><sub><b>Arquitectura cognitiva unificada de Acompaña</b> · Las cuatro funciones escriben y leen en una memoria de trabajo común (la pizarra). La emoción ordena las opciones, la selección elige la que cumple la meta del momento y la función motora la ejecuta; su resultado vuelve como refuerzo y como suceso. Dos atajos saltan la cola: el reflejo de paro y el aviso por malestar intenso.</sub></td>
<td width="50%"><img src="docs/figuras/diagramas/marcador-somatico.png" alt="Ciclo del marcador somático y del refuerzo"><br><sub><b>Ciclo del marcador somático y del refuerzo</b> · Cada situación (medicamento, franja y estado de ánimo) tiene un valor Q por opción. Los valores ordenan insistir, esperar o avisar; la acción elegida produce un resultado y este actualiza el valor con α = 0.3. Un malestar intenso salta el orden y va directo a avisar.</sub></td>
</tr>
<tr>
<td><img src="docs/figuras/diagramas/secuencia-simulador.png" alt="Secuencia del paso, del refuerzo y del entrenamiento"><br><sub><b>Secuencia del paso, del refuerzo y del entrenamiento</b> · El paso y el refuerzo se resuelven en la API sin guardar nada: la memoria del robot viaja en la petición y vuelve actualizada. El entrenamiento sí es asíncrono: la API registra la tarea y la encola en Redis, el worker de Celery la ejecuta y el navegador consulta el resultado.</sub></td>
<td><img src="docs/figuras/diagramas/arquitectura-portal.png" alt="Arquitectura del portal Acompaña en Docker Swarm"><br><sub><b>Arquitectura del portal Acompaña en Docker Swarm</b> · El navegador entra por Traefik con TLS; Traefik envía la raíz a nginx (Angular) y /api a FastAPI. La API encola en Redis el entrenamiento y el ZIP; el worker de Celery los ejecuta. Ambos escriben en las tablas Acompana_* de PostgreSQL (Supabase maestría).</sub></td>
</tr>
<tr>
<td><img src="docs/figuras/diagramas/modelo-objetos.png" alt="Modelo de alto nivel: cinco objetos"><br><sub><b>Modelo de alto nivel: cinco objetos</b> · Una persona recibe tomas de un medicamento; cada toma ocurre en una situación, que el marcador somático valora con tres acciones posibles. El resultado de la acción produce el desenlace de la toma y, a su vez, refuerza el valor de la situación.</sub></td>
<td><img src="docs/figuras/diagramas/carriles-funcion.png" alt="Una toma de medicamento, carril por función"><br><sub><b>Una toma de medicamento, carril por función</b> · Cada carril es una función cognitiva con su modelo y su responsable en el equipo; las flechas que cruzan carriles son los relevos de una toma. El reparto de funciones es una propuesta que el equipo todavía revisa.</sub></td>
</tr>
<tr>
<td><img src="docs/figuras/diagramas/modelo-algoritmo.png" alt="Del modelo natural al algoritmo del robot"><br><sub><b>Del modelo natural al algoritmo del robot</b> · En cada función, las cinco etapas del modelo natural (arriba) se implementan como cinco pasos del robot (abajo), en el mismo orden; la función motora añade el reflejo, que resuelve el paro sin pasar por el planificador.</sub></td>
<td><img src="docs/figuras/diagramas/arbol-comportamiento.png" alt="Árbol de comportamiento de la toma de medicamento"><br><sub><b>Árbol de comportamiento de la toma de medicamento</b> · De arriba abajo, la primera rama que se cumple manda: el reflejo de paro, el aviso por malestar intenso, la entrega de la dosis, la recarga de batería y, si nada aplica, el reposo. Dentro de la entrega, el marcador ordena las opciones.</sub></td>
</tr>
<tr>
<td><img src="docs/figuras/diagramas/linea-tiempo-toma.png" alt="Una toma, del recordatorio al registro en la memoria episódica"><br><sub><b>Una toma, del recordatorio al registro en la memoria episódica</b> · Los nueve pasos de una toma en orden; el documento no fija duraciones, por eso el eje marca solo la secuencia. El resultado de la persona actualiza el marcador somático y, al cerrar la toma, el suceso queda registrado con marca de tiempo.</sub></td>
<td></td>
</tr>
</table>

**Las cinco figuras del documento** (el modelo natural arriba y el algoritmo del robot abajo; la quinta es el prototipo unificado):

<table>
<tr>
<td width="20%"><img src="docs/figuras/funcion_percepcion.png" alt="Figura 1. Percepción visual"><br><sub><b>1 · Percepción</b></sub></td>
<td width="20%"><img src="docs/figuras/funcion_motora.png" alt="Figura 2. Función motora"><br><sub><b>2 · Motora</b></sub></td>
<td width="20%"><img src="docs/figuras/funcion_memoria.png" alt="Figura 3. Memoria"><br><sub><b>3 · Memoria</b></sub></td>
<td width="20%"><img src="docs/figuras/funcion_emocion.png" alt="Figura 4. Emoción"><br><sub><b>4 · Emoción</b></sub></td>
<td width="20%"><img src="docs/figuras/prototipo_unificado.png" alt="Figura 5. Prototipo unificado"><br><sub><b>5 · Unificado</b></sub></td>
</tr>
</table>

## 🏗️ Arquitectura

<img src="docs/figuras/diagramas/arquitectura-portal.png" alt="Arquitectura del portal Acompaña en Docker Swarm: Traefik, web con nginx y Angular, API FastAPI, worker de Celery, Redis y PostgreSQL de Supabase" width="100%">

| Capa | Tecnología |
|---|---|
| **Frontend** | Angular 22 (standalone, signals, `httpResource`, View Transitions) · Tailwind CSS 4 · Forest Design System · nginx sin privilegios |
| **API** | Python 3.11 · FastAPI 0.141 · psycopg 3 con pool · simulador determinista (`backend/app/simulador.py`) y cumplimiento que lee el .docx y el .pdf (pypdf) |
| **Trabajos** | Celery 5.6 con Redis 7 (AOF activo y política `noeviction`): `acompana.entrenar_marcador` y `acompana.generar_entregable` (ZIP con manifiesto SHA-256) |
| **Datos** | Supabase (PostgreSQL 15): tablas `Acompana_*` con seguridad por filas forzada y el rol propio `acompana_app` |
| **Despliegue** | Docker Swarm, Traefik v3 con TLS, límites de memoria por servicio e imágenes etiquetadas con el commit |

**Seguridad:** `anon` y `authenticated` sin privilegios sobre las tablas; las escrituras exigen la cabecera
`X-Requested-With: portal-acompana`; CORS acotado; sin documentación interactiva de la API; política de contenido (CSP),
HSTS y protección contra incrustación; límites de peticiones por IP en Traefik; credenciales como secretos de Swarm y
`X-Robots-Tag` en el sitio. Los datos del servidor no viven en este repositorio.

<details>
<summary><b>API (<code>/api</code>)</b></summary>

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/health` | estado de la base de datos y de Redis |
| GET | `/contenido` | contenido completo del documento |
| GET | `/cumplimiento` | las 14 comprobaciones contra el contenido y el .docx/.pdf |
| GET | `/modelo` | objetos, relaciones, parámetros, perfiles y escenarios de ejemplo |
| POST | `/simulador/paso` | un ciclo del agente con su rastro (no se guarda) |
| POST | `/simulador/refuerzo` | memoria nueva, fórmula del refuerzo y opciones reordenadas (no se guarda) |
| POST | `/simulador/entrenamiento` | encola un entrenamiento (202) |
| GET | `/simulador/entrenamiento/{id}` | estado y resultado |
| GET/POST | `/entregables…` | catálogo, descarga, generación y descarga del ZIP |

El contrato completo está en [`specs/001-acompana/contracts/api.md`](specs/001-acompana/contracts/api.md).

</details>

## 🧪 Metodología

El portal se construyó con **desarrollo guiado por especificaciones** y planeación ágil, con las dos herramientas fijadas por
versión:

| Herramienta | Versión | Responde | Dónde queda |
|---|---|---|---|
| **Spec Kit** | **1.2.2** | *Cómo* se construye y con qué evidencia | [`.specify/memory/constitution.md`](.specify/memory/constitution.md) · [`specs/001-acompana/`](specs/001-acompana/) |
| **BMad Method** (módulo `bmm`) | **6.12.4** | *Qué* se construye y *por qué* | [`_bmad-output/`](_bmad-output/) |

- **La constitución** ([`.specify/memory/constitution.md`](.specify/memory/constitution.md)) fija nueve principios: fuente única,
  simulador determinista y transparente, sin llaves ni servicios de pago, seguridad por defecto, accesibilidad y movimiento
  reducido, español en todo, simplicidad, método y pruebas antes de confirmar, y despliegue reproducible y verificado en vivo.
- **Spec Kit:** [`specs/001-acompana/`](specs/001-acompana/) trae la especificación (6 historias de usuario, 29 requisitos
  funcionales y 11 criterios de éxito), el plan, la investigación, el modelo de datos, el contrato de la API, el *quickstart*,
  las listas de verificación y las **74 tareas, todas cerradas** con su evidencia.
- **BMad:** brief de producto, PRD, arquitectura, épicas y estado del sprint en [`_bmad-output/`](_bmad-output/).

| Épica | Alcance | Estado |
|---|---|---|
| 1 | Plataforma y datos | ✅ |
| 2 | La propuesta: problema, equipo, funciones, unificado y referencias | ✅ |
| 3 | Resumen y cumplimiento | ✅ |
| 4 | Modelo de alto nivel | ✅ |
| 5 | Simulador del agente | ✅ |
| 6 | Entrenamiento con persona simulada | ✅ |
| 7 | Descargas | ✅ |
| 8 | Despliegue y calidad | ✅ |

**[`docs/METODO.md`](docs/METODO.md)** explica el ciclo de trabajo (épica de BMad → especificación de Spec Kit; un commit por
arreglo y por módulo), cómo **restaurar las dos herramientas** en un clon limpio con un comando armado a partir de los archivos
versionados, la política de la auditoría de dependencias y los ganchos de git.

## 🎨 Diseño

El documento de diseño es **[`docs/DISENO.md`](docs/DISENO.md)** y es la referencia única de dos cosas: el agente (reglas del
simulador, parámetros, API, modelo de datos y páginas) y el sistema visual **Forest Design System** de iAgentek, solo en modo
claro: roles de color con su contraste calculado, tipografía (Sora, DM Sans y JetBrains Mono), espaciado, radios y sombras,
capas, movimiento, estados y la tabla de **WCAG 2.2 AA** con su evidencia y sus excepciones.

- **El maestro CSS:** [`frontend/src/styles.css`](frontend/src/styles.css) concentra todas las fichas (color, tamaño, radio,
  sombra y capa); el kit de [`frontend/src/forest/`](frontend/src/forest/) aporta componentes, página y utilidades y consume
  esas fichas. La paleta de fábrica de Tailwind está apagada: `bg-emerald-400` ya no compila.
- **El guardián:** [`frontend/herramientas/revisa-estilo-global.mjs`](frontend/herramientas/revisa-estilo-global.mjs) rechaza
  cualquier color, tamaño, radio, sombra o capa escrito a mano fuera del maestro y del kit, con topes en
  [`frontend/.estilo-global.json`](frontend/.estilo-global.json) **todos en cero**. Una prueba (`backend/tests/test_diseno.py`)
  cruza `docs/DISENO.md` con el maestro (valores y razones de contraste) para que el documento y el código no se separen.
- **Accesibilidad:** foco visible de 3 px, «Saltar al contenido», teclado en las 14 rutas, objetivos táctiles de al menos
  24 × 24 px, sin desplazamiento horizontal desde 360 px y movimiento reducido respetado.

## 🔍 Validación

Un solo comando, **`bash scripts/verificar.sh`**, corre los mismos pasos que el CI y termina con una tabla de OK o FALLA:

| Paso | Qué comprueba | Resultado |
|---|---|---|
| **backend · pytest** | Simulador, entrenamiento, API, cumplimiento, paquetes ZIP, despliegue, diseño y frontend del simulador, sin base de datos | **228 pruebas en verde** |
| **frontend · `ng build`** | Compilación de producción de Angular, sin errores ni avisos de presupuesto | OK |
| **frontend · guardián de estilo** | Nada de estilos escritos a mano fuera del maestro y del kit Forest | OK · topes en 0 |
| **frontend · pruebas de node** | Reintentos de las lecturas transitorias | **3** en verde |
| **scripts · `bash -n`** | Sintaxis de todos los `.sh` y de los ganchos | OK |
| **repositorio · menciones prohibidas** | `grep` sobre `git ls-files` de lo que no debe nombrarse en lo versionado | OK |
| **e2e · recorrido con navegador** (`--e2e`) | 14 rutas con su título y sin errores de consola, 404, ancho de 360 a 1440 px, teclado, movimiento reducido, simulador, refuerzo, entrenamiento y errores de red | **12 de 12** |

- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): los pasos anteriores más el recorrido con navegador, el
  escaneo de secretos sobre **todo el historial** (Betterleaks fijado por versión y checksum, salida redactada) y la
  auditoría de dependencias (`pip-audit` y `npm audit`). Las acciones van fijadas por SHA. Un gancho de pre-commit repite el
  guardián y las menciones antes de cada commit.
- **En vivo** ([acompana.iagentek.com.mx](https://acompana.iagentek.com.mx)): `/api/health` en 200 con base de datos y Redis;
  cumplimiento **14/14**; catálogo de **19 archivos** con SHA-256; paquete ZIP por tarea. Después de cada despliegue se
  comprueban `/api/health`, la página 404 y la cabecera `X-Robots-Tag`.

> [!NOTE]
> Quedan **dos verificaciones abiertas** que exigen a una persona: la consulta REST directa a Supabase con la llave `anon`
> (criterio SC-007) y la revisión con un lector de pantalla. Constan como pendientes en
> [`specs/001-acompana/checklists/accesibilidad-2026-12-06.md`](specs/001-acompana/checklists/accesibilidad-2026-12-06.md).

## 📦 Entregables

| Archivo | Para qué |
|---|---|
| `Actividad2_Grupal_Equipo2073F.docx` | El documento de la actividad (5 páginas como máximo, Calibri 12, interlineado 1,5) |
| `Actividad2_Grupal_Equipo2073F.pdf` | El mismo documento en PDF exportado por Word |
| `Actividad2_Grupal_Equipo2073F_Entrega.zip` | Documento y PDF con un LEEME que ubica cada paso del enunciado en el documento y en el portal |
| `entregables/figuras/` (16 archivos) | Las cinco figuras del documento, los nueve diagramas y las dos figuras isométricas, en PNG |

Se descargan desde [/descargas](https://acompana.iagentek.com.mx/descargas), con la huella SHA-256 de cada archivo. **Solo se
publica la versión de entrega**: la versión de revisión del equipo no se publica. La entrega cierra el **11 de enero de 2027,
a las 23:59**, y la sube un integrante por todo el equipo.

## 📁 Estructura del repositorio

```
├── backend/            API FastAPI, simulador determinista, entrenamiento, cumplimiento, Celery y pruebas
├── frontend/           Portal Angular 22 + Tailwind 4: páginas, componentes, kit Forest y guardián de estilo
├── db/                 Migraciones: 001 esquema, 002 seguridad (RLS), 003 contenido (generada) y catálogo de entregables
├── scripts/            verificar.sh · generar_semilla.py · preparar_entregables.py · servidor_local.py · e2e.mjs
├── fuente/             contenido.py (copia sincronizada de la fuente del documento) y contenido.json generado
├── entregables/        Documento .docx/.pdf, paquete de entrega y figuras (se hornean en la imagen del backend)
├── docs/               DISENO.md · METODO.md · figuras isométricas y diagramas · material de este README (docs/readme)
├── specs/              Especificación, plan, tareas, contratos y listas de verificación (Spec Kit)
├── _bmad-output/       Planeación: brief, PRD, arquitectura, épicas y estado del sprint (BMad)
├── .specify/           Constitución del proyecto y configuración de Spec Kit
├── .github/            CI de GitHub Actions
├── deploy/             Stack de Docker Swarm y script de despliegue
├── AGENTS.md           Instrucciones para quien trabaje en el código
└── PRODUCT.md          Resumen del producto en una página
```

## 🛠️ Reproducir

```bash
# Entorno de Python (una vez) y pruebas del backend
python3 -m venv backend/.venv && backend/.venv/bin/pip install -r backend/requirements.txt -r backend/requirements-dev.txt
cd backend && .venv/bin/python -m pytest -q && cd ..

# Todo junto, igual que el CI (con --e2e añade el recorrido con navegador sin ventana)
(cd frontend && npm ci)
bash scripts/verificar.sh

# Portal en local sin base de datos (consultas en memoria y Celery inmediato)
backend/.venv/bin/python scripts/servidor_local.py          # API en http://127.0.0.1:8000
cd frontend && npx ng serve --proxy-config proxy.local.json  # http://localhost:4200

# Contenido y entregables desde la carpeta de la actividad (../fuente y ../entregable)
python3 scripts/generar_semilla.py && python3 scripts/preparar_entregables.py

# Ganchos de git (una vez por clon)
git config core.hooksPath .githooks

# Despliegue: requiere deploy/.env.deploy (plantilla en deploy/.env.deploy.ejemplo), fuera del repositorio
bash deploy/deploy.sh
```

<div align="center">
<sub>Equipo 2073 F · UNIR México · Inteligencia Artificial y Computación Cognitiva · 2026</sub>
</div>
