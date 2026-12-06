<div align="center">

# Acompaña

**Un robot doméstico bioinspirado que ayuda a una persona mayor que vive sola a tomar sus medicamentos, convertido en un portal navegable con un simulador del agente**

![Angular](https://img.shields.io/badge/Angular-22-04202C?logo=angular&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-304040?logo=tailwindcss&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-0.141-5B7065?logo=fastapi&logoColor=white) ![Celery](https://img.shields.io/badge/Celery-5.6-04202C?logo=celery&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-7-304040?logo=redis&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Postgres-5B7065?logo=supabase&logoColor=white) ![Docker Swarm](https://img.shields.io/badge/Docker_Swarm-Traefik-04202C?logo=docker&logoColor=white)

**Dominio previsto:** `https://acompana.iagentek.com.mx` (el DNS todavía no existe: el despliegue se hace después)

*UNIR México · Maestría en Inteligencia Artificial · Inteligencia Artificial y Computación Cognitiva · Actividad 2 grupal*
*Equipo 2073 F · Profesora: Adriana Cervantes Castillo · Diciembre de 2026*

</div>

## En una mirada

| Función cognitiva | Modelo de la neurociencia o la psicología | Integrante (propuesta en revisión) |
|---|---|---|
| Percepción | Marr (1982); Ellis y Young (1992) | Mauricio Alberto Álvarez Aspeitia |
| Motora | Control motor jerárquico con reflejo | César Iván Martínez Pérez |
| Memoria | Atkinson y Shiffrin (1968); Baddeley y Hitch (1974); Baddeley (2000) | Diego Alfonso Nájera Ortiz |
| Emoción | Marcador somático de Damasio (1994); Bechara et al. (2000) | Adonai Samael Hernández Mata |

Las cuatro funciones se integran alrededor de una **memoria de trabajo común** (la pizarra), con dos atajos como en el cerebro (el reflejo de paro y el aviso por malestar intenso) y la batería como motivo homeostático. El modelo de alto nivel trabaja con cinco objetos: Persona, Medicamento, Toma, Situación y Acción.

> El reparto de funciones entre los integrantes es una **propuesta que el equipo todavía revisa**. El portal lo dice en la página del equipo.

## Contenido

- [Qué es](#qué-es)
- [Recorrido por el portal](#recorrido-por-el-portal)
- [El simulador del agente](#el-simulador-del-agente)
- [Cómo cubre el enunciado](#cómo-cubre-el-enunciado)
- [Arquitectura](#arquitectura)
- [Metodología](#metodología)
- [Validación](#validación)
- [Entregables](#entregables)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Reproducir](#reproducir)

## Qué es

El documento de la actividad (5 páginas, Calibri 12, interlineado 1,5) describe un prototipo de IA bioinspirado: **Acompaña** reconoce a la persona y sus medicamentos, le acerca la dosis correcta a la hora indicada, recuerda lo que ya ocurrió y adapta su trato al estado de ánimo; si algo no va bien, avisa a un familiar.

Este repositorio es el **portal** de esa propuesta y mantiene dos capas separadas:

| Capa | Qué es | Fuente |
|---|---|---|
| **A. La propuesta académica** | Problema, funciones, modelos, algoritmos, integración, conclusión y referencias APA | `fuente/contenido.py` (el mismo archivo que genera el .docx y el .pdf entregados) |
| **B. El portal** | La aplicación que lo presenta, lo verifica y le agrega un simulador | Este repositorio |

El portal **no reescribe** el texto del documento: lo recibe de la base de datos, que se carga con `scripts/generar_semilla.py` desde `fuente/contenido.py`. El simulador, el entrenamiento y la verificación de cumplimiento son **ampliaciones del portal** y se rotulan así.

## Recorrido por el portal

| Ruta | Qué muestra |
|---|---|
| `/resumen` | Portada, cifras clave, las cuatro funciones y la conclusión |
| `/problema` | El problema real elegido, las funciones computacionales que necesita el agente y la tabla 1 |
| `/equipo` | Los cuatro integrantes, su función cognitiva y el aviso de que el reparto está en revisión |
| `/funcion/percepcion`, `/funcion/motora`, `/funcion/memoria`, `/funcion/emocion` | Una página por función: modelo natural, transferencia al algoritmo, tecnologías de IA y su figura (modelo natural arriba, algoritmo del robot abajo) |
| `/unificado` | El diagrama unificado con la memoria de trabajo como pizarra y los dos atajos |
| `/modelo` | El modelo de objetos (Persona, Medicamento, Toma, Situación, Acción), sus relaciones y todos los parámetros del simulador |
| `/simulador` | El simulador del agente (ver abajo) |
| `/conclusion` y `/referencias` | La conclusión y las diez referencias en APA |
| `/cumplimiento` | Los requisitos del enunciado comprobados contra el .docx y el .pdf entregados |
| `/descargas` | La versión de entrega (.docx, .pdf y paquete ZIP con LEEME) y las figuras, con su huella SHA-256 |

## El simulador del agente

Es **determinista y local**: no usa servicios de pago ni llaves, y el servidor no guarda estado (la memoria del robot viaja en cada petición y el navegador la guarda). Sigue lo que describe el documento:

```
percepción → memoria de trabajo (pizarra) → emoción (marcador somático) → selección de la acción → función motora
```

**Escenario que se elige:** hora de la dosis, franja del día, medicamento (A o B, de ejemplo), estado de ánimo detectado (polaridad e intensidad), envase reconocido o no, batería, y obstáculo o contacto.

**El marcador somático (la parte central).** Cada situación (medicamento, franja y estado de ánimo) tiene un valor aprendido por cada opción: insistir con calma, esperar diez minutos o avisar a la familia. Los valores ordenan las opciones antes de que el planificador las evalúe. Una situación nueva parte de un sesgo innato según la polaridad de la emoción detectada; después se actualizan por refuerzo con el resultado de la toma (aceptó, se negó o se alteró):

```
Q ← Q + α · (r − Q)        con α = 0,3 y r = recompensa del resultado − costo de la acción
```

Si el envase no se reconoce, el marcador **descarta** «insistir»: no se acerca una dosis sin identificar el medicamento.

**Los atajos y el motivo homeostático:**

| Caso | Qué pasa |
|---|---|
| Obstáculo o contacto | El reflejo de paro va **directo del sensor al motor** (percepción → motora); la memoria, la emoción y la selección no intervienen |
| Malestar intenso (polaridad negativa con intensidad de 0,8 o más) | **Salta la cola** de opciones y avisa a la familia, aunque el marcador prefiera otra cosa |
| Batería de 20 % o menos | Es un motivo primario homeostático: la meta de recargar gana prioridad, **salvo que haya una dosis pendiente** (entonces queda en cola) |

**Entrenar con una persona simulada.** Una tarea de Celery repite una misma situación con un perfil ilustrativo (receptiva, reacia o sensible), con semilla fija y una pizca de exploración, y devuelve la curva de aprendizaje: cada perfil termina prefiriendo una opción distinta (insistir, avisar o esperar). Los perfiles son parámetros del simulador, no datos de personas.

## Cómo cubre el enunciado

La página `/cumplimiento` lo comprueba en el servidor, buscando cada texto en el .docx y leyendo las páginas, la fuente y el interlineado del propio documento:

| Grupo | Requisitos |
|---|---|
| Los 7 pasos | P1 problema real · P2 funciones computacionales · P3 una función de naturaleza distinta por integrante · P4 un modelo cognitivo por función · P5 modelo con su esquema · P6 transferencia a la IA (flujo y algoritmo) · P7 diagrama unificado |
| Suma puntos | S1 tecnologías de IA concretas · S2 modelo de alto nivel (objetos, variables y relaciones) · S3 la emoción como función elegida con creatividad · S4 referencias en APA |
| Formato | F1 máximo 5 páginas · F2 Calibri 12 e interlineado 1,5 · F3 el documento dice lo mismo que el portal |

## Arquitectura

```
Navegador ── Traefik (HTTPS, límites por IP) ──┬── web   nginx sin privilegios + Angular 22 + Tailwind 4 (estilos Forest)
                                                └── api   FastAPI ──┬── Postgres (Supabase maestría, RLS forzado)
                                                                     └── Redis ── worker Celery (entrenamiento, paquete ZIP)
```

- **Contenido:** una fila JSON en `Acompana_contenido`, generada desde `fuente/contenido.py`.
- **Simulador:** funciones puras en `backend/app/simulador.py`; sin base de datos y sin estado en el servidor.
- **Celery:** `acompana.entrenar_marcador` (curva de aprendizaje) y `acompana.generar_entregable` (ZIP con huellas SHA-256).
- **Seguridad:** rol propio `acompana_app`, RLS forzado y sin acceso para `anon` y `authenticated`; las escrituras exigen la cabecera `X-Requested-With: portal-acompana` (anti-CSRF); CORS acotado; sin documentación interactiva de la API; cabeceras de seguridad y CSP en nginx; límites de tasa en Traefik.
- **Despliegue:** Docker Swarm con Traefik, stack `acompana`, secreto `acompana_db_dsn_v1`, Redis `acompana_redis`. Lo hace `deploy/deploy.sh` con los datos de `deploy/.env.deploy` (fuera del repositorio).

## Metodología

Desarrollo guiado por especificaciones, con la integración de Spec Kit y el método BMad:

| Qué | Dónde |
|---|---|
| Constitución del proyecto | `.specify/memory/constitution.md` |
| Especificación, plan, tareas, contratos y modelo de datos | `specs/001-acompana/` |
| PRD, arquitectura, épicas y estado del sprint | `_bmad-output/` |
| Documento de diseño | `docs/DISENO.md` |

Las herramientas de trabajo locales (`_bmad/`, `.specify/*` salvo la constitución y las carpetas que generan los instaladores) no se versionan.

## Validación

| Qué | Cómo |
|---|---|
| Simulador, entrenamiento, API y cumplimiento | `pytest` en `backend/`: 70 pruebas en verde (sin base de datos: el contenido sale de `fuente/contenido.json`) |
| Frontend | `npm ci` y `npx ng build` de producción, sin errores ni avisos de presupuesto (inicial de 380 kB, 96 kB comprimido) |
| Contenido y entregables | `scripts/generar_semilla.py` y `scripts/preparar_entregables.py` |
| Texto del portal igual al documento | La página `/cumplimiento` y la prueba `test_cumplimiento.py` |

### Estado

- Hecho y probado en local: backend (70 pruebas), compilación del frontend, generación de la semilla y de los entregables, y la API completa con `scripts/servidor_local.py`.
- **Pendiente de verificar fuera de esta máquina:** las imágenes de Docker (no hay Docker en el equipo de desarrollo; los `Dockerfile` se revisaron a ojo contra las rutas del repositorio), las migraciones contra el Postgres real y la revisión visual del portal en un navegador.
- **Pendiente de otra persona:** el registro DNS de `acompana.iagentek.com.mx` y el despliegue en el VPS con `deploy/deploy.sh`.

## Entregables

Solo la **versión de entrega** del documento: `Actividad2_Grupal_Equipo2073F.docx` y `.pdf`, el paquete ZIP (con un LEEME que ubica cada paso del enunciado) y las cinco figuras. La versión de revisión del equipo no se publica.

## Estructura del repositorio

```
backend/        FastAPI + Celery (app/) y pruebas (tests/); simulador.py es el simulador del agente
frontend/       Angular 22 + Tailwind 4; estilos Forest en src/forest/
db/             migraciones: 001 esquema, 002 seguridad (RLS), 003 contenido (generada)
scripts/        generar_semilla.py, preparar_entregables.py, servidor_local.py
deploy/         deploy.sh y stack.yml (Docker Swarm + Traefik); .env.deploy queda fuera de git
fuente/         copia de contenido.py y contenido.json generado
entregables/    lo que se hornea en la imagen del backend (documento, paquete y figuras)
docs/           documento de diseño y figuras que sirve nginx en /figuras
specs/          especificaciones de Spec Kit
_bmad-output/   artefactos de planeación de BMad
```

## Reproducir

```bash
# Backend: pruebas
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt -r requirements-dev.txt
.venv/bin/python -m pytest

# Contenido y entregables desde la carpeta de la actividad (../fuente y ../entregable)
python3 scripts/generar_semilla.py && python3 scripts/preparar_entregables.py

# Portal en local sin base de datos (consultas en memoria y Celery inmediato)
backend/.venv/bin/python scripts/servidor_local.py          # API en http://127.0.0.1:8000
cd frontend && npm ci && npx ng serve --proxy-config proxy.local.json

# Despliegue: requiere deploy/.env.deploy (plantilla en deploy/.env.deploy.ejemplo) y que el DNS exista
deploy/deploy.sh
```
