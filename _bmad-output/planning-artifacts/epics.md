---
status: final
stepsCompleted: [requirements-inventory, epic-list, stories]
inputDocuments:
  - ../../specs/001-acompana/spec.md
  - ../../specs/001-acompana/tasks.md
  - prd.md
  - architecture.md
---

# Acompaña · Robot bioinspirado - Epic Breakdown

## Overview

Épicas e historias del **portal** (capa B). Siguen las historias de usuario de Spec Kit (US1–US6) más una épica de plataforma
y una de despliegue y calidad. Los requisitos no se copian: se citan por id (FR-/SC-) y las tareas detalladas están en
`tasks.md` (T001–T064). El estado de cada historia vive en `_bmad-output/implementation-artifacts/sprint-status.yaml`.

> No confundir con los **pasos del enunciado y las funciones cognitivas** (capa A: percepción, motora, memoria y emoción;
> requisitos P1–P7, S1–S4 y F1–F3). Esos son *contenido* que el portal muestra y comprueba, no trabajo de estas épicas.

## Requirements Inventory

### Functional Requirements

FR-001…FR-029 de `spec.md`.

### NonFunctional Requirements

SC-001…SC-011 de `spec.md`; regla de las dos capas y principios I–IX de la constitución.

### Additional Requirements

Datos en Supabase maestría con prefijo `Acompana_`; dominio previsto `acompana.iagentek.com.mx` (en vivo desde el 6-dic-2026); repositorio `github.com/azulls1/acompana`; sin llaves ni servicios de pago.

### UX Design Requirements

Forest DS, WCAG 2.1 AA, 360 px, movimiento reducido (FR-027).

### FR Coverage Map

| Épica | Requisitos | Tareas spec-kit |
|---|---|---|
| 1 · Plataforma y datos | FR-001, FR-024, FR-025, FR-026, FR-028, FR-029, SC-001, SC-007 | T001–T017 |
| 2 · La propuesta (US1) | FR-001–FR-004, FR-006, SC-001 | T018–T024 |
| 3 · Resumen y cumplimiento (US2) | FR-008–FR-010, SC-002 | T025–T031 |
| 4 · Modelo de alto nivel (US3) | FR-005, FR-007, FR-018 | T032–T034, T064 |
| 5 · Simulador del agente (US4) | FR-007, FR-011–FR-017, SC-003, SC-004 | T035–T042 |
| 6 · Entrenamiento con persona simulada (US5) | FR-019–FR-021, SC-006 | T043–T049 |
| 7 · Descargas (US6) | FR-022, FR-023, SC-011 | T050–T053 |
| 8 · Despliegue y calidad | FR-024, FR-027, SC-005, SC-007–SC-010 | T054–T064 |

## Epic List

1. Plataforma y datos
2. La propuesta: problema, equipo, funciones, unificado y referencias
3. Resumen y cumplimiento
4. Modelo de alto nivel
5. Simulador del agente
6. Entrenamiento con persona simulada
7. Descargas
8. Despliegue y calidad

## Epic 1: Plataforma y datos

Base segura con el contenido cargado desde la fuente única y la API y el shell en pie.

### Story 1.1: Esquema y seguridad

As a integrante del equipo, I want las 4 tablas con RLS forzado, So that el contenido no quede expuesto por la API de Supabase.

**Given** `db/migraciones/` **When** se aplican **Then** existen 4 tablas `Acompana_*` con RLS forzado y una política para `acompana_app` **And** `anon` no lee filas.

### Story 1.2: Semilla desde la fuente única

As a integrante del equipo, I want cargar `contenido.py` con un comando, So that el portal diga lo mismo que el .pdf.

**Given** `../fuente/` **When** corre `scripts/generar_semilla.py` y se aplica `003_contenido.sql` **Then** hay una fila `actividad2grupal` con el encabezado, los integrantes, el problema, las cuatro funciones, el unificado, la conclusión, las referencias y el desglose del enunciado **And** `fuente/contenido.json` queda igual para pruebas y servidor local **And** las cinco figuras se copian a `docs/figuras/`.

### Story 1.3: API base y shell del portal

**Given** la base cargada **When** se abre el portal **Then** `/api/health` responde con db y redis **And** las 11 rutas son navegables con teclado desde la barra lateral **And** las escrituras sin la cabecera `portal-acompana` reciben 403.

## Epic 2: La propuesta: problema, equipo, funciones, unificado y referencias

### Story 2.1: El problema y el equipo

As a profesora evaluadora, I want ver el problema, la tabla de funciones y quién toma cada una, So that revise los pasos 1 a 3 sin abrir el documento.

**Given** `/problema` y `/equipo` **When** se abren **Then** se ven los dos párrafos del planteamiento, la tabla 1 con sus cuatro funciones, los cuatro integrantes con su función de naturaleza distinta y el aviso de que el reparto es una propuesta en revisión.

### Story 2.2: Las cuatro funciones

As a profesora evaluadora, I want ver cada modelo natural junto al algoritmo del robot, So that verifique los pasos 4 a 6.

**Given** `/funcion/percepcion`, `/funcion/motora`, `/funcion/memoria` y `/funcion/emocion` **When** se abren **Then** cada una muestra el modelo, el algoritmo, las tecnologías, los cinco pasos natural y artificial en correspondencia y la figura 1 a 4 **And** la motora muestra el reflejo.

### Story 2.3: Unificado, conclusión y referencias

**Given** `/unificado`, `/conclusion` y `/referencias` **When** se abren **Then** se ven la figura 5 con los dos párrafos de integración, la conclusión del documento y las once referencias APA (con cursivas y DOI) **And** el texto coincide con el .docx (F3 en verde).

## Epic 3: Resumen y cumplimiento

### Story 3.1: Comprobaciones contra el documento

As a integrante del equipo, I want cada requisito del enunciado comprobado contra el .docx y el .pdf, So that corrija antes del cierre.

**Given** el contenido y el documento entregado **When** corre `cumplimiento.requisitos()` **Then** P1–P7, S1–S4 y F1–F6 cumplen (F6, la tabla y los pies a 10 pt, como aviso informativo), con 5 páginas y el cuerpo en Calibri 12 / 1,5 medido en los párrafos del documento **And** si el texto del contenido deja de estar en el .docx, el requisito pasa a rojo.

### Story 3.2: Resumen y página de cumplimiento

**Given** `/resumen` y `/cumplimiento` **When** se abren **Then** se ven el título de la propuesta, el equipo, el contador «14/14», el mapa de los siete pasos y la lista de comprobaciones agrupadas con su evidencia y su enlace.

## Epic 4: Modelo de alto nivel

### Story 4.1: Objetos, relaciones y parámetros

As a visitante, I want ver los cinco objetos con sus variables y los parámetros del simulador, So that entienda el puente entre el documento y el código.

**Given** `/modelo` **When** se abre **Then** se ven Persona, Medicamento, Toma, Situación y Acción con sus variables, las seis relaciones con cardinalidad y los parámetros (α 0,3; umbral 0,8; batería 20 %; recompensas, costos y sesgos innatos) tomados de `/api/modelo` **And** los tres perfiles con su opción óptima.

## Epic 5: Simulador del agente

Ampliación del portal: nunca sustituye al documento.

### Story 5.1: Motor determinista

As a visitante, I want que el agente recorra percepción, memoria, emoción, selección y motora con su rastro, So that vea por qué decide lo que decide.

**Given** un escenario y una memoria **When** corre `simulador.simular()` **Then** «Toma sin novedad» da insistir 0,30 > esperar 0,20 > avisar 0,05 y la acción «Insistir con calma» **And** el envase no reconocido descarta «insistir» **And** el obstáculo activa el reflejo (percepción → motora) y el malestar ≥ 0,8 avisa a la familia sin selección **And** con batería ≤ 20 % y sin dosis la meta es recargar **And** la misma entrada da la misma salida.

### Story 5.2: Refuerzo y memoria en el navegador

**Given** un ciclo con acción reforzable **When** se elige «insistir» y «aceptó» **Then** `POST /api/simulador/refuerzo` devuelve Q = 0,51 con su fórmula desarrollada y la memoria nueva **And** el servidor no guarda nada **And** el navegador conserva la memoria al recargar y «Olvidar» la vacía.

### Story 5.3: Simulador en la página

As a visitante, I want armar un escenario o elegir uno de ejemplo y ver el recorrido, So that entienda el modelo de la emoción en acción.

**Given** `/simulador` **When** se elige «Persona molesta» **Then** se ven la ruta de cinco etapas con la pizarra, las opciones esperar 0,30 > avisar 0,265 > insistir 0,0125, las metas y la acción «Esperar diez minutos» **And** el encabezado dice «Ampliación del portal · no forma parte del documento» **And** un error 422, 429 o 413 se muestra en español.

## Epic 6: Entrenamiento con persona simulada

### Story 6.1: Persona simulada y worker

**Given** parámetros válidos **When** el worker ejecuta `acompana.entrenar_marcador` **Then** guarda la curva por bloques de 10 episodios, los valores y el orden finales, la opción óptima, las recompensas esperadas, las opciones elegidas, la preferida y si aprendió **And** con la misma semilla el resultado es idéntico.

### Story 6.2: Entrenamiento en la página

As a visitante, I want entrenar al marcador con una persona receptiva, reacia o sensible, So that vea cómo el refuerzo converge hacia lo que conviene a cada una.

**Given** el simulador **When** se entrena el perfil «reacia» con 200 episodios y semilla 7 **Then** en menos de 3 s aparecen la curva y los valores finales junto a lo esperado (insistir −0,17; esperar 0,29; avisar 0,54) **And** el rótulo dice que los perfiles son ilustrativos.

## Epic 7: Descargas

### Story 7.1: Catálogo, paquete de entrega y ZIP con manifiesto

**Given** el catálogo **When** se abre Descargas **Then** se ven los 19 archivos de la versión de entrega con SHA-256 y el contenido real del paquete **And** no aparece la versión de revisión del equipo **And** al generar un ZIP este contiene `MANIFIESTO_SHA256.txt` con hashes que coinciden con el catálogo.

## Epic 8: Despliegue y calidad

### Story 8.1: Stack y Traefik

**Given** `deploy/stack.yml` **When** se revisa **Then** define los 4 servicios con sus límites, el secreto, el volumen y los middlewares de cabeceras, tasa y cuerpo **And** su despliegue queda pendiente del DNS.

### Story 8.2: `deploy.sh` reproducible

**Given** un commit limpio y `deploy/.env.deploy` **When** otra persona ejecuta `deploy/deploy.sh` con el DNS ya creado **Then** cada servicio usa `:{sha}` **And** `/api/health` responde `ok` con TLS válido.

### Story 8.3: Servidor local sin base

**Given** `scripts/servidor_local.py` y `proxy.local.json` **When** se levantan **Then** el portal completo funciona en `localhost:4200` sin Postgres ni Redis.

### Story 8.4: Accesibilidad y responsive

**Given** las 11 rutas (14 con las cuatro funciones y la 404) **When** se revisan con teclado, a 360, 640, 768 y 1440 px y con movimiento reducido **Then** no hay errores críticos, desbordamiento horizontal ni animaciones.

### Story 8.5: Memoria del simulador frente al límite de cuerpo

**Given** una memoria llena (50 sucesos y decenas de situaciones) **When** se envía a `/api/simulador/paso` **Then** el cuerpo cabe en el límite configurado del router de escritura **And** hay una prueba de contrato que mide ese tamaño.

### Story 8.6: Despliegue en el VPS (hecho el 6-dic-2026)

As a persona con acceso al VPS, I want desplegar con un comando, So that el portal quede publicado con TLS (hecho el 6-dic-2026).

**Given** el dominio `acompana.iagentek.com.mx` **When** se ejecuta `deploy/deploy.sh` **Then** los 4 servicios quedan 1/1 con la imagen del commit **And** una consulta con la llave `anon` a las tablas `Acompana_*` no devuelve filas.
