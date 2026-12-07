---

description: "Lista de tareas — Portal Acompaña · Robot bioinspirado"
---

# Tasks: Portal Acompaña · Robot bioinspirado

**Input**: `specs/001-acompana/` (plan, spec, research, data-model, contracts)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md

**Tests**: pruebas del backend con `pytest` (`test_simulador.py`, `test_entrenamiento.py`, `test_cumplimiento.py`, `test_api.py`),
`ng build`, revisión con el servidor local; el contenido y el formato se comprueban además en `/api/cumplimiento`.

**Organization**: por historia de usuario del **portal** (US1–US6). Estas tareas son de la capa B; no confundir con los pasos
del enunciado ni con las funciones cognitivas (capa A), que son contenido.

**Regla de marcado**: una tarea se marca `[x]` solo si su archivo existe en el repositorio (comprobado con `ls`/`grep`); lo que
falta queda `[ ]` y rotulado como **pendiente**. Las tareas de despliegue y de calidad se cierran solo con evidencia fechada: el
portal está en vivo en `https://acompana.iagentek.com.mx` desde el 6-dic-2026 y la suite está en 228 pruebas (194 al desplegar).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ir en paralelo (archivos distintos, sin dependencias)
- **[Story]**: historia del portal (US1…US6)

## Path Conventions

`backend/app/`, `backend/tests/`, `frontend/src/app/{paginas,componentes,core}/` (un archivo `.ts` por página o componente),
`fuente/`, `db/migraciones/`, `scripts/`, `deploy/`.

---

## Phase 1: Setup

- [x] T001 Preparar el repositorio en `dev/` (remoto previsto `github.com/azulls1/acompana`, rama `main`) con `.gitignore` y `.dockerignore` (`.venv/`, `node_modules/`, `dist/`, `.env.deploy`, `.paquetes_local/`)
- [x] T002 Preparar el desarrollo guiado por especificaciones (Spec Kit: `.specify/`, constitución → spec → plan → tareas) y el método BMad de planeación ágil (`_bmad-output/`: brief, PRD, arquitectura, épicas, estado del sprint)
- [x] T003 Redactar `docs/DISENO.md` como documento de diseño de referencia
- [x] T004 [P] Esqueleto de `backend/` (FastAPI, `backend/requirements.txt` con pypdf, `backend/requirements-dev.txt`, `backend/Dockerfile` único para api y worker con usuario 10001)
- [x] T005 [P] Esqueleto de `frontend/` (Angular 22 standalone, Tailwind 4, `frontend/nginx.conf` sin privilegios en :8080, `frontend/Dockerfile` node:24 → nginx-unprivileged:1.29)
- [x] T006 [P] Forest DS en `frontend/src/forest/` y tokens (colores, Sora / DM Sans / JetBrains Mono) en `frontend/src/styles.css`

---

## Phase 2: Foundational

**CRITICAL**: ninguna historia empieza antes de terminar esta fase.

- [x] T007 `db/migraciones/001_esquema.sql`: 4 tablas `Acompana_*` (contenido de una fila, entrenamientos, entregables, paquetes) e índice por fecha (data-model.md)
- [x] T008 `db/migraciones/002_seguridad.sql`: rol `acompana_app`, RLS habilitado y forzado, revocar `anon`/`authenticated`, una política por tabla, grants en tablas y secuencias
- [x] T009 `scripts/generar_semilla.py`: sincroniza `../fuente/contenido.py` a `fuente/`, copia las cinco figuras a `docs/figuras/`, agrega el desglose del enunciado y el aviso del reparto, y genera `db/migraciones/003_contenido.sql` (una transacción, `on conflict do update`) y `fuente/contenido.json`
- [x] T010 [P] `backend/app/config.py` (DSN desde `DATABASE_URL` o `/run/secrets/acompana_db_dsn`; Redis, carpetas y CORS desde el entorno) y `backend/app/db.py` (pool psycopg 3)
- [x] T011 [P] `backend/app/main.py`: CORS (`GET`, `POST`; cabeceras `content-type`, `x-requested-with`), dependencia `desde_el_portal` (`X-Requested-With: portal-acompana` → 403), errores `{"detail": …}` en español, sin `/docs` ni `/openapi.json`
- [x] T012 [P] `backend/app/celery_app.py`: Celery 5.6 + Redis (db 0 broker, db 1 resultados), JSON, `acks_late`, prefetch 1, `time_limit=60`
- [x] T013 `GET /api/health` con db y redis; 503 «degradado» si falta alguno (FR-028)
- [x] T014 [P] `frontend/src/app/core/modelos.ts` (tipos del contrato) y `core/formato.ts` (espacio de miles y coma decimal)
- [x] T015 [P] `frontend/src/app/app.config.ts`: interceptor de la cabecera `portal-acompana`, `withComponentInputBinding`, `withViewTransitions` y recarga única si falta un *chunk* de un despliegue anterior
- [x] T016 [P] `componentes/estado.ts` (carga, vacío, error con reintento), `encabezado.ts`, `icono.ts` (trazos propios, sin librería) y `kpi.ts` (FR-026)
- [x] T017 Shell del portal (`app.ts`, `app.html`, `app.routes.ts`): barra lateral con las 11 rutas, insignia de cumplimiento calculada, `lang="es-MX"`, «Saltar al contenido», menú móvil y pie con el repositorio

**Checkpoint**: base cargada, API en pie, shell navegable.

---

## Phase 3: User Story 1 — Recorrer la propuesta (P1) (MVP)

**Goal**: los siete pasos del enunciado con el texto exacto del documento. **Independent Test**: comparación con el .pdf y con `entregables/figuras/`.

- [x] T018 [US1] `backend/app/consultas.py` (SQL de contenido, entrenamientos, entregables y paquetes) y `GET /api/contenido` (FR-001)
- [x] T019 [P] [US1] `backend/tests/test_api.py` y `backend/tests/conftest.py`: el contenido servido es el de `fuente/contenido.json`, cabecera obligatoria, validaciones y documentación apagada
- [x] T020 [P] [US1] `paginas/problema.ts` y `paginas/equipo.ts`: planteamiento, tabla 1, integrantes con su función, titular resaltado y aviso del reparto (FR-002)
- [x] T021 [P] [US1] `paginas/funcion.ts` (rutas `funcion/:clave`, una por función): modelo, algoritmo, tecnologías, cinco pasos natural y artificial en correspondencia, reflejo en la motora y figura 1 a 4 (FR-003)
- [x] T022 [P] [US1] `paginas/unificado.ts`: figura 5 y dos párrafos de integración (FR-004)
- [x] T023 [US1] `paginas/conclusion.ts` y `paginas/referencias.ts`: conclusión y las referencias APA sin reordenar (diez al inicio; once desde la corrección del 6-dic-2026, con cursivas y DOI) (FR-006)
- [x] T024 [US1] Verificar que el contenido servido es el de `contenido.py` y que su texto está en el .docx (SC-001, comprobación F3)

**Checkpoint**: pasos 1 a 7 revisables en el portal.

---

## Phase 4: User Story 2 — Verificar el cumplimiento (P1)

**Goal**: enunciado comprobado contra el contenido y el documento. **Independent Test**: un texto ausente pasa a rojo.

- [x] T025 [US2] `backend/app/cumplimiento.py`: 17 comprobaciones (P1–P7, S1–S4, F1–F6); lectura del .docx (texto por párrafo, tipografía, tamaño e interlineado efectivos, imágenes) y del PDF con `pypdf` (páginas y fuentes) (FR-008, FR-009)
- [x] T026 [P] [US2] `backend/tests/test_cumplimiento.py`: todos los requisitos cumplen, el formato se lee del documento y un texto ausente se detecta
- [x] T027 [US2] Ruta `GET /api/cumplimiento` (404 si el contenido no está cargado)
- [x] T028 [P] [US2] `componentes/revelar.ts` (aparición al desplazar) y conteo animado en `kpi.ts`, ambos inactivos con movimiento reducido
- [x] T029 [US2] `paginas/resumen.ts`: título, equipo, contador de cumplimiento y mapa de los siete pasos hacia sus páginas
- [x] T030 [US2] `paginas/cumplimiento.ts`: comprobaciones agrupadas (Los 7 pasos · Suma puntos · Formato) con evidencia y enlace
- [x] T031 [US2] Verificar `/api/cumplimiento`: 17 de 17 en verde (F6 como aviso informativo), F1 = 5 páginas, F2 = cuerpo en Calibri 12 con interlineado 1,5 medido en el .docx (SC-002)

**Checkpoint**: SC-001 y SC-002 verificables.

---

## Phase 5: User Story 3 — Explorar el modelo de alto nivel (P2)

- [x] T032 [US3] `backend/app/modelo.py` (cinco objetos, seis relaciones, parámetros, vocabulario, perfiles y ocho escenarios de ejemplo) y `GET /api/modelo` (FR-018)
- [x] T033 [P] [US3] Prueba `test_modelo_expone_objetos_y_parametros` y `test_los_escenarios_de_ejemplo_producen_lo_que_dicen` en `backend/tests/test_api.py`
- [x] T034 [US3] `paginas/modelo.ts` y `componentes/esquema-objetos.ts`: objetos, variables, relaciones con cardinalidad y parámetros leídos de `/api/modelo` (FR-005)

---

## Phase 6: User Story 4 — Probar el agente en el simulador (P2)

**Goal**: el recorrido del agente y el refuerzo del marcador, rotulados como ampliación. **Independent Test**: «insistir → aceptó» da Q = 0,51.

- [x] T035 [US4] `backend/app/simulador.py`: `Escenario` validado, situación, sesgo innato, opciones ordenadas con veto, metas y atajos (reflejo y malestar intenso), `simular()` con rastro (FR-011–FR-015)
- [x] T036 [P] [US4] `backend/tests/test_simulador.py`: orden por el marcador, veto de envase, reflejo, malestar, batería, regla Q + α(r − Q), inmutabilidad de la memoria y determinismo
- [x] T037 [US4] `aplicar_refuerzo()` en `backend/app/simulador.py`: α = 0,3, recompensas, costos, bitácora de 50 sucesos y fórmula desarrollada (FR-016)
- [x] T038 [US4] Modelos `EscenarioIn`, `MemoriaIn`, `PeticionPaso` y `PeticionRefuerzo` y rutas `POST /api/simulador/paso` y `/api/simulador/refuerzo` en `backend/app/main.py`, sin estado en el servidor (FR-017)
- [x] T039 [P] [US4] `componentes/panel-escenario.ts` y `componentes/segmentado.ts`: controles del escenario con los mismos rangos de la API y escenarios de ejemplo
- [x] T040 [P] [US4] `componentes/etapas.ts`, `componentes/pizarra.ts`, `componentes/marcador.ts` y `componentes/metas.ts`: recorrido, pizarra, opciones y metas
- [x] T041 [P] [US4] `componentes/refuerzo.ts`, `componentes/memoria-robot.ts` y `core/memoria.ts`: botones de resultado, fórmula y memoria guardada en el navegador con «Olvidar»
- [x] T042 [US4] `paginas/simulador.ts` sección 1: escenario con antirrebote, recorrido, refuerzo y mensajes de error en español (429, sin conexión y el detalle de la API) (FR-007, T064)

---

## Phase 7: User Story 5 — Entrenar el marcador somático (P2)

**Goal**: refuerzo con una persona simulada, asíncrono. **Independent Test**: misma semilla → misma curva.

- [x] T043 [US5] `backend/app/entrenamiento.py`: tres perfiles, ε-codicioso con `random.Random(semilla)`, curva por bloques de 10, `preferida` y `aprendio` (FR-019, FR-021)
- [x] T044 [P] [US5] `backend/tests/test_entrenamiento.py`: misma semilla, opción óptima por perfil, mejora de la aceptación y acercamiento a la recompensa esperada
- [x] T045 [US5] Tarea `acompana.entrenar_marcador` en `backend/app/tareas.py` (completa o falla la fila con mensaje genérico, purga a 200) y consultas de entrenamientos en `backend/app/consultas.py` (FR-020)
- [x] T046 [US5] Rutas `POST /api/simulador/entrenamiento` (202; 403, 422, 503) y `GET /api/simulador/entrenamiento/{eid}` en `backend/app/main.py`
- [x] T047 [P] [US5] `componentes/grafica-entrenamiento.ts`: curva de aceptación y valores por opción en SVG con descripción textual
- [x] T048 [US5] `componentes/entrenamiento.ts` y sección 2 de `paginas/simulador.ts`: controles con los mismos rangos, sondeo (tope 60 s), comparación con lo esperado y mensajes 429/503
- [x] T049 [US5] SC-006 medido de punta a punta en vivo el 6-dic-2026: 200 episodios completados y mostrados en 1329 ms (< 3 s) con el sondeo

**Checkpoint**: simulador y entrenamiento completos.

---

## Phase 8: User Story 6 — Descargar la versión de entrega (P3)

- [x] T050 [US6] `scripts/preparar_entregables.py`: copia el .docx y el .pdf de entrega de `../entregable/` (nunca la versión de revisión), arma el ZIP determinista con LEEME, copia las cinco figuras y escribe `db/catalogo_entregables.sql` con SHA-256
- [x] T051 [US6] Rutas `GET /api/entregables` (catálogo, total, entrega con contenido leído del ZIP y LEEME, último paquete, recientes) y `GET /api/entregables/archivo?ruta=…[&ver=1]` (solo rutas registradas y dentro de la carpeta) (FR-022)
- [x] T052 [US6] Tarea `acompana.generar_entregable` en `backend/app/tareas.py` (ZIP + `MANIFIESTO_SHA256.txt`, conserva 3, purga huérfanos) y rutas `POST /api/entregables/generar`, `GET /api/entregables/paquete/{id}` y `/descargar` (404, 410) (FR-023)
- [x] T053 [US6] `paginas/descargas.ts` con KPI, entrega, catálogo filtrable y paginado (`componentes/paginador.ts`) y botón «Generar ZIP»

---

## Phase 9: Polish & Cross-Cutting Concerns

- [x] T054 `deploy/stack.yml`: servicios `web`, `api`, `worker`, `redis` (direccionado como `acompana_redis`), redes `interna`, `iagenteknet` y `supabase_maestria_internal`, secreto `acompana_db_dsn_v1`, volumen `paquetes`, límites de memoria y CPU, *healthcheck* del worker con `celery inspect ping` (desplegado el 6-dic-2026: 4 servicios 1/1)
- [x] T055 Labels Traefik en `deploy/stack.yml`: routers web (10), api (100) y api-escritura (110), middlewares `acompana-hsts`, `-cabeceras-api`, `-limite` (20/s, ráfaga 60), `-limite-escritura` (60/min, ráfaga 10) y `-cuerpo` (65 536 bytes, R10) (R9)
- [x] T056 `deploy/deploy.sh` y `deploy/.env.deploy.ejemplo`: semilla y entregables, rsync, migraciones (seguridad al final), contraseña generada en el servidor, build `:{sha}`, secreto, stack deploy, imagen forzada y verificación (ejecutado el 6-dic-2026, TAG `70633de25718`, salida 0)
- [x] T057 `scripts/servidor_local.py` y `frontend/proxy.local.json`: la misma API sin Postgres ni Redis para revisar el portal en local
- [x] T058 [P] Revisión de teclado, foco, contraste y movimiento reducido en las 14 rutas, y a 360, 640, 768 y 1440 px (FR-027, SC-009): recorrido e2e 12 de 12 en OK, contraste calculado en `test_diseno.py`; evidencia en `checklists/accesibilidad-2026-12-06.md`. Excepciones: foco de 1 a 2 px en las figuras incrustadas y sin prueba con lector de pantalla
- [x] T059 `quickstart.md` ejecutado de punta a punta el 6-dic-2026 con `bash scripts/verificar.sh --e2e` (pytest 228, `ng build`, guardián, pruebas de node, `bash -n`, menciones y recorrido con servidor local: todo en OK) y `sprint-status.yaml` marcado
- [x] T060 `_bmad-output/implementation-artifacts/sprint-status.yaml` al día con las tareas cerradas de este archivo

---

## Phase 10: Pendientes abiertos

- [x] T061 Límite de cuerpo de Traefik subido a 65 536 bytes en `deploy/stack.yml` (research R10) y prueba de contrato `test_una_memoria_llena_cabe_en_el_limite_de_cuerpo_de_traefik` en `backend/tests/test_api.py`
- [x] T062 `cumplimiento.py` ya no falla sin el .docx (S2) y `test_sin_el_docx_no_falla_y_marca_los_requisitos_como_no_cumplidos` borra el documento (research R11)
- [x] T063 Desplegado en el VPS con `deploy/deploy.sh` el 6-dic-2026 (TAG `70633de25718`): réplicas 1/1 en los 4 servicios, `/api/health` 200 en `ok`, TLS válido, `X-Robots-Tag` presente y la 404 nueva servida (SC-008). SC-007: comprobado por privilegios de la base (`Acompana_*` sin permisos para `anon`, `authenticated`, `service_role` ni `PUBLIC`); la llamada REST con la llave `anon` queda **pendiente** de ejecutar con esa llave

- [x] T064 Rótulo «Ampliación del portal» en `paginas/simulador.ts`, `paginas/modelo.ts` y `paginas/cumplimiento.ts` y mensaje en español para el 413 en `paginas/simulador.ts` (FR-007, US3 escenario 1, US4 escenarios 7 y 9)

> Fuera de esta lista y todavía **no hecho**: la llamada REST con la llave `anon` de Supabase (SC-007) y una prueba con lector de
> pantalla real.

---

## Phase 11: Base de proyectos nuevos (6-dic-2026)

Cada tarea se cierra con su archivo y su prueba; el commit está en `git log` (un commit por módulo).

- [x] T065 Reproducibilidad: `.specify/init-options.json` y `_bmad/_config/manifest.yaml` versionados y `docs/METODO.md` con los comandos de restauración de Spec Kit 1.2.2 y BMad 6.12.4 (`test_base_nueva.py`)
- [x] T066 `AGENTS.md` y `PRODUCT.md`, enlazados desde la constitución 1.1.0 (`.specify/memory/constitution.md`)
- [x] T067 Base y Celery: revocaciones a `PUBLIC` y `service_role`, límites del rol, `keepalives` y `prepare_threshold=None` en el pool, `acks_late`, `reject_on_worker_lost`, límite blando (45 s) y duro (60 s) y `visibility_timeout` mayor al límite duro (`db/migraciones/002_seguridad.sql`, `backend/app/db.py`, `backend/app/celery_app.py`)
- [x] T068 Traefik con `traefik.swarm.network=iagenteknet` (v3.7.16 del VPS, proveedor Swarm), `X-Robots-Tag: noindex, nofollow` y `50x.html` estático en nginx (`deploy/stack.yml`, `frontend/*.conf`, `frontend/50x.html`)
- [x] T069 Página 404 con la URL pedida (`paginas/no-encontrada.ts`), estado vacío con acción, simulador con carga inicial separada de la actualización y error junto al último resultado, y reintentos acotados de 429 y 503 en lecturas (`core/reintentos.ts`, `pruebas/reintentos.test.mjs`)
- [x] T070 Maestro de estilos en `styles.css`, paleta de fábrica apagada (`@theme static`, `--color-*: initial`), fichas en vez de hex, guardián de estilo con topes en 0 (`herramientas/revisa-estilo-global.mjs`) y contraste calculado (`backend/tests/test_diseno.py`); `docs/DISENO.md` §10 con fichas
- [x] T071 Foco de 3 px y recorrido e2e (`scripts/e2e.mjs`, 12 comprobaciones); tabla WCAG 2.2 AA en `docs/DISENO.md` §10.9 y registro `checklists/accesibilidad-2026-12-06.md`
- [x] T072 `scripts/verificar.sh` (tabla OK/FALLA, `--e2e` opcional), `.github/workflows/ci.yml` (pruebas, build, guardián, secretos en todo el historial con Betterleaks fijado, auditoría de dependencias), `.githooks/pre-commit` y el perfil Forest de diagramas en la raíz
- [x] T073 Corrección: los recursos HTTP ya no lanzan al leer su valor en error (`sinLanzar` en `core/datos.ts`): la página muestra el error con «Reintentar» en vez de quedarse en «Cargando…»
- [x] T074 Despliegue del 6-dic-2026 y comprobación en vivo (`/api/health` 200, 404 nueva, `X-Robots-Tag`, SC-006 en 1329 ms)

---

## Dependencies & Execution Order

- Setup (1) → Foundational (2) → US1 y US2 (P1) → US3 → US4 → US5 (usa el simulador y el worker) → US6 → Polish → Pendientes → Base de proyectos nuevos.
- US2 depende de US1 (el cumplimiento usa `consultas.contenido()` y el contenido servido).
- US3 depende de US4 y US5 solo en el contenido de `/api/modelo` (`modelo.py` importa `simulador` y `entrenamiento`).
- US4 y US5 comparten `paginas/simulador.ts`; US5 depende de T012 (Celery) y de T035–T037 (simulador y refuerzo).
- US6 depende de T012 y de T050 (catálogo).
- Dentro de cada historia: motor → prueba → ruta → componentes [P] → página.

## Parallel Example: User Story 4

```bash
Task: "Componentes componentes/panel-escenario.ts y segmentado.ts"
Task: "Componentes componentes/etapas.ts, pizarra.ts, marcador.ts y metas.ts"
Task: "Pruebas backend/tests/test_simulador.py"
```

## Implementation Strategy

MVP = Fases 1–4 (la propuesta + cumplimiento): basta para que la profesora revise el trabajo. Después, incrementos US3 → US4/US5 →
US6, cada uno confirmable con sus pruebas; el despliegue (T063) se hizo el 6-dic-2026.
