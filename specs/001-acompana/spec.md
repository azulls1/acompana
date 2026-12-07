# Feature Specification: Portal Acompaña · Robot bioinspirado

**Feature Branch**: `001-acompana`

**Created**: 2026-12-06

**Status**: Desplegado el 6-dic-2026 en `https://acompana.iagentek.com.mx` (228 pruebas en verde; 194 al desplegar). Pendiente: la consulta REST con la llave `anon` (SC-007) y una prueba con lector de pantalla

**Input**: User description: "Portal web (dominio previsto acompana.iagentek.com.mx) que presente, de forma navegable y
verificable, la Actividad 2 grupal de IACC: el diseño de un prototipo de IA bioinspirado, un robot doméstico que ayuda a
una persona mayor que vive sola a tomar sus medicamentos. Debe mostrar el problema, el equipo, las cuatro funciones
cognitivas (percepción, motora, memoria y emoción) con su modelo, su algoritmo y su figura, el diagrama unificado con la
memoria de trabajo como pizarra común, el modelo de alto nivel (Persona, Medicamento, Toma, Situación, Acción), la
conclusión y las referencias; comprobar el enunciado (siete pasos, lo que suma puntos y el formato) contra el documento
entregado; ofrecer un simulador determinista del agente con refuerzo del marcador somático y un entrenamiento con una
persona simulada; y permitir descargar solo la versión de entrega del documento."

> **Dos capas.** Esta especificación describe el **portal** (capa B). La propuesta académica (capa A: problema,
> funciones, modelos, algoritmos, unificado, conclusión y referencias) es el **contenido** que el portal presenta, y su
> fuente única es `fuente/contenido.py`. El simulador, el entrenamiento y la verificación de cumplimiento son
> **ampliación del portal** y nunca sustituyen al documento. Ver `.specify/memory/constitution.md`.

## User Scenarios & Testing *(mandatory)*

Actores: **la profesora evaluadora** (Adriana Cervantes Castillo; califica los siete pasos del enunciado, lo que suma
puntos y el formato de cinco páginas, Calibri 12, interlineado 1,5), **el integrante del equipo** (Mauricio Alberto
Álvarez Aspeitia, César Iván Martínez Pérez, Diego Alfonso Nájera Ortiz o Adonai Samael Hernández Mata; revisa que su
sección coincida con el documento antes de la entrega) y **el visitante** (consulta el portal sin cuenta).

### User Story 1 - Recorrer la propuesta: problema, equipo, funciones, unificado y referencias (Priority: P1)

La profesora abre *Resumen* y recorre *El problema*, *El equipo*, las cuatro páginas de función, *Diagrama unificado*,
*Conclusión* y *Referencias*. En cada función ve el modelo natural, el algoritmo del robot, las tecnologías de IA y la
figura del documento, con el texto exacto de la entrega.

**Why this priority**: es lo que se califica (los siete pasos); sin esto el portal no tiene razón de ser.

**Independent Test**: comparar el texto de cada página con el .pdf entregado (deben coincidir carácter por carácter) y
confirmar que cada figura del portal es la misma imagen de `entregables/figuras/`.

**Acceptance Scenarios**:

1. **Given** la base cargada desde `fuente/contenido.py` (vía `scripts/generar_semilla.py`), **When** se abre *El
   problema*, **Then** se ven los dos párrafos del planteamiento y la tabla 1 con las cuatro funciones computacionales,
   su bioinspiración, su modelo y su responsable.
2. **Given** *El equipo*, **When** se abre, **Then** se ven los cuatro integrantes con la función cognitiva que toma cada
   uno (perceptiva, motora, mnésica y emocional, de naturaleza distinta), el titular del portal resaltado y el aviso de
   que el reparto es una propuesta que el equipo todavía revisa.
3. **Given** `/funcion/percepcion`, `/funcion/motora`, `/funcion/memoria` o `/funcion/emocion`, **When** se abre, **Then**
   se ven el título, el modelo natural, el algoritmo del robot, las tecnologías de IA, los cinco pasos del modelo natural
   alineados con los cinco del algoritmo y la figura correspondiente (1 a 4); en la función motora aparece además el
   reflejo («sensor de fuerza o proximidad → paro inmediato»).
4. **Given** *Diagrama unificado*, **When** se abre, **Then** se ven la figura 5, los dos párrafos de integración (pizarra
   común, selección de la acción, los dos atajos y la batería como motivo homeostático) y el enlace al modelo de alto
   nivel.
5. **Given** *Conclusión* y *Referencias*, **When** se abren, **Then** la conclusión coincide con la del documento y las
   once referencias aparecen en formato APA (con cursivas y enlaces a los DOI), en el mismo orden que en el .docx.
6. **Given** `/funcion/otra`, **When** se abre, **Then** el portal muestra «Página no encontrada» con enlace al resumen.

---

### User Story 2 - Verificar el cumplimiento del enunciado (Priority: P1)

La profesora o un integrante abre *Resumen* y *Cumplimiento* y ve, comprobado en el servidor, que cada uno de los siete
pasos, cada criterio que suma puntos y el formato se cumplen contra el .docx y el .pdf entregados.

**Why this priority**: convierte el enunciado en una lista comprobable y detecta errores antes de que un integrante suba
la versión final.

**Independent Test**: alterar en local el algoritmo de la función emoción en `fuente/contenido.json` y comprobar que el
requisito P6 pasa a rojo (`backend/tests/test_cumplimiento.py::test_detecta_un_texto_que_no_esta_en_el_documento`).

**Acceptance Scenarios**:

1. **Given** los datos cargados y el documento en `entregables/documento/`, **When** se abre *Cumplimiento*, **Then** se
   listan 17 comprobaciones agrupadas (Los 7 pasos: P1–P7; Suma puntos: S1–S4; Formato: F1–F6), cada una con su
   evidencia medida y un enlace a la página donde está.
2. **Given** el .docx y el .pdf entregados, **When** se evalúa el formato, **Then** F1 lee 5 páginas del PDF (máximo 5),
   F2 mide en cada párrafo del cuerpo Calibri 12 con interlineado 1,5, F3 confirma que todos los bloques de texto del
   portal aparecen tal cual en el .docx, F4 cuenta las cinco figuras, F5 los cuatro integrantes y F6 reporta como aviso
   informativo (no como falla) la tabla, los pies y la cabecera a 10 pt.
3. **Given** *Resumen*, **When** se abre, **Then** se ven el título de la propuesta, el equipo, el contador de
   cumplimiento calculado por la API (por ejemplo «17/17») y un mapa de los siete pasos hacia las páginas donde cada uno
   se resuelve.
4. **Given** el menú lateral, **When** carga, **Then** la insignia de *Cumplimiento* muestra cumplidos/total calculados
   por la API, no escritos a mano.

---

### User Story 3 - Explorar el modelo de alto nivel (Priority: P2)

El visitante abre *Modelo de alto nivel* y ve los cinco objetos (Persona, Medicamento, Toma, Situación y Acción), las
variables de cada uno, sus relaciones con cardinalidad y los parámetros del simulador.

**Why this priority**: «esbozar el modelo de alto nivel: objetos, variables y relaciones» suma puntos y es el puente
entre el documento y el simulador; no es contenido nuevo del documento, solo lo hace explorable.

**Independent Test**: comparar los cinco nombres de objeto con la última frase del documento («Persona, Medicamento,
Toma, Situación y Acción») y cada variable con un campo real de `backend/app/simulador.py`.

**Acceptance Scenarios**:

1. **Given** `GET /api/modelo`, **When** se abre *Modelo*, **Then** se ven los cinco objetos con descripción y variables,
   las seis relaciones (Persona–Toma, Medicamento–Toma, Toma–Situación, Situación–Acción, Acción–Toma y el refuerzo
   Toma–Situación) y el rótulo «Ampliación del portal · las variables son las del simulador».
2. **Given** la tabla de parámetros, **When** se lee, **Then** aparecen α = 0,3; umbral de malestar 0,8; batería baja
   20 %; memoria de trabajo de 7 elementos; recompensas (aceptó +1,0; se negó −0,4; se alteró −1,0); costos (insistir
   0; esperar 0,05; avisar 0,15) y los sesgos innatos por polaridad, tomados del servidor.
3. **Given** los perfiles de persona simulada, **When** se leen, **Then** cada uno muestra su descripción y su opción
   óptima (receptiva: insistir; reacia: avisar; sensible: esperar).

---

### User Story 4 - Probar el agente en el simulador (Priority: P2)

*Ampliación del portal.* El visitante arma un escenario (hora de la dosis, franja, medicamento A o B, polaridad e
intensidad del ánimo, envase reconocido o no, batería, obstáculo o contacto) o elige uno de los ocho de ejemplo, y ve el
recorrido del agente paso a paso: percepción → memoria (pizarra) → emoción (marcador somático) → selección de la acción
→ motora, con las opciones ordenadas, las metas y la acción elegida. Después indica qué pasó con la toma (aceptó, se
negó, se alteró) y ve cómo cambian los valores aprendidos.

**Why this priority**: es la ampliación que hace tangible el modelo de la emoción; depende del motor determinista; no se
califica.

**Independent Test**: con el escenario «Toma sin novedad», aplicar «insistir → aceptó» y comprobar Q = 0,51
(`backend/tests/test_simulador.py::test_refuerzo_actualiza_con_la_regla_q_mas_alfa_por_r_menos_q`).

**Acceptance Scenarios**:

1. **Given** el escenario «Toma sin novedad» y una memoria vacía, **When** se pulsa *Simular un ciclo*, **Then** la
   petición `POST /api/simulador/paso` responde con la ruta de cinco etapas, las opciones ordenadas insistir 0,30 >
   esperar 0,20 > avisar 0,05 (sesgo innato de la polaridad neutra), la meta «Entregar la dosis» y la acción «Insistir con
   calma».
2. **Given** «Persona molesta» (polaridad negativa, intensidad 0,55), **When** se simula, **Then** el marcador desaconseja
   insistir: esperar 0,30 > avisar 0,265 > insistir 0,0125, y la acción es «Esperar diez minutos».
3. **Given** «Envase no reconocido», **When** se simula, **Then** «insistir» queda descartada con el motivo «Envase no
   verificado: no se acerca una dosis sin identificar el medicamento» y la acción es «Esperar diez minutos».
4. **Given** «Obstáculo en el camino», **When** se simula, **Then** la ruta es solo percepción → motora, la acción es
   «Paro inmediato», la vía es `reflejo` y el rastro lista memoria, emoción y selección como omitidas.
5. **Given** «Malestar intenso» (negativa, intensidad 0,92), **When** se simula, **Then** el atajo salta la cola de
   opciones: la ruta omite la selección, la acción es «Avisar a la familia» y la vía es `atajo_malestar`.
6. **Given** «Batería baja sin dosis» (12 %), **When** se simula, **Then** la meta es «Recargar la batería» (prioridad
   0,88) y la acción «Ir a recargar»; con «Batería baja con dosis pendiente» la recarga queda en cola y la acción sigue
   siendo la de la toma.
7. **Given** una simulación con acción reforzable, **When** se elige «insistir» y «aceptó», **Then** `POST
   /api/simulador/refuerzo` devuelve la memoria nueva, la fórmula `Q ← Q + α·(r − Q) = +0.3000 + 0.3·(+1.00 − +0.3000) =
   +0.5100` y las opciones reordenadas; con «se alteró», insistir baja a −0,09 y pasa al último lugar.
8. **Given** la memoria devuelta, **When** el visitante recarga la página, **Then** el navegador la recupera y los
   valores aprendidos se conservan; un botón «Olvidar» vuelve a la memoria vacía.
9. **Given** el encabezado del simulador, **When** se abre, **Then** se ve el rótulo «Ampliación del portal · no forma
   parte del documento» y una nota de que los medicamentos A y B son ejemplos.

---

### User Story 5 - Entrenar el marcador somático con una persona simulada (Priority: P2)

*Ampliación del portal.* El visitante elige un perfil de persona simulada (receptiva, reacia o sensible), el número de
episodios, la exploración ε y la semilla, y lanza el entrenamiento (cola de trabajos). Ve la curva de aceptación por
bloques, los valores que aprendió el marcador frente a lo esperado y qué opción terminó prefiriendo.

**Why this priority**: muestra que el refuerzo del marcador converge hacia lo que conviene a cada persona; depende del
simulador y del worker; no se califica.

**Independent Test**: con semilla fija, dos corridas dan exactamente la misma curva
(`backend/tests/test_entrenamiento.py::test_la_misma_semilla_da_la_misma_curva`).

**Acceptance Scenarios**:

1. **Given** parámetros válidos, **When** se pulsa *Entrenar*, **Then** la petición se acepta (202) y la página sondea el
   estado hasta «completada» sin recargar.
2. **Given** un entrenamiento completado, **When** se ve el resultado, **Then** aparecen la curva (un punto cada 10
   episodios con tasa de aceptación y recompensa media), los valores finales y el orden final de las tres opciones, la
   opción óptima del perfil, las recompensas esperadas, cuántas veces eligió cada opción, la opción que prefirió al final y si
   aprendió (si la preferida es la óptima).
3. **Given** parámetros fuera de rango (episodios 20–500, ε 0–0,5, semilla 0–2³¹−1, perfil receptiva, reacia o
   sensible), **When** se envían a la API, **Then** responde 422; los controles de la página no los permiten.
4. **Given** el perfil «reacia» (insistir −0,17; esperar 0,29; avisar 0,54 de recompensa esperada), **When** se lee la
   comparación, **Then** la opción óptima mostrada es «avisar».
5. **Given** el rótulo de la sección, **When** se abre, **Then** dice «Ampliación del portal» y que los perfiles son
   parámetros ilustrativos, no datos de personas reales.

---

### User Story 6 - Descargar la versión de entrega (Priority: P3)

Un integrante o la profesora descarga el .docx, el .pdf, el paquete de entrega (con un LEEME que ubica cada paso del
enunciado) y las cinco figuras, o pide un ZIP con todo y su manifiesto SHA-256.

**Why this priority**: comodidad y trazabilidad; la entrega oficial la sube un integrante a la plataforma de la
asignatura.

**Independent Test**: descargar el ZIP generado, recalcular `sha256sum` de cada archivo y compararlo con
`MANIFIESTO_SHA256.txt` y con la huella del catálogo.

**Acceptance Scenarios**:

1. **Given** el catálogo, **When** se abre *Descargas*, **Then** cada archivo muestra nombre, tipo, criterio, tamaño y
   SHA-256, con descarga y vista en línea (`ver=1`), y no aparece ninguna versión de revisión del equipo.
2. **Given** la «Entrega», **When** se abre, **Then** se lista el contenido real del paquete de entrega (leído del propio
   archivo) y su LEEME.
3. **Given** *Generar ZIP*, **When** se pulsa, **Then** se encola un trabajo o se reutiliza el vigente, y al terminar
   aparece la descarga del ZIP con `MANIFIESTO_SHA256.txt`.

---

### Edge Cases

- **Base no disponible**: `/api/health` responde 503 con `db: false`; las lecturas que consultan la base devuelven 500;
  cada página muestra error con reintento, nunca contenido vacío como si fuera real. `/api/modelo` y los dos `POST` del
  simulador siguen funcionando porque no tocan la base.
- **Contenido no cargado**: `/api/contenido` y `/api/cumplimiento` responden 404 «El contenido de la actividad no está
  cargado».
- **Redis o worker caídos**: lecturas y simulador interactivo siguen funcionando; `POST /api/simulador/entrenamiento` y
  `POST /api/entregables/generar` responden 503 «La cola de trabajos no está disponible» y la fila queda en `error`. Un
  entrenamiento pendiente más de 60 s deja de sondearse.
- **Documento ausente**: sin .docx en la carpeta de entregables, las comprobaciones F1–F6 no se emiten y las que dependen
  del texto del documento (P1–P7, S1, S2, S4) quedan en rojo. Hallazgo abierto: hoy S2 lanza un `TypeError` sin .docx y
  la ruta responde 500 (ver `research.md`, R11).
- **Valor fuera del vocabulario** (franja, medicamento, polaridad, contacto, acción o resultado desconocidos; intensidad
  fuera de 0–1; batería fuera de 0–100): 422 con el detalle de Pydantic.
- **Refuerzo de una acción que no es del marcador** («recargar», «paro», «reposo»): 422. En el rastro, `refuerzo_aplicable`
  es falso para esas acciones y la página oculta los botones de resultado.
- **Contacto con malestar intenso**: gana el reflejo de paro; la nota indica que tras el paro se avisará a la familia.
- **Polaridad neutra con intensidad**: el estado de ánimo de la situación es «neutra» sin importar la intensidad; para las
  otras polaridades la intensidad se agrupa en baja (< 0,34), media (< 0,67) y alta.
- **Memoria fuera de límites** (más de 200 situaciones, más de 50 sucesos, valores no numéricos o acciones desconocidas):
  422. La bitácora episódica conserva solo los 50 sucesos más recientes.
- **Memoria que no cabe en una petición**: el límite de cuerpo de Traefik se subió a 65 536 bytes, que alcanza para la memoria más
  grande que acepta la API (200 situaciones y 50 sucesos). Si aun así Traefik responde 413, la página lo explica y ofrece
  «Olvidar lo aprendido» (ver `research.md`, R10).
- **Ráfaga de escrituras**: Traefik devuelve 429 por IP; la página dice «Demasiadas acciones seguidas: espera un minuto»
  y no reintenta sola.
- **Escritura sin `X-Requested-With: portal-acompana`**: 403 «Petición no permitida».
- **Archivo fuera del catálogo o ruta con `..`**: 404. **Paquete inexistente o no listo**: 404; **ZIP ya purgado del
  volumen**: 410.
- **Almacenamiento del navegador bloqueado**: el simulador funciona, pero la memoria vive solo mientras la página esté
  abierta y la página lo avisa.
- **Pestaña abierta de un despliegue anterior**: si falta un *chunk*, el router recarga la página una vez.
- **Pantalla de 360 px**: tablas y esquemas con desplazamiento horizontal propio, sin desbordar la página.

## Requirements *(mandatory)*

### Functional Requirements

**Contenido (capa A presentada)**

- **FR-001**: El portal MUST mostrar el texto académico exactamente como está en `fuente/contenido.py` (encabezado,
  problema, tabla de funciones, modelo, algoritmo y tecnologías de cada función, unificado, conclusión y referencias).
- **FR-002**: *El equipo* MUST mostrar los cuatro integrantes con su función, el titular resaltado y el aviso de que el
  reparto es una propuesta en revisión (`aviso_reparto`).
- **FR-003**: Cada página de función (`/funcion/percepcion|motora|memoria|emocion`) MUST mostrar modelo natural,
  algoritmo, tecnologías, los cinco pasos natural y artificial en correspondencia y la figura 1 a 4; la motora MUST
  mostrar además el reflejo.
- **FR-004**: *Diagrama unificado* MUST mostrar la figura 5 y los dos párrafos de integración.
- **FR-005**: *Modelo* MUST presentar los cinco objetos, sus variables y relaciones, y los parámetros del simulador leídos
  de `/api/modelo`.
- **FR-006**: *Referencias* MUST listar las referencias APA del documento sin reordenarlas.
- **FR-007**: Todo lo que no está en el documento (simulador, refuerzo, entrenamiento, verificación) MUST rotularse como
  «ampliación del portal» y MUST NOT sustituir al documento.

**Cumplimiento**

- **FR-008**: La API MUST evaluar 17 comprobaciones (P1–P7, S1–S4, F1–F6) contra el contenido y el .docx/.pdf entregados,
  con evidencia medida, estado y ruta; ninguna se marca a mano.
- **FR-009**: La API MUST leer del documento las páginas del PDF, la fuente, el tamaño y el interlineado del estilo Normal
  del .docx, y el número de imágenes incrustadas.
- **FR-010**: Sin .docx entregado, la API MUST omitir F1–F6 y dar por no cumplidas las comprobaciones que dependen del
  texto del documento.

**Simulador**

- **FR-011**: El simulador MUST aceptar un escenario con vocabulario y rangos cerrados: `hora_dosis` (booleano), `franja`
  (manana, tarde, noche), `medicamento` (Medicamento A, Medicamento B), `polaridad` (negativa, neutra, positiva),
  `intensidad` 0–1, `envase_reconocido` (booleano), `bateria` 0–100 y `contacto` (ninguno, obstaculo, contacto).
- **FR-012**: El simulador MUST recorrer percepción → memoria (pizarra) → emoción (marcador somático) → selección de la
  acción → motora y devolver el rastro paso a paso, lo que cada función escribió en la pizarra, las opciones ordenadas y
  las metas.
- **FR-013**: El marcador somático MUST asignar a cada situación (`medicamento|franja|estado de ánimo`) un valor por opción
  (insistir, esperar, avisar), partiendo del sesgo innato de la polaridad (con el ajuste por intensidad en la negativa) y
  usando los valores aprendidos cuando la situación ya se vivió; un envase no reconocido MUST descartar «insistir».
- **FR-014**: El simulador MUST aplicar dos atajos: el reflejo de paro (contacto u obstáculo → paro inmediato, sin pasar por
  memoria, emoción ni selección) y el malestar intenso (polaridad negativa con intensidad ≥ 0,8 → aviso a la familia, sin
  selección).
- **FR-015**: La batería MUST funcionar como motivo homeostático: con ≤ 20 % la meta de recargar entra con prioridad
  `1 − batería/100` (tope 0,99) y gana salvo que haya una dosis pendiente (prioridad 1,0).
- **FR-016**: El refuerzo MUST actualizar `Q ← Q + α(r − Q)` con α = 0,3 y `r` = recompensa del resultado (aceptó +1,0; se
  negó −0,4; se alteró −1,0) menos el costo de la opción (insistir 0; esperar 0,05; avisar 0,15); MUST registrar el suceso
  en la bitácora episódica (50 sucesos como máximo) y MUST NOT modificar la memoria recibida.
- **FR-017**: El servidor MUST NOT guardar el estado del robot: la memoria viaja en cada petición (máximo 200 situaciones y
  50 sucesos) y se devuelve actualizada; el navegador la guarda.
- **FR-018**: La API MUST exponer en `GET /api/modelo` los objetos, las relaciones, todos los parámetros, el vocabulario, los
  perfiles y los escenarios de ejemplo.

**Entrenamiento**

- **FR-019**: El visitante MUST poder lanzar un entrenamiento con `perfil` (receptiva, reacia, sensible; por defecto reacia),
  `episodios` 20–500 (200), `epsilon` 0–0,5 (0,1) y `semilla` 0–2³¹−1 (7); fuera de rango → 422.
- **FR-020**: El entrenamiento MUST ejecutarse en la cola de trabajos (Celery) y quedar registrado con parámetros, estado y
  resultado; se conservan los 200 más recientes.
- **FR-021**: El resultado MUST incluir la situación entrenada, la curva (un punto cada 10 episodios con tasa de aceptación,
  recompensa media y valores), los valores y el orden finales, la opción óptima del perfil, las recompensas esperadas, el
  conteo de opciones elegidas, la opción preferida (la más elegida en el último tercio de los episodios) y si el marcador
  aprendió la óptima; con la misma semilla MUST ser idéntico.

**Descargas**

- **FR-022**: El portal MUST listar los entregables con tipo, criterio, tamaño y SHA-256, servir solo rutas registradas en el
  catálogo y publicar únicamente la versión de **entrega** del documento, nunca la de revisión del equipo.
- **FR-023**: El visitante MUST poder pedir un ZIP de los entregables con manifiesto SHA-256, generado en segundo plano; se
  conservan los 3 más recientes.

**Transversales**

- **FR-024**: Toda la interfaz y los mensajes de error MUST estar en español de México.
- **FR-025**: Las escrituras MUST exigir `X-Requested-With: portal-acompana` y estar limitadas por IP.
- **FR-026**: Cada vista MUST tener estados de carga, vacío y error con reintento.
- **FR-027**: El portal MUST cumplir WCAG 2.1 AA, ser usable desde 360 px y anular toda animación con
  `prefers-reduced-motion: reduce`.
- **FR-028**: El portal MUST exponer `/api/health` con el estado de la base y de Redis.
- **FR-029**: El portal MUST NOT requerir llaves ni servicios de pago, ni publicar documentación interactiva de la API.

### Key Entities

- **Contenido**: una sola fila (`id = 'actividad2grupal'`) con encabezado, titular, integrantes, aviso del reparto,
  problema, tabla de funciones, las cuatro funciones, unificado, conclusión, referencias y el desglose del enunciado.
- **Escenario**: foto de la situación que recibe el agente (hora de la dosis, franja, medicamento, ánimo, envase, batería,
  contacto); no se guarda.
- **Situación**: lo que reconoce el marcador somático, con clave `medicamento|franja|estado de ánimo`.
- **Memoria del robot**: valores aprendidos por situación y opción, veces vividas y bitácora de sucesos; vive en el
  navegador.
- **Ciclo simulado**: rastro del recorrido del agente (ruta, omitidas, pasos, pizarra, opciones, metas y acción).
- **Refuerzo**: actualización de un valor con el resultado de una toma, con su fórmula desarrollada.
- **Entrenamiento**: corrida del marcador contra una persona simulada, con parámetros y resultado.
- **Requisito de cumplimiento**: comprobación con grupo, texto, evidencia, estado y ruta (calculado).
- **Entregable**: archivo descargable con su huella SHA-256.
- **Paquete**: ZIP generado con los entregables y su manifiesto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El contenido servido por `/api/contenido` coincide con `fuente/contenido.py` (misma generación que el .docx y el
  .pdf) y F3 de *Cumplimiento* está en verde.
- **SC-002**: *Cumplimiento* muestra 17 de 17 comprobaciones en verde (P1–P7, S1–S4, F1–F6; F6 como aviso informativo), con 5 páginas, Calibri 12 e
  interlineado 1,5 leídos del propio documento.
- **SC-003**: El simulador es determinista: la misma entrada (escenario y memoria) devuelve la misma salida, y el
  entrenamiento con la misma semilla devuelve la misma curva.
- **SC-004**: Las cifras del simulador coinciden con un cálculo manual: «Toma sin novedad» da insistir 0,30, esperar 0,20,
  avisar 0,05; «insistir → aceptó» da Q = 0,51; «insistir → se alteró» da Q = −0,09; «esperar → se negó» da Q = 0,005.
- **SC-005**: Todas las pruebas de `backend/tests` pasan (`pytest`, sin base de datos) y `ng build` termina sin errores.
- **SC-006**: Un entrenamiento de 200 episodios se completa y se muestra en menos de 3 s de punta a punta. *(Medido en vivo el 6-dic-2026: 1329 ms.)*
- **SC-007**: Una consulta con la llave `anon` de Supabase a cualquier tabla `Acompana_*` devuelve 0 filas o error de permisos. *(6-dic-2026: comprobado por privilegios de la base; la consulta REST con la llave queda pendiente.)*
- **SC-008**: *(Cumplido el 6-dic-2026: TAG `70633de25718`, 4 servicios 1/1, TLS válido, `/api/health` 200 en `ok`.)* Un despliegue con `deploy/deploy.sh` deja los 4 servicios 1/1
  con la imagen del commit y el dominio responde con TLS válido y `/api/health` en `ok`.
- **SC-009**: Con `prefers-reduced-motion: reduce` no se ejecuta ninguna animación y todas las páginas muestran su contenido
  completo.
- **SC-010**: Cualquier página carga su contenido en menos de 2 s en una conexión 4G.
- **SC-011**: Los SHA-256 de `MANIFIESTO_SHA256.txt` de un ZIP generado coinciden con los del catálogo.

## Assumptions

- El portal es público y de solo lectura; no requiere cuentas.
- El reparto de funciones entre los integrantes es una **propuesta**: cada uno revisa o reemplaza su sección en la versión de
  revisión del equipo, que el portal no publica. La parte del titular del portal es la 2.4 (Emoción).
- Los medicamentos «Medicamento A» y «Medicamento B» son ejemplos: el documento no fija medicamentos concretos.
- Los perfiles de persona simulada (receptiva, reacia, sensible) y sus probabilidades son parámetros ilustrativos del
  simulador, no datos de personas reales; el documento no describe un entrenamiento.
- El «reconocimiento» de la persona y del envase es un campo del escenario; el portal no ejecuta modelos de visión.
- El .docx entregado usa Calibri 12 e interlineado 1,5 y el .pdf lo exporta Microsoft Word desde ese mismo .docx
  (`../fuente/construir.py`); ambos ocupan 5 páginas como máximo.
- La entrega cierra el lunes 11 de enero de 2027 a las 23:59 y la sube un integrante por todo el equipo; el portal es
  material de apoyo.
- El dominio es `acompana.iagentek.com.mx`, en vivo desde el 6-dic-2026 en el VPS iaGentek.
