# Acompaña · Robot bioinspirado — documento de diseño (fuente única)

Portal web que presenta, de forma navegable y verificable, la **Actividad 2 grupal** de *Inteligencia Artificial y Computación
Cognitiva* (UNIR México, maestría): el diseño de un prototipo de IA bioinspirado, un robot doméstico que ayuda a una persona
mayor que vive sola a tomar sus medicamentos. Equipo 2073 F: Mauricio Alberto Álvarez Aspeitia · César Iván Martínez Pérez ·
Diego Alfonso Nájera Ortiz · Adonai Samael Hernández Mata · Profesora: Adriana Cervantes Castillo.

- Dominio previsto: **https://acompana.iagentek.com.mx** (VPS iaGentek, Docker Swarm + Traefik). **El DNS aún no existe: el
  portal no está desplegado** y el despliegue lo hará otra persona.
- Repositorio: **github.com/azulls1/acompana** (rama `main`)
- Base de datos: **Supabase maestría** (`supabase-maestria_db`, esquema `public`, tablas `Acompana_*`, rol `acompana_app`)
- Fuente de textos: `../fuente/contenido.py` (el mismo archivo que genera el .docx y el .pdf entregados con
  `../fuente/construir.py`; copia sincronizada en `dev/fuente/`)
- Entrega de la actividad: cierra el lunes 11 de enero de 2027, 23:59; la sube un integrante por todo el equipo.

## 1. Dos capas

| Capa | Qué es | Dónde vive |
|---|---|---|
| **A · La propuesta** | Problema, tabla de funciones, cuatro funciones con modelo, algoritmo, tecnologías y figura, diagrama unificado, conclusión y referencias del documento entregado | `fuente/` → `Acompana_contenido` |
| **B · El portal** | Este software, que presenta, simula y comprueba la capa A | código, `specs/`, `_bmad-output/` |

Lo que el portal agrega —**simulador del agente**, **refuerzo del marcador somático**, **entrenamiento con una persona
simulada** y **verificación de cumplimiento**— se rotula como *ampliación del portal* y nunca sustituye al documento. Los
medicamentos «A» y «B», los perfiles de persona y los parámetros del simulador son ilustrativos. El reparto de funciones entre
los integrantes es una propuesta en revisión del equipo.

## 2. Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22 (standalone, signals, `httpResource`, View Transitions) + Tailwind CSS 4 + Forest Design System |
| API | Python 3.11 · FastAPI · psycopg 3 (pool) · pypdf (lectura del PDF entregado) |
| Simulador | `backend/app/simulador.py`: función pura y determinista, solo biblioteca estándar, sin llaves ni servicios de pago |
| Trabajos asíncronos | Celery 5.6 con Redis 7 (sin persistencia) como broker y backend de resultados |
| Datos | PostgreSQL 15 de Supabase maestría (secreto Swarm `acompana_db_dsn_v1`) |
| Despliegue | Docker Swarm (stack `acompana`), Traefik v3 con Let's Encrypt, red `iagenteknet` — pendiente |

Servicios del stack: `web` (nginx sin privilegios :8080), `api` (uvicorn :8000, 2 procesos), `worker` (celery, concurrencia 2),
`redis` (direccionado como `acompana_redis`). Traefik: `Host(dominio)` → web (prioridad 10); `… && PathPrefix(/api)` → api
(100); `… && Method(POST)` → api con límite estricto (110).

## 3. El agente: del modelo natural al algoritmo

| Función (§) | Modelo natural | Algoritmo del robot | Tecnologías de IA |
|---|---|---|---|
| Percepción visual (2.1) | Marr (1982): bosquejo inicial → esquema 2½D → modelo 3D; Ellis y Young (1992): reconocimiento y memoria semántica | Cámara RGB-D → CNN (bordes y texturas) → profundidad y segmentación → pose 6D y malla del rostro → rasgos, identidad, medicamento y OCR | CNN, pose 6D, reconocimiento facial, OCR |
| Motora (2.2) | Control jerárquico: selección, planificación (AMS y premotora), programación (corteza motora), ejecución (médula); reflejo medular | Árbol de comportamiento → RRT\* → cinemática inversa → control de impedancia; reflejo: sensor de fuerza o proximidad → paro | Árboles de comportamiento, RRT\*, control de impedancia |
| Memoria (2.3) | Atkinson y Shiffrin (1968); Baddeley y Hitch (1974); Baddeley (2000) | Búfer circular → gestor de atención (unos 7 elementos) → contexto → bitácora con marca de tiempo → grafo, bitácora y políticas | Búfer circular, atención, grafo de conocimiento, base vectorial |
| Emoción (2.4) | Marcador somático de Damasio (1994); Bechara et al. (2000) | Rostro, voz y contexto → polaridad, intensidad y emoción básica → valor aprendido por situación → ordena insistir, esperar o avisar → acción y etiqueta emocional propia | CNN de expresión, transformers de audio, aprendizaje por refuerzo (Sutton y Barto, 2018) |
| Integración (3) | Memoria de trabajo como pizarra común; atajos y motivo homeostático (Hull) | Selección de la acción, reflejo de paro, aviso por malestar intenso, recarga de batería | — |

Modelo de alto nivel: cinco objetos (Persona, Medicamento, Toma, Situación y Acción) con las relaciones Persona–Toma (1 a N),
Medicamento–Toma (1 a N), Toma–Situación (N a 1), Situación–Acción (1 a 3), Acción–Toma (N a 1) y el refuerzo Toma–Situación.

## 4. El simulador (ampliación del portal)

Un ciclo: **percepción → memoria (pizarra) → emoción (marcador somático) → selección de la acción → motora**, con dos atajos.

**Escenario**: `hora_dosis`, `franja` (manana, tarde, noche), `medicamento` (A o B), `polaridad` (negativa, neutra, positiva),
`intensidad` (0–1), `envase_reconocido`, `bateria` (0–100) y `contacto` (ninguno, obstaculo, contacto).

**Situación**: `medicamento|franja|estado de ánimo`; el estado es «neutra» o `{polaridad}_{baja|media|alta}` (baja < 0,34, media <
0,67, alta desde 0,67).

**Sesgo innato** (antes de aprender; insistir · esperar · avisar):

| Polaridad | insistir | esperar | avisar |
|---|---|---|---|
| positiva | 0,40 | 0,10 | 0,00 |
| neutra | 0,30 | 0,20 | 0,05 |
| negativa | 0,15 + (−0,25 × intensidad) | 0,30 | 0,10 + (0,30 × intensidad) |

**Refuerzo**: `Q ← Q + α(r − Q)` con α = 0,3 y `r` = recompensa del resultado (aceptó +1,0; se negó −0,4; se alteró −1,0) menos el
costo de la opción (insistir 0; esperar 0,05; avisar 0,15).

**Reglas**:

1. **Veto de seguridad**: envase no reconocido → «insistir» descartada (queda al final).
2. **Reflejo de paro**: contacto u obstáculo → percepción → motora, «Paro inmediato»; gana incluso con malestar intenso.
3. **Malestar intenso**: polaridad negativa con intensidad ≥ 0,8 → salta la selección y avisa a la familia.
4. **Batería**: ≤ 20 % → meta «Recargar» con prioridad `1 − batería/100` (tope 0,99); la dosis pendiente (1,0) la deja en cola.

| Escenario de ejemplo | Resultado |
|---|---|
| Toma sin novedad | insistir 0,30 > esperar 0,20 > avisar 0,05 → Insistir con calma |
| Persona molesta (negativa 0,55) | esperar 0,30 > avisar 0,265 > insistir 0,0125 → Esperar diez minutos |
| Persona de buen humor (positiva 0,6) | insistir 0,40 > esperar 0,10 > avisar 0,00 → Insistir con calma |
| Envase no reconocido | insistir descartada → Esperar diez minutos |
| Malestar intenso (0,92) | atajo → Avisar a la familia |
| Obstáculo en el camino | reflejo → Paro inmediato |
| Batería baja sin dosis (12 %) | meta Recargar (0,88) → Ir a recargar |
| Batería baja con dosis pendiente | la recarga queda en cola → Insistir con calma |

Ejemplo de refuerzo desde «Toma sin novedad»: insistir y «aceptó» → Q = 0,51; insistir y «se alteró» → Q = −0,09 (el orden pasa
a esperar > avisar > insistir); esperar y «se negó» → Q = 0,005.

**Memoria del robot**: valores por situación y opción, veces vividas y bitácora de 50 sucesos. Viaja en cada petición y la
guarda el navegador; el servidor no guarda nada. El límite de cuerpo de Traefik (65 536 bytes) alcanza para la memoria más
grande que acepta la API (`specs/001-acompana/research.md`, R10).

## 5. Entrenamiento con una persona simulada (ampliación del portal)

Se repite una situación `episodios` veces: el robot elige con su marcador (con probabilidad ε, una opción al azar), la persona
simulada responde según su perfil con `random.Random(semilla)` y el resultado vuelve como refuerzo.

| Perfil | Probabilidades (aceptó · se negó · se alteró) | Opción óptima (recompensa esperada) |
|---|---|---|
| Receptiva | insistir 0,85·0,12·0,03 · esperar 0,70·0,25·0,05 · avisar 0,90·0,08·0,02 | insistir (0,772) |
| Reacia | insistir 0,25·0,55·0,20 · esperar 0,55·0,40·0,05 · avisar 0,80·0,15·0,05 | avisar (0,54) |
| Sensible | insistir 0,15·0,35·0,50 · esperar 0,70·0,25·0,05 · avisar 0,60·0,30·0,10 | esperar (0,50) |

Parámetros: `perfil` (reacia), `episodios` 20–500 (200), `epsilon` 0–0,5 (0,1), `semilla` 0–2³¹−1 (7). Resultado: curva con un
punto cada 10 episodios, valores y orden finales, opción óptima, recompensas esperadas, opciones elegidas, `preferida` (la más
elegida en el último tercio) y `aprendio` (si la preferida es la óptima).

## 6. Trabajos de Celery

1. **`acompana.entrenar_marcador`** — entrena el marcador con la persona simulada y deja la curva en
   `Acompana_entrenamientos` (completada o error con mensaje genérico; conserva los 200 más recientes).
2. **`acompana.generar_entregable`** — empaqueta el catálogo de entregables en un ZIP con manifiesto SHA-256; conserva los 3 más
   recientes.

El simulador interactivo **no** usa la cola: `POST /api/simulador/paso` y `/refuerzo` calculan al instante y no guardan nada.

## 7. Modelo de datos (Supabase maestría, `public`)

| Tabla | Contenido |
|---|---|
| `Acompana_contenido` | una fila (`actividad2grupal`) en jsonb: encabezado, titular, integrantes, aviso del reparto, problema, tabla de funciones, cuatro funciones, unificado, conclusión, referencias y desglose del enunciado |
| `Acompana_entrenamientos` | cada entrenamiento pedido: parámetros, estado, resultado (jsonb); se conservan 200 |
| `Acompana_entregables` | catálogo de ocho archivos de la versión de entrega con tamaño y SHA-256 |
| `Acompana_paquetes` | ZIP generados por el worker |

Seguridad: RLS forzado en todas las tablas, `anon`/`authenticated` sin privilegios, política única para `acompana_app`.

## 8. API (`/api`)

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/health` | estado de db y redis |
| GET | `/contenido` | contenido completo del documento |
| GET | `/cumplimiento` | 14 comprobaciones (P1–P7, S1–S4, F1–F3) contra el contenido y el .docx/.pdf |
| GET | `/modelo` | objetos, relaciones, parámetros, vocabulario, perfiles y escenarios de ejemplo |
| POST | `/simulador/paso` | un ciclo del agente con su rastro (no se guarda) |
| POST | `/simulador/refuerzo` | memoria nueva, fórmula del refuerzo y opciones reordenadas (no se guarda) |
| POST | `/simulador/entrenamiento` | encola un entrenamiento → 202 `{id, estado}` |
| GET | `/simulador/entrenamiento/{id}` | estado y resultado |
| GET/POST | `/entregables…` | catálogo, descarga, generación y descarga del ZIP |

Las escrituras exigen la cabecera `X-Requested-With: portal-acompana` (anti-CSRF) y tienen límite por IP en Traefik. Contrato
completo en `specs/001-acompana/contracts/api.md`.

## 9. Páginas del portal

| Ruta | Página | Qué muestra |
|---|---|---|
| `/resumen` | Resumen | título, equipo, contador de cumplimiento y mapa de los siete pasos |
| `/problema` | El problema | planteamiento y tabla 1 de funciones |
| `/equipo` | El equipo | integrantes, función de cada uno y aviso de propuesta en revisión |
| `/funcion/percepcion` | Percepción | Marr; Ellis y Young: modelo, algoritmo, tecnologías y figura 1 |
| `/funcion/motora` | Motora | control jerárquico y reflejo: figura 2 |
| `/funcion/memoria` | Memoria | Atkinson y Shiffrin; Baddeley: figura 3 |
| `/funcion/emocion` | Emoción | marcador somático de Damasio: figura 4 |
| `/unificado` | Diagrama unificado | figura 5, pizarra común, atajos y batería |
| `/modelo` | Modelo de alto nivel | cinco objetos, variables, relaciones y parámetros del simulador |
| `/simulador` | Simulador (ampliación) | escenario, recorrido paso a paso, refuerzo, memoria del robot y entrenamiento |
| `/conclusion` | Conclusión | conclusión del documento |
| `/referencias` | Referencias | referencias APA del documento |
| `/cumplimiento` | Cumplimiento | 14 comprobaciones con evidencia |
| `/descargas` | Descargas | paquete de entrega, catálogo con SHA-256, generación de ZIP |

## 10. Identidad visual (Forest DS)

Modo claro. Fondo `#F7F8F7`, primario forest `#04202C`, evergreen `#304040`, pine/moss `#5B7065`, sage `#9EADA3`, fog `#DFE4E0`,
blanco. Éxito `#059669`, aviso `#D97706`, error `#DC2626`. Tipografías: **Sora** (títulos), **DM Sans** (texto), **JetBrains Mono**
(datos y etiquetas). Las cinco figuras del documento se muestran tal cual. Toda animación se desactiva con
`prefers-reduced-motion: reduce`.

## 11. Cómo se construyó (metodología)

- **Desarrollo guiado por especificaciones (Spec Kit)**: constitución → `spec.md` → `plan.md` → `tasks.md` en
  `specs/001-acompana/` y `.specify/memory/constitution.md`.
- **Método BMad de planeación ágil**: product brief, PRD, arquitectura, épicas e historias y `sprint-status.yaml` en
  `_bmad-output/`.
- **Pruebas antes de confirmar**: `backend/tests` (sin base de datos) y `ng build`.

## 12. Desarrollo y despliegue

- Pruebas: `cd backend && .venv/bin/python -m pytest -q` (sin base de datos).
- Portal en local sin Postgres ni Redis: `backend/.venv/bin/python scripts/servidor_local.py` y
  `cd frontend && npx ng serve --proxy-config proxy.local.json`.
- Despliegue: `deploy/deploy.sh` (datos del servidor en `deploy/.env.deploy`, fuera del repositorio). **Pendiente**: lo hará otra
  persona cuando exista el DNS.
- Detalle en `specs/001-acompana/quickstart.md`.
