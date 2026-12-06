# Implementation Plan: Portal Acompaña · Robot bioinspirado

**Branch**: `001-acompana` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-acompana/spec.md`

## Summary

Portal de lectura pública que presenta, simula y comprueba la propuesta de un robot doméstico bioinspirado que ayuda a una
persona mayor a tomar sus medicamentos (Equipo 2073 F, IACC). `scripts/generar_semilla.py` convierte `fuente/contenido.py`
(la misma fuente del .docx y el .pdf) en una sola fila jsonb de `Acompana_contenido` (`db/migraciones/003_contenido.sql`).
Una API FastAPI sirve el contenido, comprueba el enunciado contra el documento entregado (14 comprobaciones, con `pypdf` para
leer el PDF) y ejecuta un simulador determinista del agente (percepción → memoria → emoción → selección → motora) cuya
memoria viaja en cada petición, sin estado en el servidor. Un worker Celery (broker Redis) corre el entrenamiento del marcador
somático con una persona simulada y arma el ZIP de entregables. Un frontend Angular 22 + Tailwind 4 con Forest DS muestra 11
rutas. Todo está pensado para Docker Swarm detrás de Traefik en `acompana.iagentek.com.mx`; **desplegado el 6-dic-2026** (TAG
`70633de25718`, los 4 servicios 1/1).

## Technical Context

**Language/Version**: Python 3.11 (API, worker, scripts) · TypeScript 6.0 (Angular 22.2)

**Primary Dependencies**: FastAPI 0.141, Uvicorn 0.54, Pydantic 2, psycopg 3 + `psycopg_pool`, Celery 5.6 con `redis`, `pypdf`
(el simulador y el entrenamiento usan solo la biblioteca estándar) · Angular 22 (standalone, signals, `httpResource`, View
Transitions), Tailwind CSS 4.3

**Storage**: PostgreSQL 15 de Supabase maestría (servicio `supabase-maestria_db`), esquema `public`, prefijo `Acompana_`, rol
`acompana_app`, DSN en el secreto Swarm `acompana_db_dsn_v1`. Redis 7 con AOF cada segundo en un volumen (`maxmemory 64mb`, `noeviction`: no expulsa tareas), solo
broker (db 0) y resultados (db 1) de Celery, direccionado como `acompana_redis` (en la red compartida `iagenteknet` el nombre
corto `redis` resuelve al de otro stack). Volumen `paquetes` compartido entre `api` y `worker` para los ZIP. La memoria del
robot **no** se guarda en el servidor: vive en el navegador.

**Testing**: `pytest` sin base de datos (el contenido sale de `fuente/contenido.json` y los entregables de `dev/entregables/`):
`test_simulador.py` (34 casos: ordenación por el marcador, veto de envase, regla Q + α(r − Q), inmutabilidad de la memoria,
reflejo, malestar intenso, batería, determinismo y vocabulario), `test_entrenamiento.py` (13: semilla, opción óptima por
perfil, mejora de la aceptación, acercamiento a la recompensa esperada), `test_cumplimiento.py` (3: todo cumple, formato leído
del documento, un texto ausente se detecta) y `test_api.py` (18: contenido, modelo, cabecera anti-CSRF, rastro, ciclo de
refuerzo sin estado, validaciones, entrenamiento con Celery inmediato, catálogo, versión de revisión no ofrecida y
documentación apagada) · `ng build` · servidor local sin base (`scripts/servidor_local.py`) y verificación de `/api/health` en
`deploy.sh`.

**Target Platform**: VPS iaGentek (Linux x86-64, Docker Swarm de un nodo), Traefik v3 + Let's Encrypt, red `iagenteknet`
(desplegado el 6-dic-2026).

**Project Type**: web-service + SPA + worker de cola.

**Performance Goals**: un ciclo del simulador y un refuerzo en milisegundos (< 100 ms en la API); un entrenamiento de 200
episodios en milisegundos dentro del worker (< 3 s de punta a punta con el sondeo, SC-006); primera carga del SPA < 2 s en 4G
(SC-010).

**Constraints**: sin autenticación de usuarios; contenido de solo lectura para la app; cuerpo ≤ 65 536 bytes (ver research R10:
la memoria del simulador puede exceder ese límite); `api` y `worker` ≤ 384 MiB y 1 CPU, `web` ≤ 128 MiB, `redis` ≤ 96 MiB; worker
con concurrencia 2 y `task_time_limit` de 60 s; sin llaves ni servicios de pago.

**Scale/Scope**: 4 tablas, una fila de contenido, 11 rutas, 13 rutas de API, uso de demostración (decenas de visitas).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| Dos capas | Capa A solo en `fuente/` y en `Acompana_contenido`; capa B en `specs/` y `_bmad-output/`; simulador, entrenamiento y verificación con rótulo «ampliación del portal» (FR-007) | Cumple |
| I. Fuente única | `generar_semilla.py` importa `contenido.py`; ningún texto académico en el frontend; `cumplimiento.py` compara contenido y .docx | Cumple |
| II. Simulador determinista | `simulador.py` sin `random` ni reloj; parámetros en `/api/modelo`; servidor sin estado; `test_determinista` y `test_refuerzo_no_muta_la_memoria_de_entrada` | Cumple |
| III. Sin llaves ni pago | Solo biblioteca estándar en simulador y entrenamiento; `requirements.txt` sin SDK de terceros | Cumple |
| IV. Seguridad | `002_seguridad.sql` (RLS forzado, revocar `anon`/`authenticated`, una política), secreto Swarm, middlewares Traefik, cabecera `portal-acompana`, contenedores no root, sin `/docs` (`test_docs_interactivas_apagadas`) | Cumple (límite de cuerpo de 65 536 bytes, research R10) |
| V. Accesibilidad / Forest DS | Tokens en `styles.css` (`@theme`) sobre `src/forest/`, `estado.ts`, figuras con `alt`, `sinMovimiento()` | Cumple |
| VI. Español | UI, errores (`{"detail": "…"}`), rutas, tablas, código y documentación | Cumple |
| VII. Simplicidad | 4 servicios; Celery solo para el entrenamiento y el ZIP; el simulador no guarda nada | Cumple |
| VIII. Método y pruebas | Spec Kit + BMad; pruebas del backend antes de confirmar; contrato en `contracts/api.md` | Cumple |
| IX. Despliegue con DNS | `deploy.sh` única vía, imágenes `:{sha}`; desplegado el 6-dic-2026 por esa vía | Cumple |

Re-evaluado tras la Fase 1: sin violaciones; el riesgo R10 se resolvió con la tarea T061 y no exige *Complexity Tracking*.

## Project Structure

### Documentation (this feature)

```text
specs/001-acompana/
├── plan.md              # este archivo
├── research.md          # Fase 0: decisiones R1–R11
├── data-model.md        # Fase 1: 4 tablas Acompana_* y estructuras calculadas
├── quickstart.md        # Fase 1: pruebas, servidor local y despliegue
├── contracts/api.md     # Fase 1: contrato REST /api
├── checklists/requisitos.md
└── tasks.md             # Fase 2: T001–T064
```

### Source Code (repository root)

```text
fuente/
├── contenido.py         # copia sincronizada de ../fuente: encabezado, problema, funciones, unificado, conclusión, referencias
└── contenido.json       # GENERADO por scripts/generar_semilla.py (lo usan las pruebas y el servidor local)

backend/
├── app/
│   ├── main.py          # FastAPI: 13 rutas, CORS, dependencia anti-CSRF desde_el_portal, EscenarioIn, MemoriaIn, peticiones
│   ├── config.py        # DSN desde DATABASE_URL o /run/secrets/acompana_db_dsn (DATABASE_URL_FILE)
│   ├── db.py            # pool psycopg 3 (filas como dict, autocommit)
│   ├── consultas.py     # SQL de contenido, entrenamientos, entregables y paquetes
│   ├── simulador.py     # Escenario, marcador somático, atajos, metas, refuerzo (función pura, sin azar)
│   ├── entrenamiento.py # persona simulada (3 perfiles), ε-codicioso, curva por bloques, semilla fija
│   ├── modelo.py        # cinco objetos, seis relaciones, parámetros y ocho escenarios de ejemplo
│   ├── cumplimiento.py  # 14 comprobaciones contra el contenido y el .docx/.pdf (pypdf)
│   ├── celery_app.py    # Celery + Redis, acks tardíos, prefetch 1, límite de 60 s
│   └── tareas.py        # acompana.entrenar_marcador · acompana.generar_entregable
├── tests/               # conftest.py, test_simulador.py, test_entrenamiento.py, test_cumplimiento.py, test_api.py
├── requirements.txt · requirements-dev.txt
└── Dockerfile           # imagen única para api (uvicorn) y worker (celery); usuario 10001

frontend/
├── src/app/
│   ├── paginas/         # resumen, problema, equipo, funcion (cuatro rutas), unificado, modelo, simulador,
│   │                    # conclusion, referencias, cumplimiento, descargas
│   ├── componentes/     # estado, encabezado, icono, kpi, paginador, revelar, segmentado, panel-escenario, etapas,
│   │                    # pizarra, marcador, metas, refuerzo, memoria-robot, entrenamiento, grafica-entrenamiento,
│   │                    # flujo, esquema-objetos, esquema-unificado
│   ├── core/            # modelos.ts, datos.ts, etapas.ts, formato.ts, memoria.ts (localStorage), movimiento.ts
│   ├── app.routes.ts    # 11 rutas con carga diferida (las cuatro funciones comparten componente)
│   └── app.config.ts    # HttpClient + interceptor X-Requested-With + View Transitions + recarga por versión
├── src/forest/          # Forest Design System
├── src/styles.css       # Tailwind 4 + tokens Forest DS
├── proxy.conf.json      # /api → dominio previsto
├── proxy.local.json     # /api → http://127.0.0.1:8000 (servidor local)
├── nginx.conf, seguridad-headers*.conf
└── Dockerfile           # node:24 → nginx-unprivileged:1.29 en :8080

db/migraciones/
├── 001_esquema.sql      # 4 tablas Acompana_*
├── 002_seguridad.sql    # rol acompana_app, RLS forzado, política, grants (se reaplica al final)
└── 003_contenido.sql    # GENERADO por scripts/generar_semilla.py
db/catalogo_entregables.sql  # GENERADO por scripts/preparar_entregables.py

scripts/
├── generar_semilla.py       # sincroniza ../fuente y genera 003_contenido.sql + contenido.json; copia las 5 figuras a docs/figuras
├── preparar_entregables.py  # entregables/ (docx, pdf, ZIP de entrega con LEEME, 5 figuras) + catálogo SHA-256
└── servidor_local.py        # la misma API sin Postgres ni Redis (consultas en memoria, Celery inmediato)

deploy/
├── stack.yml            # web, api, worker, redis; labels y middlewares Traefik; secreto; volumen
├── deploy.sh            # semilla + entregables, rsync, migraciones, build :{sha}, stack deploy, verificación
└── .env.deploy.ejemplo  # plantilla de los datos del servidor (el real queda fuera del repo)

entregables/             # GENERADO: versión de entrega que se hornea en la imagen del backend
docs/
├── DISENO.md
└── figuras/             # las cinco figuras del documento (funcion_*.png, prototipo_unificado.png)
```

**Structure Decision**: aplicación web (backend + frontend) más fuente, migraciones, generadores y despliegue en carpetas
propias. La fuente académica vive fuera del repo del portal (`../fuente/`), se copia a `dev/fuente/` para que un clon se pueda
reproducir solo y entra a la base únicamente por `scripts/generar_semilla.py`.

## Fases

- **Fase 0** — `research.md`: R1 una fila jsonb, R2 simulador determinista, R3 marcador somático, R4 atajos y batería, R5 memoria
  en la petición, R6 entrenamiento, R7 Celery + Redis, R8 cumplimiento con pypdf, R9 seguridad en el borde y Supabase, R10 tamaño
  de la memoria frente al límite de cuerpo, R11 hallazgos abiertos.
- **Fase 1** — `data-model.md`, `contracts/api.md`, `quickstart.md`.
- **Fase 2** — `tasks.md` por historia de usuario (US1–US6) más plataforma, calidad, despliegue y base de proyectos nuevos.

## Complexity Tracking

Sin violaciones. Riesgo R10 (cuerpo de Traefik frente a la memoria del simulador) resuelto con la tarea T061.
