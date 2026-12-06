<!--
Sync Impact Report
- Versión: (plantilla de la integración de Spec Kit) → 1.0.0 → 1.1.0 — ratificación inicial para el portal Acompaña · Robot bioinspirado
- Principios añadidos: I–IX (todos nuevos)
- Secciones añadidas: «Dos capas: la propuesta y el portal», «Restricciones técnicas», «Flujo de trabajo», «Gobernanza»
- Plantillas revisadas: plan-template.md (Constitution Check usa I–IX) · spec-template.md · tasks-template.md: revisadas
- Dominio previsto: `acompana.iagentek.com.mx` (el DNS aún no existe; el despliegue queda pendiente, ver principio IX)

Enmienda 1.1.0 (6-dic-2026)
- Principio IX redactado de nuevo: el portal está desplegado en https://acompana.iagentek.com.mx desde el 6-dic-2026.
- Principio V: WCAG 2.2 AA, foco de 3 px y un maestro de estilos con guardián (`docs/DISENO.md`).
- Principio VIII: la puerta de pruebas es `bash scripts/verificar.sh`, la misma que corre el CI.
- Se enlazan `AGENTS.md` (instrucciones de trabajo) y `PRODUCT.md` (ficha de producto).
-->

# Constitución de Acompaña · Robot bioinspirado

Portal web que presenta, de forma navegable y verificable, la Actividad 2 grupal de *Inteligencia Artificial y
Computación Cognitiva* (UNIR México, maestría; Equipo 2073 F: Mauricio Alberto Álvarez Aspeitia, César Iván Martínez
Pérez, Diego Alfonso Nájera Ortiz y Adonai Samael Hernández Mata; profesora Adriana Cervantes Castillo): el diseño de
un prototipo de IA bioinspirado, Acompaña, un robot doméstico que ayuda a una persona mayor que vive sola a tomar sus
medicamentos. Cuatro funciones cognitivas, cada una con su modelo de la neurociencia o la psicología: Percepción
(Marr; Ellis y Young), Motora (control motor jerárquico con reflejo), Memoria (Atkinson y Shiffrin; Baddeley) y
Emoción (marcador somático de Damasio), unidas por una memoria de trabajo que hace de pizarra común. Documento de
diseño de referencia: `docs/DISENO.md`. Instrucciones de trabajo: `AGENTS.md`. Ficha de producto: `PRODUCT.md`
(detalle en `_bmad-output/planning-artifacts/product-brief.md`). Restauración de las herramientas: `docs/METODO.md`.

## Dos capas: la propuesta y el portal (regla de lectura)

Este repositorio contiene **dos niveles que nunca se mezclan**:

| Capa | Qué es | Estado | Identificadores |
|---|---|---|---|
| **A · La propuesta académica** (producto de la actividad) | El problema, la tabla de funciones, las cuatro funciones con su modelo, su algoritmo, sus tecnologías y su figura, el diagrama unificado, la conclusión y las referencias. Fuente única: `fuente/contenido.py`. | **Entregada** en el .docx/.pdf (el reparto de funciones entre los integrantes es una propuesta que el equipo revisa antes del cierre) | Pasos `1…7` del enunciado, secciones `1`, `2.1…2.4` y `3`, figuras `1…5`, requisitos `P1…P7`, `S1…S4`, `F1…F3` |
| **B · El portal Acompaña** (este software) | La aplicación web que **presenta, simula y comprueba** la capa A. Se construye con desarrollo guiado por especificaciones (Spec Kit) y el método BMad de planeación ágil. | En desarrollo | `US1…US6`, `FR-xxx`, `SC-xxx`, `T0xx`, épicas `N.M` |

Lo que el portal **agrega** y el documento no tiene —el **simulador del agente** (un ciclo completo con rastro paso a
paso), el **refuerzo del marcador somático** con el resultado de cada toma, el **entrenamiento con una persona
simulada** y la **verificación de cumplimiento** contra el .docx y el .pdf— se rotula siempre en la interfaz como
**ampliación del portal** y **nunca sustituye** al documento: los medicamentos «A» y «B», los perfiles de persona y las
cifras del simulador son parámetros ilustrativos, no datos del documento ni de personas reales. Ningún artefacto de la
capa B (spec, plan, tareas, épicas, `sprint-status.yaml`) describe la propuesta del enunciado como si fuera trabajo del
portal.

## Principios

### I. Fuente única: el portal dice lo mismo que el documento

- Todo texto académico (encabezado, problema, tabla de funciones, modelo, algoritmo y tecnologías de cada función,
  diagrama unificado, conclusión y referencias) sale **solo** de `fuente/contenido.py`, el mismo archivo que genera el
  .docx y el .pdf entregados (`../fuente/construir.py`).
- El portal no reescribe, resume ni «mejora» ese texto, y el frontend no contiene texto académico ni cifras del
  documento: solo muestra lo que recibe de `/api/contenido`. Un cambio se hace en `../fuente/`, se regenera el documento
  y se recarga la base con `scripts/generar_semilla.py`, que copia la fuente a `dev/fuente/` y produce
  `db/migraciones/003_contenido.sql` y `fuente/contenido.json`.
- El desglose del enunciado (siete pasos, lo que suma puntos y el formato) vive en `scripts/generar_semilla.py` y se
  guarda junto al contenido; el frontend no lo repite. El aviso de que el reparto de funciones es una propuesta
  también sale de ahí (`aviso_reparto`) y se muestra en *Equipo*.

### II. Simulador determinista y transparente

- `backend/app/simulador.py` no usa azar, reloj ni servicios externos: la misma entrada (escenario y memoria) da siempre
  la misma salida. La única fuente de variación es el entrenamiento, que usa `random.Random(semilla)` y es reproducible
  con la misma semilla.
- Todos los parámetros del modelo (α = 0,3; umbral de malestar 0,8; batería baja 20 %; memoria de trabajo de unos siete
  elementos; recompensas, costos y sesgos innatos) se exponen en `GET /api/modelo`; nada queda oculto ni escrito solo en
  el frontend.
- El servidor **no guarda estado** del robot: la memoria (valores aprendidos, veces vividas y sucesos) viaja en cada
  petición y se devuelve actualizada; el navegador la guarda. Cada visitante tiene su propio robot.
- La regla de aprendizaje es `Q ← Q + α(r − Q)` con `r = recompensa del resultado − costo de la opción`; el veto de
  seguridad (envase no reconocido descarta «insistir») y los dos atajos (reflejo de paro y malestar intenso) se
  comprueban con pruebas del código.

### III. Sin llaves ni servicios de pago

- El portal no usa APIs de modelos de lenguaje, de visión ni de voz de terceros, ni servicios con cuota, ni llaves en el
  código, las imágenes o el entorno. El «reconocimiento» del simulador es un campo del escenario (envase reconocido o
  no), no un modelo de visión.
- Las únicas dependencias de ejecución son las del stack declarado (Postgres, Redis, FastAPI, Celery, nginx); ninguna
  exige cuenta ni cobro. El entrenamiento y el simulador usan solo la biblioteca estándar de Python.

### IV. Seguridad por defecto

- RLS **habilitado y forzado** en todas las tablas `Acompana_*`; `anon` y `authenticated` sin privilegios; una sola
  política por tabla para el rol `acompana_app`. El contenido y el catálogo los escriben solo las migraciones del
  despliegue; la API los lee y solo escribe entrenamientos y paquetes.
- Credenciales solo como **secreto de Swarm** `acompana_db_dsn_v1` (montado en `/run/secrets/acompana_db_dsn`); nunca en
  git, imágenes ni variables visibles. Los datos del servidor viven en `deploy/.env.deploy`, fuera del repositorio.
- Toda escritura (`POST`) exige la cabecera `X-Requested-With: portal-acompana` (si falta, 403): obliga a un
  *preflight* CORS y solo se admite el origen del portal (`CORS_ORIGINS`, métodos `GET` y `POST`).
- Traefik aplica HSTS, cabeceras de la API (`nosniff`, `frameDeny`, `no-referrer`), **límites de tasa** por IP (lecturas
  20/s con ráfaga 60; escrituras 60/min con ráfaga 10) y límite de cuerpo de 65 536 bytes. nginx añade al SPA la CSP
  (`frame-ancestors 'none'`), `Permissions-Policy` y COOP; solo `/figuras/` admite `frame-ancestors 'self'`.
- Parámetros validados con rangos y vocabularios cerrados (Pydantic); descargas solo de rutas registradas en el
  catálogo; **sin documentación interactiva** de la API (`/docs`, `/redoc` y `/openapi.json` desactivados);
  contenedores sin root; no se guardan IP ni datos de visitantes.

### V. Accesibilidad y movimiento reducido

- Identidad Forest DS (fichas de `docs/DISENO.md`, centralizadas en `frontend/src/styles.css`, que el guardián
  `frontend/herramientas/revisa-estilo-global.mjs` protege), modo claro, sobre Angular 22 y Tailwind 4.
- WCAG 2.2 AA: contraste ≥ 4.5:1 en texto, foco visible de 3 px, navegación por teclado, `lang="es-MX"`, enlace «Saltar al
  contenido», tablas con encabezados y toda figura con descripción textual (`alt` en las cinco figuras, `role="img"`
  y resumen en los esquemas del simulador).
- Cada vista tiene estados de carga, vacío y error con reintento (`componentes/estado.ts`). Usable desde 360 px.
- Toda animación (View Transitions, aparición al desplazar, conteo de KPI, avance del recorrido del simulador) se
  desactiva con `prefers-reduced-motion: reduce` y el contenido nunca depende de ella.

### VI. Español en todo

- Interfaz, mensajes de error de la API, rutas del portal, nombres de tablas y columnas, código y documentación en
  español de México. Los nombres de modelos y autores se conservan como en el documento (Marr, Baddeley, Damasio) y los
  de tecnologías, como en la fuente (CNN, RRT\*, OCR).

### VII. Simplicidad

- Cuatro servicios (`web`, `api`, `worker`, `redis`) y nada más. Sin cuentas de usuario: el portal es de lectura pública;
  las únicas escrituras son entrenamientos y paquetes ZIP. El simulador interactivo calcula sin guardar nada.
- Una sola fila de contenido en jsonb; cuatro tablas en total. Sin biblioteca de animación ni de gráficas: SVG y CSS
  propios.

### VIII. Método y pruebas antes de confirmar

- Cada capacidad nueva pasa por Spec Kit (`/speckit-specify → clarify → plan → tasks → analyze → implement`) y queda
  registrada en BMad (`_bmad-output/planning-artifacts/`); un arreglo trivial se confirma directo, con su prueba.
- Antes de confirmar un cambio de código corren las pruebas del backend (`backend/tests`, sin base de datos) y, si se
  tocó el frontend, `ng build` sin errores; el comando único es `bash scripts/verificar.sh`, el mismo que el CI. Una prueba en rojo bloquea el cambio; «pendiente de pruebas» no es un
  estado de cierre.
- Un cambio de contrato (ruta, campo, vocabulario, cabecera) actualiza `specs/001-acompana/contracts/api.md` y a los
  consumidores en el mismo lote, con una prueba de contrato.
- Cada tarea cerrada se marca en `tasks.md` solo si su archivo existe en el repositorio; lo que falta queda sin marcar y
  rotulado como pendiente.

### IX. Despliegue reproducible y verificado en vivo

- El portal está **desplegado** en https://acompana.iagentek.com.mx (VPS iaGentek) desde el 6-dic-2026. Un documento solo
  describe como hecho lo que se comprobó contra lo servido (`/api/health` en 200, cabeceras y contenido).
- La única vía de despliegue es `deploy/deploy.sh`. Las imágenes se etiquetan con el **sha corto del commit** (sufijo `-dirty`
  si hay cambios sin confirmar en `backend`, `frontend`, `deploy`, `db` o `docs`); el stack nunca usa `:latest`.
- `deploy.sh` regenera semilla y entregables, migra, construye, crea el secreto si falta, despliega, fuerza la imagen
  nueva y verifica réplicas, imágenes, contenedores, portada HTTPS y `/api/health`. Migraciones SQL numeradas e
  idempotentes en `db/migraciones/`; `002_seguridad.sql` se reaplica al final de cada despliegue.
- Redis conserva sus datos (AOF cada segundo) y no expulsa claves (`noeviction`): una cola llena rechaza, no pierde trabajos.

## Restricciones técnicas

Angular 22 + Tailwind CSS 4 · Python 3.11 + FastAPI + psycopg 3 + pypdf · Celery 5.6 + Redis 7 · PostgreSQL 15 de
Supabase maestría (`supabase-maestria_db`, esquema `public`, prefijo `Acompana_`, rol `acompana_app`) · Docker Swarm +
Traefik v3 en el VPS iaGentek, redes `iagenteknet` y `supabase_maestria_internal`, dominio previsto
`acompana.iagentek.com.mx`, repositorio `github.com/azulls1/acompana`, rama `main`. Descargas: solo la versión de
**entrega** del documento (.docx, .pdf, paquete ZIP con LEEME y las cinco figuras), nunca la versión de revisión del
equipo.

## Flujo de trabajo

1. Desarrollo guiado por especificaciones (Spec Kit): constitución → `specs/001-acompana/spec.md` → `plan.md` →
   `tasks.md`.
2. Método BMad de planeación ágil: `_bmad-output/planning-artifacts/` (brief, PRD, arquitectura, épicas) referencia a
   Spec Kit por id; no repite requisitos. El estado vive en `_bmad-output/implementation-artifacts/sprint-status.yaml`.
3. Cada tarea cerrada se marca en `tasks.md` y su historia en `sprint-status.yaml`.
4. Antes de confirmar: pruebas del backend en verde y, si cambió el frontend, `ng build` sin errores. Antes de
   desplegar: además, la página *Cumplimiento* con las 14 comprobaciones en verde.

## Gobernanza

Esta constitución prevalece sobre cualquier otro documento del portal. Una enmienda exige: cambio en este archivo, nueva
versión semántica (MAJOR = principio eliminado o redefinido, MINOR = principio o sección nueva, PATCH = redacción) y
revisión del *Constitution Check* de `plan.md`. Toda revisión de código verifica la regla de las dos capas y los
principios I–IX.

**Version**: 1.1.0 | **Ratified**: 2026-12-06 | **Last Amended**: 2026-12-06
