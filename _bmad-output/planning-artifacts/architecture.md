---
name: 'Acompaña · Robot bioinspirado'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'API en capas con simulador puro y sin estado en el servidor + cola de trabajos (fuente → semilla jsonb → Postgres → API → SPA)'
scope: 'Generadores de semilla y entregables, backend FastAPI/Celery, frontend Angular y despliegue Swarm del portal (capa B)'
status: final
created: '2026-12-06'
updated: '2026-12-06'
binds: [FR-001..FR-029, SC-001..SC-011]
sources:
  - ../../.specify/memory/constitution.md
  - ../../specs/001-acompana/spec.md
  - ../../specs/001-acompana/plan.md
  - ../../specs/001-acompana/data-model.md
  - ../../specs/001-acompana/contracts/api.md
  - ../../docs/DISENO.md
companions: [prd.md, epics.md]
---

# Architecture Spine — Acompaña · Robot bioinspirado

> La planificación detallada vive en Spec Kit (`specs/001-acompana/`). Este documento fija solo las reglas que mantienen
> coherentes las piezas. Describe el **portal** (capa B); la propuesta académica (capa A) son solo textos y figuras.

## Design Paradigm

```mermaid
flowchart LR
  CON[../fuente/contenido.py · textos] --> SEM[scripts/generar_semilla.py]
  CON --> DOC[../fuente/construir.py → .docx / .pdf + 5 figuras]
  SEM -->|003_contenido.sql · una fila jsonb| PG[(Supabase maestría · Acompana_*)]
  SEM -->|contenido.json| TST[pruebas · servidor local]
  DOC --> ENT[scripts/preparar_entregables.py → entregables/ + catálogo SHA-256]
  USR[Navegador · guarda la memoria del robot] -->|HTTPS| TR[Traefik v3]
  TR -->|Host| WEB[web · nginx :8080 · Angular]
  TR -->|Host + /api| API[api · FastAPI :8000]
  API -->|acompana_app, RLS| PG
  API -->|simulador.py · función pura| API
  API -->|encola| RD[(acompana_redis)]
  RD --> WK[worker · Celery]
  WK --> PG
  WK --> VOL[(volumen paquetes)]
  API --> VOL
```

Capas del backend: `main.py` (HTTP, validación Pydantic) → `simulador.py` (función pura) / `entrenamiento.py` (usa el
simulador) / `modelo.py` (constantes y ejemplos) / `cumplimiento.py` → `consultas.py` (SQL) → `db.py`. `simulador.py` y
`entrenamiento.py` no tocan la base ni la red.

## Invariants & Rules

### AD-1 — `fuente/` es la única fuente de textos [ADOPTED]
- **Binds:** FR-001, SC-001
- **Prevents:** que el portal y el .pdf digan cosas distintas.
- **Rule:** el contenido entra solo por `scripts/generar_semilla.py` desde `contenido.py`; el frontend no contiene texto
  académico. El desglose del enunciado y el aviso del reparto viven en el generador y viajan con el contenido.

### AD-2 — Cumplimiento medido, nunca marcado a mano [ADOPTED]
- **Binds:** FR-008, FR-009, FR-010, SC-002
- **Prevents:** una lista de verificación que dice «cumple» sin haber leído el documento.
- **Rule:** `cumplimiento.py` busca el texto del contenido en `word/document.xml` del .docx entregado y lee del documento las
  páginas (PDF con `pypdf`), la fuente, el tamaño y el interlineado del estilo Normal y las imágenes; cada requisito trae su
  evidencia y su ruta. `test_cumplimiento.py` comprueba que un texto ausente se detecta.

### AD-3 — Dos capas separadas; la ampliación no sustituye [ADOPTED]
- **Binds:** FR-007, FR-029
- **Prevents:** presentar el simulador como parte del documento.
- **Rule:** ids de capa A (pasos del enunciado, secciones 2.1–2.4, figuras 1–5) solo en datos; ids de capa B (`US`, `FR`, `T`,
  épicas) solo en artefactos de planificación. El simulador, el entrenamiento y la verificación llevan el rótulo «Ampliación del
  portal» y se aclara que los medicamentos A y B y los perfiles son ejemplos.

### AD-4 — Un motor para todo el simulador [ADOPTED]
- **Binds:** FR-011–FR-016, FR-019, FR-021
- **Prevents:** que el ciclo, el refuerzo y el entrenamiento decidan distinto.
- **Rule:** `/simulador/paso`, `/simulador/refuerzo` y `entrenamiento.entrenar()` usan las mismas funciones de `simulador.py`
  (`opciones`, `metas`, `simular`, `aplicar_refuerzo`); los parámetros salen de las constantes del módulo y se publican en
  `/api/modelo`. `simulador.py` no usa `random`, reloj ni red.

### AD-5 — El servidor no guarda el estado del robot [ADOPTED]
- **Binds:** FR-017, SC-003
- **Prevents:** cuentas, cookies de servidor y datos de visitantes.
- **Rule:** la memoria (valores por situación, visitas y bitácora de 50 sucesos) viaja en el cuerpo de cada petición y se
  devuelve actualizada; el navegador la guarda. `aplicar_refuerzo` no muta la entrada. Hasta 200 situaciones y 50 sucesos por
  petición; el tamaño del cuerpo frente al límite de Traefik es un riesgo abierto (research R10).

### AD-6 — Aislamiento de datos [ADOPTED]
- **Binds:** FR-025, SC-007
- **Rule:** tablas `public."Acompana_{tabla}"`; RLS habilitado y forzado; `anon`/`authenticated` sin privilegios; única política
  para `acompana_app`; la API solo lee contenido y catálogo y solo escribe en `entrenamientos` y `paquetes`. DSN en el secreto
  `acompana_db_dsn_v1`.

### AD-7 — Trabajo pesado fuera de la API [ADOPTED]
- **Binds:** FR-020, FR-023, SC-006
- **Rule:** el entrenamiento y el ZIP solo como tareas Celery (`acompana.entrenar_marcador`, `acompana.generar_entregable`). La
  API inserta la fila, encola con el mismo id y responde 202; la fila en Postgres es la fuente del estado. El ciclo y el refuerzo
  del simulador son cálculo inmediato, sin cola.

### AD-8 — Seguridad en el borde [ADOPTED]
- **Binds:** FR-025, FR-029
- **Rule:** HSTS, cabeceras de la API, límite de tasa (20/s ráfaga 60; `POST` 60/min ráfaga 10) y de cuerpo (65 536 bytes) como
  middlewares de Traefik; CSP y demás cabeceras del SPA en nginx; la API valida rangos, vocabularios y la cabecera
  `X-Requested-With: portal-acompana`. Descargas solo de rutas del catálogo. Sin `/docs`. Contenedores sin root.

### AD-9 — Despliegue por sha y por otra persona [ADOPTED]
- **Binds:** SC-008
- **Rule:** imágenes `:{sha corto}` (sufijo `-dirty` si hay cambios sin confirmar); solo `deploy/deploy.sh` despliega y verifica;
  el stack nunca usa `:latest`. El despliegue está **pendiente**: lo hará otra persona cuando exista el DNS.

### AD-10 — Redis con nombre de servicio completo [ADOPTED]
- **Binds:** FR-020, FR-023, FR-028
- **Prevents:** que la API o el worker hablen con el Redis de otro stack.
- **Rule:** se direcciona como `acompana_redis`; en `iagenteknet` el nombre corto `redis` resuelve al servicio de otro stack.

### AD-11 — Movimiento nativo y figuras del mismo origen [ADOPTED]
- **Binds:** FR-003, FR-004, FR-027, SC-009
- **Rule:** View Transitions (`withViewTransitions()`) y CSS propio, sin biblioteca de animación; todo se anula con
  `prefers-reduced-motion: reduce` (`sinMovimiento()`). Las cinco figuras del documento se sirven desde `/figuras/` del mismo
  origen; nginx permite `frame-ancestors 'self'` únicamente ahí. Los esquemas del simulador son SVG propios con descripción
  textual.

```mermaid
flowchart TD
  paginas --> componentes
  paginas --> core
  componentes --> core
  main --> simulador
  main --> modelo
  main --> cumplimiento
  main --> consultas
  modelo --> entrenamiento
  modelo --> simulador
  entrenamiento --> simulador
  tareas --> entrenamiento
  tareas --> consultas
  cumplimiento --> consultas
  consultas --> db
```

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | Español, `snake_case` en Python y SQL, un archivo `.ts` por página o componente; tablas `Acompana_{plural}` |
| Claves del simulador | `accion` ∈ `insistir`, `esperar`, `avisar` (más `recargar`, `reposo`, `paro` como acciones del robot); `resultado` ∈ `acepto`, `se_nego`, `se_altero`; franjas `manana`, `tarde`, `noche` |
| Situación | `medicamento|franja|estado de ánimo`; estado `neutra` o `{polaridad}_{baja|media|alta}` |
| Valores | `float` en JSON; el frontend formatea con `core/formato.ts` (miles con espacio, coma decimal) |
| Errores | `{"detail": "{mensaje en español}"}` + código HTTP; Pydantic devuelve `{"detail": [ … ]}` con 422; la UI lo muestra o lo traduce (413, 429, 503) |
| Estados de trabajos | `pendiente` → `completada` \| `error` |
| Ampliaciones | rótulo «ampliación del portal» en la UI |
| Frontend | standalone, signals, `httpResource`; `estado.ts` para carga/vacío/error; memoria del robot en el navegador (`core/memoria.ts`) |
| Configuración | DSN en `/run/secrets/acompana_db_dsn` (`DATABASE_URL_FILE`); en local `DATABASE_URL`, `REDIS_URL`, `REDIS_RESULT_URL`, `ENTREGABLES_DIR`, `PAQUETES_DIR`, `CORS_ORIGINS` |

## Stack

| Name | Version |
| --- | --- |
| Python | 3.11 |
| FastAPI + Uvicorn | 0.141 + 0.54 |
| psycopg | 3.x (con `psycopg_pool`) |
| pypdf | ≥ 5 |
| Celery | 5.6 |
| Redis | 7 |
| PostgreSQL (Supabase maestría) | 15 |
| Angular | 22.2 |
| Tailwind CSS | 4.3 |
| Traefik | v3 |
| Docker Swarm | nodo único iaGentek |

## Structural Seed

```text
dev/                       # repo github.com/azulls1/acompana, dentro de «Actividad 2 grupal/»
  fuente/             # copia de ../fuente (contenido.py) + contenido.json generado
  backend/app/        # main, config, db, consultas, simulador, entrenamiento, modelo, cumplimiento, celery_app, tareas
  backend/tests/      # conftest, test_simulador, test_entrenamiento, test_cumplimiento, test_api
  frontend/src/app/   # paginas/ (11 rutas), componentes/, core/ (modelos, datos, formato, memoria, etapas, movimiento)
  db/migraciones/     # 001_esquema.sql, 002_seguridad.sql, 003_contenido.sql (generada)
  scripts/            # generar_semilla.py, preparar_entregables.py, servidor_local.py
  deploy/             # stack.yml, deploy.sh, .env.deploy.ejemplo
  entregables/        # versión de entrega (generada), se hornea en la imagen del backend
  docs/               # DISENO.md, figuras/ (las cinco figuras del documento)
  specs/              # Spec Kit (capa B)
  _bmad-output/       # BMad (capa B)
```

```mermaid
flowchart LR
  subgraph stack["Stack Swarm acompana (pendiente de desplegar)"]
    web --- api --- worker --- redis[acompana_redis]
  end
  api -. supabase_maestria_internal .- SUPA[(supabase-maestria_db)]
  worker -. supabase_maestria_internal .- SUPA
  web --- NET{{"iagenteknet · Traefik"}}
  api --- NET
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Problema, equipo, funciones, unificado y referencias (FR-001–FR-004, FR-006) | `consultas.py`, `/contenido`, `paginas/problema.ts`, `equipo.ts`, `funcion.ts`, `unificado.ts` | AD-1, AD-11 |
| Resumen y cumplimiento (FR-008–FR-010) | `cumplimiento.py` (pypdf), `/cumplimiento`, `paginas/resumen.ts` | AD-2 |
| Modelo de alto nivel (FR-005, FR-018) | `modelo.py`, `/modelo`, `esquema-objetos.ts` | AD-3, AD-4 |
| Simulador (FR-011–FR-017) | `simulador.py`, `EscenarioIn` y `MemoriaIn` en `main.py`, `/simulador/paso`, `/simulador/refuerzo`, `paginas/simulador.ts`, `core/memoria.ts` | AD-3, AD-4, AD-5 |
| Entrenamiento (FR-019–FR-021) | `entrenamiento.py`, `tareas.py`, `/simulador/entrenamiento`, `grafica-entrenamiento.ts` | AD-3, AD-4, AD-7, AD-10 |
| Descargas (FR-022, FR-023) | `scripts/preparar_entregables.py`, `/entregables`, `tareas.py`, volumen | AD-7, AD-8 |
| Seguridad (FR-025, SC-007) | `002_seguridad.sql`, `main.py`, labels Traefik, `frontend/seguridad-headers*.conf` | AD-6, AD-8 |
| Despliegue (SC-008) | `deploy/` | AD-9, AD-10 |
| Desarrollo local | `scripts/servidor_local.py`, `frontend/proxy.local.json` | AD-4 |

## Deferred

- Autenticación y edición en línea: no hay escrituras de contenido; se reabre solo si el portal se vuelve multi-actividad.
- Guardar la memoria del robot en el servidor: exigiría identificar al visitante y guardar sus datos; el navegador basta.
- Modelos de visión, voz o lenguaje reales: violan el principio III (sin llaves ni servicios de pago).
- Caché de lecturas: una fila y < 100 ms; no hace falta.
- Observabilidad más allá de `/health` y logs de Swarm: uso de demostración.
- Tamaño de la memoria frente al límite de cuerpo de Traefik: decisión abierta (research R10).
