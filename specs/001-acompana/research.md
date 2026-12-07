# Research — Fase 0

Cada decisión resuelve una incógnita del documento o del contexto técnico. Formato: Decisión · Justificación ·
Alternativas.

## R1. Una fila jsonb y una sola fuente

- **Decisión**: todo el contenido académico va en **una sola fila** de `Acompana_contenido`
  (`id = 'actividad2grupal'`, columna `datos jsonb`), generada por `scripts/generar_semilla.py` a partir de
  `fuente/contenido.py` (copia sincronizada de `../fuente/contenido.py`, el mismo archivo que construye el .docx y el .pdf).
  La fila guarda encabezado, titular, integrantes, aviso del reparto, problema, tabla de funciones, las cuatro funciones
  (con `modelo`, `algoritmo`, `tecnologias`, los cinco pasos `natural` y `artificial`, `reflejo` en la motora y la ruta de
  su figura), unificado, conclusión, referencias y el desglose del enunciado (siete pasos, lo que suma puntos y formato).
  `fuente/contenido.json` lleva lo mismo para las pruebas y el servidor local.
- **Justificación**: el contenido es un documento, no datos relacionales: una fila evita un esquema de diez tablas para
  unos treinta campos y hace imposible que el portal y el documento difieran (ambos salen del mismo archivo). El desglose
  del enunciado se guarda junto al contenido para que el frontend no lo repita (principio I).
- **Alternativas**: tablas normalizadas por función y por referencia (complejidad sin beneficio); JSON estático en el
  frontend (no permitiría que `cumplimiento.py` compare contenido y documento en el servidor).

## R2. Simulador determinista, sin azar ni servicios externos

- **Decisión**: `backend/app/simulador.py` es una función pura de `(escenario, memoria)`: sin `random`, sin reloj, sin
  llamadas externas. Devuelve siempre el rastro completo (ruta, omitidas, pasos, pizarra, opciones, metas y acción) para que
  el visitante vea por qué el agente hizo lo que hizo. Todos los parámetros se publican en `GET /api/modelo`.
- **Justificación**: el documento describe el modelo a nivel conceptual y «no hace falta código»; el simulador solo lo hace
  tangible. Un motor determinista es explicable, se prueba con aserciones exactas (`test_determinista`) y no necesita
  llaves, cuotas ni red (principio III). Si el simulador usara una red entrenada o un modelo de lenguaje, el visitante
  vería una caja negra en lugar de las etapas de los modelos de Marr, Atkinson y Shiffrin y Damasio.
- **Alternativas**: red neuronal pequeña para estimar la emoción (necesita datos de rostros y voces que el caso no tiene);
  modelo de lenguaje para narrar el recorrido (servicio de pago, no reproducible); azar en la elección (impide pruebas
  exactas).

## R3. Marcador somático como valores por situación con refuerzo

- **Decisión**: cada situación `medicamento|franja|estado de ánimo` guarda un valor `Q` por opción (insistir, esperar,
  avisar). Si la situación es nueva, parte del **sesgo innato** de la polaridad detectada:

  | Polaridad | insistir | esperar | avisar |
  |---|---|---|---|
  | positiva | 0,40 | 0,10 | 0,00 |
  | neutra | 0,30 | 0,20 | 0,05 |
  | negativa | 0,15 | 0,30 | 0,10 |

  En la polaridad negativa se suma, por la intensidad: insistir −0,25, esperar 0, avisar +0,30 (con 0,55: 0,0125, 0,30 y
  0,265). El estado de ánimo de la clave es «neutra» o `polaridad_nivel` con nivel baja (< 0,34), media (< 0,67) o alta.
  Tras cada toma, `Q ← Q + α(r − Q)` con α = 0,3 y `r` = recompensa del resultado (aceptó +1,0; se negó −0,4; se alteró
  −1,0) menos el costo de la opción (insistir 0; esperar 0,05; avisar 0,15). Un envase no reconocido descarta «insistir»
  (veto de seguridad) y la deja al final de la lista.
- **Justificación**: Damasio describe el marcador como un estado asociado a una situación vivida que sesga las opciones
  antes de razonar; una tabla de valores por situación es la implementación mínima y legible de eso, y la actualización
  por refuerzo es la que cita la propia función Emoción del documento (Sutton y Barto, 2018). El costo de molestar, tardar o
  involucrar a la familia evita que «avisar» gane siempre solo por ser seguro. El sesgo innato reproduce que, antes de
  aprender, la polaridad ya inclina la decisión. Con α = 0,3 un solo refuerzo mueve el valor lo bastante para que el orden
  cambie a la vista (insistir → se alteró: 0,30 → −0,09).
- **Alternativas**: valores por persona en lugar de por situación (el documento habla de «quién, qué toma, a qué hora y en
  qué estado»; con una sola persona simulada daría lo mismo pero perdería la generalización por medicamento y franja); Q
  profunda (necesita miles de episodios y no es transparente); recompensa sin costo (haría trivial la política).

## R4. Dos atajos y la batería como motivo homeostático

- **Decisión**: (1) **reflejo de paro**: cualquier contacto u obstáculo va de percepción a motora y devuelve «Paro
  inmediato» sin tocar memoria, emoción ni selección; gana incluso con malestar intenso, y la nota dice que tras el paro se
  avisará a la familia. (2) **Malestar intenso**: polaridad negativa con intensidad ≥ 0,8 salta la cola de opciones y avisa a
  la familia; recorre percepción, memoria, emoción y motora, y omite solo la selección. (3) **Batería**: con ≤ 20 % la meta
  de recargar entra con prioridad `1 − batería/100` (tope 0,99); la dosis pendiente tiene prioridad 1,0, así que la recarga
  queda en cola mientras haya una.
- **Justificación**: son literalmente los dos atajos y el motivo homeostático (Hull, en el material de la asignatura) del
  párrafo de integración del documento; el reflejo gana porque en el control motor jerárquico el reflejo medular no consulta
  los niveles superiores. El umbral 0,8 separa un malestar que justifica interrumpir de uno moderado que el marcador ya
  maneja esperando.
- **Alternativas**: dejar que el marcador decida también el aviso por malestar (no sería un atajo); recarga que interrumpe la
  dosis (contradice el documento).

## R5. La memoria viaja con la petición

- **Decisión**: el servidor no guarda el estado del robot. `POST /api/simulador/paso` y `/refuerzo` reciben
  `{escenario, memoria}` y devuelven la memoria actualizada; el navegador la guarda. La memoria tiene valores por situación,
  veces vividas y una bitácora episódica de 50 sucesos como máximo; se validan hasta 200 situaciones.
- **Justificación**: cada visitante tiene su propio robot sin cuentas, sin cookies del servidor y sin guardar IP ni datos
  de visitantes (principios IV y VII), y el simulador se puede escalar sin sesiones. Es coherente con la memoria de trabajo
  del documento: lo que importa en el ciclo está en la pizarra de la petición.
- **Alternativas**: una tabla de memorias por visitante (exige identificarlo, guardar datos y moderar); sesión en Redis
  (estado en el servidor y caducidad); estado solo en el frontend con el motor en TypeScript (dos motores que pueden diferir).
- **Consecuencia**: ver R10, el tamaño de la memoria frente al límite de cuerpo de Traefik.

## R6. Entrenamiento con una persona simulada

- **Decisión**: `backend/app/entrenamiento.py` repite una misma situación `episodios` veces. En cada episodio el robot elige
  la mejor opción no descartada o, con probabilidad ε, una al azar entre las no descartadas (ε-codicioso); la persona
  simulada responde según su perfil con `random.Random(semilla)`; el resultado vuelve como refuerzo. Los perfiles
  (probabilidades de aceptó / se negó / se alteró) son ilustrativos:

  | Perfil | insistir | esperar | avisar | Opción óptima (recompensa esperada) |
  |---|---|---|---|---|
  | receptiva | 0,85 · 0,12 · 0,03 | 0,70 · 0,25 · 0,05 | 0,90 · 0,08 · 0,02 | insistir (0,772) |
  | reacia | 0,25 · 0,55 · 0,20 | 0,55 · 0,40 · 0,05 | 0,80 · 0,15 · 0,05 | avisar (0,54) |
  | sensible | 0,15 · 0,35 · 0,50 | 0,70 · 0,25 · 0,05 | 0,60 · 0,30 · 0,10 | esperar (0,50) |

  El resultado reporta una curva con un punto cada 10 episodios, los valores y el orden finales, la opción óptima, las
  recompensas esperadas, cuántas veces eligió cada opción, `preferida` (la opción que más eligió en el último tercio de
  los episodios, cuando ya aprendió) y `aprendio` (si la preferida es la óptima del perfil).
  Parámetros: episodios 20–500 (200), ε 0–0,5 (0,1), semilla 0–2³¹−1 (7), perfil (reacia).
- **Justificación**: muestra el refuerzo del marcador somático sin inventar datos de personas: tres perfiles cuya mejor
  opción es distinta (cada uno exige que el marcador aprenda algo diferente) y una recompensa esperada calculable a mano
  para comparar. La semilla fija hace la curva reproducible y comprobable. La convergencia **no se asume**: el resultado
  informa si aprendió y los valores finales, porque con ε fijo, α = 0,3 y pocos episodios una racha de azar puede dejar a una
  opción subóptima al frente del orden de valores; por eso `aprendio` mide lo que el robot **hace** al final (la opción que
  más elige en el último tercio) y no solo el orden de los valores.
- **Alternativas**: una sola persona (no muestra generalidad); datos reales de adherencia (no existen en el caso y serían
  datos personales); recocido de ε (más parámetros que explicar).

## R7. Trabajos asíncronos: Celery + Redis

- **Decisión**: Celery 5.6 con Redis 7 como broker (db 0) y backend de resultados (db 1); dos tareas
  (`acompana.entrenar_marcador`, `acompana.generar_entregable`). La API inserta la fila (`estado = pendiente`), encola con el
  mismo id y responde 202; el worker actualiza la fila. `task_acks_late`, `worker_prefetch_multiplier = 1`,
  `task_time_limit = 60`, concurrencia 2, `result_expires = 3600`. Redis con AOF cada segundo en un volumen y política `noeviction` (llena, rechaza escrituras en vez de perder tareas); `acks_late` con `reject_on_worker_lost`, límite blando de 45 s y duro de 60 s, y `visibility_timeout` de 120 s, mayor que el límite duro. En local,
  `scripts/servidor_local.py` levanta la misma API con consultas en memoria y Celery en modo inmediato
  (`task_always_eager`), sin Postgres ni Redis.
- **Justificación**: el ZIP no debe bloquear Uvicorn, y el entrenamiento sigue el mismo patrón para que crezca (más
  episodios, más perfiles) sin cambiar el contrato; la fila en Postgres es la fuente del estado (sobrevive a reinicios de
  Redis) y permite recuperar el resultado por id. El simulador interactivo, en cambio, es inmediato: calcular un ciclo no
  justifica una cola. Un entrenamiento de 200 episodios tarda milisegundos; la cola se mantiene por coherencia con el
  molde de las actividades anteriores y para no atar la API a una tarea que puede crecer.
- **Lección heredada del despliegue**: en la red compartida `iagenteknet` el nombre corto `redis` resuelve al servicio de
  otro stack; la API y el worker usan `redis://acompana_redis:6379`.
- **Alternativas**: `BackgroundTasks` de FastAPI (muere con el proceso, sin límite de concurrencia); calcular el
  entrenamiento en la petición (más simple, pero sin registro por id ni tope de tiempo); RQ o Dramatiq (otra herramienta que
  operar).

## R8. Cumplimiento comprobado contra el documento

- **Decisión**: `backend/app/cumplimiento.py` evalúa 17 comprobaciones agrupadas: **Los 7 pasos** (P1 problema, P2 funciones
  computacionales, P3 una función distinta por integrante, P4 un modelo por función, P5 esquema por modelo con al menos 5
  figuras, P6 algoritmo por función, P7 diagrama unificado), **Suma puntos** (S1 tecnologías de IA concretas, S2 modelo de
  alto nivel con los cinco objetos, S3 emoción elegida con el marcador somático, S4 al menos 8 referencias APA presentes en el
  documento) y **Formato** (F1 máximo 5 páginas, F2 cuerpo en Calibri 12 con interlineado 1,5 medido en los párrafos, F3 todos los
  bloques de texto del portal tal cual en el .docx, F4 cinco figuras, F5 cuatro integrantes y F6 aviso informativo de la
  tabla y los pies a 10 pt). Desde la corrección del 6-dic-2026 cada comprobación busca el bloque completo (no un
  fragmento de 70 caracteres) en un párrafo del .docx, leído de `word/document.xml`; las páginas y las fuentes embebidas se leen del PDF con `pypdf`; fuente, tamaño e interlineado se
  resuelven por tramo de texto (formato directo, estilo del párrafo, Normal, valores del documento y fuente del tema, de
  `word/styles.xml` y `word/theme/`); las imágenes, de `word/media/`.
- **Justificación**: el enunciado fija 7 pasos, 4 criterios que suman y un formato; convertirlo en una lista comprobable
  detecta que el documento se desvió del portal antes de la entrega. El número de páginas solo es fiable en el PDF que
  exporta Word, no en el .docx. `pypdf` es puro Python, sin binarios del sistema; leer el .docx como ZIP con `xml.etree`
  (biblioteca estándar) evita `python-docx` en la imagen del servidor. La tabla, los pies y la cabecera van a 10 pt: el
  enunciado fija el formato del texto, así que se miden y se reportan como aviso informativo (F6), no como falla.
- **Alternativas**: `python-docx` (dependencia para tres lecturas); LibreOffice para contar páginas (imagen enorme y conteo
  distinto al de Word); marcar el cumplimiento a mano (viola el principio I).

## R9. Seguridad en el borde y Supabase maestría

- **Decisión**: Postgres 15 del stack existente `supabase-maestria` (prefijo `Acompana_`, rol `acompana_app`, RLS forzado,
  DSN como secreto `acompana_db_dsn_v1`). Middlewares propios por labels en `deploy/stack.yml`: `acompana-hsts` (1 año, sin
  subdominios), `acompana-cabeceras-api` (`nosniff`, `frameDeny`, `no-referrer`), `acompana-limite` (20/s, ráfaga 60),
  `acompana-limite-escritura` (60/min, ráfaga 10, router `POST` con prioridad 110) y `acompana-cuerpo` (65 536 bytes, ver R10). Routers:
  `Host` → `web` (prioridad 10), `Host && PathPrefix(/api)` → `api` (prioridad 100). nginx añade CSP y demás cabeceras al
  SPA; la API solo valida rangos, vocabularios y la cabecera `X-Requested-With: portal-acompana`.
- **Justificación**: una base ya respaldada evita operar otro Postgres para una fila; el rol y RLS impiden que la API REST de
  Supabase (`anon`) exponga los datos; la seguridad en el borde es igual para todos los servicios.
- **Alternativas**: Postgres propio en el stack (más memoria y mantenimiento); límites en la app con `slowapi` (estado por
  réplica, lógica duplicada).

## R10. Tamaño de la memoria frente al límite de cuerpo de Traefik

- **Hallazgo (medido)**: el middleware `acompana-cuerpo` limitaba el cuerpo a 8192 bytes (el valor heredado), pero cada petición del simulador
  lleva la memoria completa. En una prueba con refuerzos de escenarios aleatorios, el cuerpo JSON compacto mide 4 707 bytes
  con 20 refuerzos, 6 773 con 30, 8 770 con 40 y 10 368 con 50 (el tope de la bitácora; hay hasta 39 situaciones
  distintas a los 120). Con uso intenso el cuerpo supera 8192 bytes alrededor del refuerzo 37 y Traefik respondería 413,
  porque el límite se copió de un portal cuya escritura no llevaba estado.
- **Opciones** (decide el titular, con quien despliegue): (a) subir el límite del router `api-escritura` a 32 768 bytes (una
  línea en `stack.yml`, mismo riesgo de abuso porque la tasa por IP sigue acotada); (b) reducir `EPISODIOS_MAX` y las
  situaciones aceptadas para que la memoria quepa en 8192 (pierde historia); (c) mandar al servidor solo los valores y las
  visitas, y dejar la bitácora en el navegador (cambia el contrato). **Recomendación**: (a), con una prueba de contrato que
  mida el cuerpo de una memoria llena (principio VIII).
- **Decisión (aplicada)**: opción (a). `acompana-cuerpo` pasó a 65 536 bytes en `deploy/stack.yml`; la memoria más grande que acepta la
  API (200 situaciones y 50 sucesos) mide menos que eso, y la prueba `test_una_memoria_llena_cabe_en_el_limite_de_cuerpo_de_traefik`
  lee el límite del propio `stack.yml` para que no vuelvan a separarse. La página, además, explica el 413 en español.
- **Estado**: resuelto (tarea T061).

## R11. Hallazgos abiertos del código al redactar estos documentos

- **S2 sin documento (resuelto)**: sin .docx en la carpeta de entregables, `cumplimiento.requisitos()` lanzaba `TypeError` en S2
  (indexaba `doc["texto"]` con `doc = None`). S2 ahora usa solo `en_doc(...)` y la prueba
  `test_sin_el_docx_no_falla_y_marca_los_requisitos_como_no_cumplidos` borra el documento (tarea T062).
- **Convergencia del entrenamiento (resuelto en el código)**: una versión anterior de `entrenar()` declaraba `aprendio`
  según el orden de los valores finales y las pruebas con las semillas 1, 7 y 42 a 300 episodios fallaban para el perfil
  receptivo (semilla 42) y el reacio (semilla 1). El código actual agrega `preferida` (la opción más elegida en el último
  tercio) y `aprendio = preferida == óptima`, y la suite pasa. Queda como lección: la comprobación de convergencia debe medir
  la conducta, no el orden de una tabla que un golpe de azar puede alterar.
- **Rótulo de ampliación (resuelto)**: las etiquetas de `/simulador`, `/modelo` y `/cumplimiento` dicen «Ampliación del portal»
  (FR-007, principio de las dos capas) y el entrenamiento aclara que el perfil es un parámetro ilustrativo. La página explica
  también el 413 en español (tarea T064).
- **Decimales (resuelto)**: los textos del rastro que arma el backend usan ahora coma decimal y el signo menos «−», como el
  documento (`simulador.fmt`), y la situación trae su `etiqueta` legible («Medicamento A · mañana · negativa media»). El frontend
  conserva `limpiar()` solo como red de seguridad.
- **Cabecera anti-CSRF del frontend (verificado)**: el interceptor de `app.config.ts` envía `portal-acompana`, el valor que exige
  `main.py`; cualquier otro valor deja los `POST` en 403.
