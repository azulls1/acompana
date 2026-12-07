# Acompaña · Robot bioinspirado — documento de diseño (fuente única)

Portal web que presenta, de forma navegable y verificable, la **Actividad 2 grupal** de *Inteligencia Artificial y Computación
Cognitiva* (UNIR México, maestría): el diseño de un prototipo de IA bioinspirado, un robot doméstico que ayuda a una persona
mayor que vive sola a tomar sus medicamentos. Equipo 2073 F: Mauricio Alberto Álvarez Aspeitia · César Iván Martínez Pérez ·
Diego Alfonso Nájera Ortiz · Adonai Samael Hernández Mata · Profesora: Adriana Cervantes Castillo.

- En vivo: **https://acompana.iagentek.com.mx** (VPS iaGentek, Docker Swarm + Traefik), desplegado el 6-dic-2026 con
  `deploy/deploy.sh`; 194 pruebas del backend en verde y las 14 comprobaciones de cumplimiento al día.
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
| Trabajos asíncronos | Celery 5.6 con Redis 7 como broker y backend de resultados (AOF cada segundo y política `noeviction`: no pierde ni expulsa tareas) |
| Datos | PostgreSQL 15 de Supabase maestría (secreto Swarm `acompana_db_dsn_v1`) |
| Despliegue | Docker Swarm (stack `acompana`), Traefik v3.7 con Let's Encrypt, red `iagenteknet` (etiqueta `traefik.swarm.network`) — en vivo |

Servicios del stack: `web` (nginx sin privilegios :8080), `api` (uvicorn :8000, 2 procesos), `worker` (celery, concurrencia 2),
`redis` (direccionado como `acompana_redis`). Traefik: `Host(dominio)` → web (prioridad 10); `… && PathPrefix(/api)` → api
(100); `… && Method(POST)` → api con límite estricto (110).

## 3. El agente: del modelo natural al algoritmo

| Función (§) | Modelo natural | Algoritmo del robot | Tecnologías de IA |
|---|---|---|---|
| Percepción visual (2.1) | Marr (1982): bosquejo inicial → esquema 2½D → modelo 3D; Ellis y Young (1988/1992): reconocimiento y memoria semántica | Cámara RGB-D → CNN (bordes y texturas) → profundidad y segmentación → pose 6D y malla del rostro → rasgos, identidad, medicamento y OCR; si la coincidencia es baja, repite la toma | CNN, pose 6D, reconocimiento facial, OCR |
| Motora (2.2) | Control jerárquico: selección, planificación (AMS y premotora), programación (corteza motora), ejecución (médula); reflejo medular | Árbol de comportamiento → RRT\* → cinemática inversa → control de impedancia; reflejo: sensor de fuerza o de proximidad → paro | Árboles de comportamiento, RRT\*, control de impedancia |
| Memoria (2.3) | Atkinson y Shiffrin (1968); Baddeley y Hitch (1974); Baddeley (2000) | Búfer circular → gestor de atención (unos 7 elementos, Miller, 1956) → contexto → bitácora con marca de tiempo → grafo, bitácora y políticas | Búfer circular, atención, grafo de conocimiento, base vectorial |
| Emoción (2.4) | Marcador somático de Damasio (1994); Bechara et al. (2000) | Rostro, voz y contexto → polaridad, intensidad y emoción básica → valor aprendido por situación → ordena insistir, esperar o avisar → acción y etiqueta emocional propia | CNN de expresión, transformers de audio, aprendizaje por refuerzo (Sutton y Barto, 2018) |
| Integración (3) | Memoria de trabajo como pizarra común; atajos y motivo homeostático (Hull, 1943) | Selección de la acción (árbol de comportamiento), lectura de la memoria a largo plazo, refuerzo del valor Q, reflejo de paro, aviso por malestar intenso, recarga de batería | — |

Modelo de alto nivel: el documento esboza cinco objetos con sus atributos (Persona: id, rostro, ánimo; Toma: hora, dosis, estado; Medicamento: nombre, dosis, envase; Situación: persona, medicamento, franja, estado; Acción: insistir, esperar, avisar) y la página `/modelo` los muestra junto a las variables que el simulador usa de verdad. Relaciones en el portal: Persona–Toma (1 a N),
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
| `Acompana_contenido` | una fila (`actividad2grupal`) en jsonb: encabezado, titular, integrantes, aviso del reparto, problema, tabla de funciones, cuatro funciones (con su pie de figura), unificado, modelo de alto nivel y sus objetos con atributos, conclusión, referencias (texto plano y en tramos con cursivas y DOI) y desglose del enunciado |
| `Acompana_entrenamientos` | cada entrenamiento pedido: parámetros, estado, resultado (jsonb); se conservan 200 |
| `Acompana_entregables` | catálogo de 19 archivos (versión de entrega, figuras del documento, diagramas y figuras isométricas) con tamaño y SHA-256 |
| `Acompana_paquetes` | ZIP generados por el worker |

Seguridad: RLS forzado en todas las tablas, `anon`/`authenticated` sin privilegios, política única para `acompana_app`.

## 8. API (`/api`)

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/health` | estado de db y redis |
| GET | `/contenido` | contenido completo del documento |
| GET | `/cumplimiento` | 17 comprobaciones (P1–P7, S1–S4, F1–F6) contra el contenido y el .docx/.pdf; el formato se mide en los párrafos del .docx y F6 (tabla, pies y cabecera a 10 pt) es un aviso informativo |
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
| `/modelo` | Modelo de alto nivel | esbozo del documento (objetos con atributos y relaciones), cinco objetos con variables, relaciones y parámetros del simulador |
| `/simulador` | Simulador (ampliación) | escenario, recorrido paso a paso, refuerzo, memoria del robot y entrenamiento |
| `/conclusion` | Conclusión | conclusión del documento |
| `/referencias` | Referencias | las 11 referencias APA del documento, con cursivas y enlaces a los DOI |
| `/cumplimiento` | Cumplimiento | 14 comprobaciones con evidencia |
| `/descargas` | Descargas | paquete de entrega, catálogo con SHA-256, generación de ZIP |

## 10. Sistema de diseño (Forest DS)

Identidad Forest de iAgentek, **solo modo claro**. El **maestro** de todas las fichas es `frontend/src/styles.css`; el kit
`frontend/src/forest/` aporta componentes, página y utilidades y consume esas fichas. Ningún otro archivo escribe a mano un color,
tamaño, radio, sombra o capa: lo impide el guardián `frontend/herramientas/revisa-estilo-global.mjs` (topes en
`frontend/.estilo-global.json`, todos en 0) y lo comprueba `backend/tests/test_diseno.py`, que cruza este documento con el maestro
(valores y razones de contraste). La paleta de fábrica de Tailwind está apagada (`--color-*: initial`): `bg-emerald-400` ya no
compila; solo existen las fichas de abajo. Dentro de SVG y de código TypeScript se usa `var(--color-…)`.

### 10.1 Roles de color

| Ficha | Valor | Rol |
|---|---|---|
| `--color-fondo` | `#F7F8F7` | Fondo de la página (`body`, `bg-fondo`) |
| `--color-panel` | `#FFFFFF` | Superficie de tarjetas, campos y esquemas (`.panel`, `bg-panel`) |
| `--color-borde` | `#DFE4E0` | Filetes y bordes de tablas y campos (decorativo) |
| `--color-texto` | `#04202C` | Texto principal y trazos de tinta |
| `--color-tenue` | `#5B7065` | Texto secundario, rótulos de sección y marcadores de posición |
| `--color-acento` | `#04202C` | Relleno de acción primaria (botón, número activo) |
| `--color-acento-suave` | `#EFF2F0` | Fondo de chips, filas resaltadas y estado «hover» |
| `--color-sobre-acento` | `#FFFFFF` | Texto e iconos sobre relleno oscuro o de color |
| `--color-foco` | `#04202C` | Anillo de foco de 3 px |
| `--color-sombra` | `#000000` | Velo translúcido bajo texto sobre fondo oscuro (`bg-sombra/25`) |
| `--color-forest` | `#04202C` | Nombre del kit Forest para la tinta (`text-forest`, `bg-forest`) |
| `--color-bark` | `#1A3036` | Tinta más clara: estado «hover» del botón |
| `--color-evergreen` | `#304040` | Texto de lectura sobre `panel` y `fondo` |
| `--color-pine` | `#5B7065` | Nombre del kit para el texto secundario (`text-pine`) |
| `--color-moss` | `#9EADA3` | Relleno decorativo (barras inactivas, orbes); nunca texto sobre claro |
| `--color-fog` | `#C9D1C8` | Bordes y conectores inactivos (decorativo) |
| `--color-apagado` | `#7D8F84` | Trazos no textuales de bajo énfasis (flechas de apoyo) |
| `--color-bien` | `#047857` | Éxito: texto, icono y relleno |
| `--color-bien-suave` | `#ECFDF5` | Fondo de un mensaje de éxito |
| `--color-mal` | `#B91C1C` | Error y valores negativos: texto, icono y relleno |
| `--color-mal-suave` | `#FEF2F2` | Fondo de un error |
| `--color-aviso` | `#B45309` | Advertencia y valores de alerta: texto, icono y relleno |
| `--color-aviso-suave` | `#FFFBEB` | Fondo de una advertencia |
| `--color-bien-claro` | `#34D399` | Indicador de éxito sobre fondo oscuro |
| `--color-bien-texto-claro` | `#6EE7B7` | Texto de éxito sobre fondo oscuro |
| `--color-mal-texto-claro` | `#FCA5A5` | Texto de error sobre fondo oscuro |
| `--color-aviso-claro` | `#FBBF24` | Indicador de reflejo sobre fondo oscuro |
| `--color-emo-claro` | `#F472B6` | Indicador de atajo emocional sobre fondo oscuro |
| `--color-percep` | `#0E7490` | Etapa Percepción |
| `--color-percep-suave` | `#ECFEFF` | Fondo de la etapa Percepción |
| `--color-memo` | `#6D28D9` | Etapa Memoria de trabajo |
| `--color-memo-suave` | `#F5F3FF` | Fondo de la etapa Memoria |
| `--color-emo` | `#BE185D` | Etapa Emoción (marcador somático) y acción «avisar» |
| `--color-emo-suave` | `#FDF2F8` | Fondo de la etapa Emoción |
| `--color-selec` | `#3730A3` | Etapa Selección de la acción |
| `--color-selec-suave` | `#EEF2FF` | Fondo de la etapa Selección |
| `--color-moto` | `#B45309` | Etapa Función motora y acción «esperar» |
| `--color-moto-suave` | `#FFFBEB` | Fondo de la etapa Motora |
| `--color-homeo` | `#047857` | Homeostasis (batería) y acción «insistir» |
| `--color-homeo-suave` | `#ECFDF5` | Fondo de la homeostasis |

### 10.2 Contraste calculado (WCAG 2.x)

Razón de luminancia relativa entre el primer plano y el fondo en que de verdad se usa; los primeros planos con `/NN` son
translúcidos y se mezclan antes con su fondo. Mínimo 4,5 para texto y 3 para elementos no textuales. Lo recalcula
`test_diseno.py` en cada corrida: si una ficha cambia y la razón baja del mínimo, la prueba falla.

| Primer plano | Fondo | Razón | Mínimo | Dónde |
|---|---|---|---|---|
| `texto` | `fondo` | 15.80 | 4.5 | Cuerpo de texto |
| `texto` | `panel` | 16.83 | 4.5 | Texto en tarjetas |
| `evergreen` | `panel` | 10.86 | 4.5 | Texto de lectura |
| `tenue` | `fondo` | 4.99 | 4.5 | Texto secundario y rótulos de sección |
| `tenue` | `panel` | 5.32 | 4.5 | Texto secundario en tarjetas |
| `tenue` | `acento-suave` | 4.72 | 4.5 | Texto secundario en chips |
| `sobre-acento` | `texto` | 16.83 | 4.5 | Botón primario y barra de marca |
| `sobre-acento` | `bark` | 13.82 | 4.5 | Botón primario en hover |
| `sobre-acento/70` | `texto` | 8.73 | 4.5 | Texto atenuado sobre la tarjeta oscura (mínimo permitido: 70 %) |
| `sobre-acento/70` | `evergreen` | 6.29 | 4.5 | Ídem, en la parte clara del degradado |
| `bien` | `panel` | 5.48 | 4.5 | Éxito sobre tarjeta |
| `bien` | `bien-suave` | 5.21 | 4.5 | Éxito sobre su fondo |
| `mal` | `panel` | 6.47 | 4.5 | Error sobre tarjeta |
| `mal` | `mal-suave` | 5.91 | 4.5 | Error sobre su fondo |
| `aviso` | `panel` | 5.02 | 4.5 | Advertencia sobre tarjeta |
| `aviso` | `aviso-suave` | 4.84 | 4.5 | Advertencia sobre su fondo |
| `percep` | `percep-suave` | 5.15 | 4.5 | Etapa Percepción: texto sobre su fondo |
| `memo` | `memo-suave` | 6.48 | 4.5 | Etapa Memoria |
| `emo` | `emo-suave` | 5.53 | 4.5 | Etapa Emoción |
| `selec` | `selec-suave` | 8.88 | 4.5 | Etapa Selección |
| `moto` | `moto-suave` | 4.84 | 4.5 | Etapa Función motora |
| `homeo` | `homeo-suave` | 5.21 | 4.5 | Homeostasis |
| `percep` | `panel` | 5.36 | 4.5 | Etapa Percepción: texto sobre tarjeta |
| `memo` | `panel` | 7.10 | 4.5 | Etapa Memoria |
| `emo` | `panel` | 6.04 | 4.5 | Etapa Emoción |
| `selec` | `panel` | 9.93 | 4.5 | Etapa Selección |
| `moto` | `panel` | 5.02 | 4.5 | Etapa Función motora |
| `homeo` | `panel` | 5.48 | 4.5 | Homeostasis |
| `sobre-acento` | `percep` | 5.36 | 4.5 | Número de la etapa activa |
| `sobre-acento` | `memo` | 7.10 | 4.5 | Ídem |
| `sobre-acento` | `emo` | 6.04 | 4.5 | Ídem y cabecera del marcador somático |
| `sobre-acento` | `selec` | 9.93 | 4.5 | Ídem |
| `sobre-acento` | `moto` | 5.02 | 4.5 | Ídem |
| `bien-texto-claro` | `texto` | 11.04 | 4.5 | Texto de éxito sobre la tarjeta oscura |
| `mal-texto-claro` | `texto` | 8.86 | 4.5 | Texto de error sobre la tarjeta oscura |
| `fog` | `texto` | 10.77 | 4.5 | Descripción de la tarjeta oscura |
| `foco` | `panel` | 16.83 | 3.0 | Anillo de foco sobre tarjetas (no textual) |
| `foco` | `fondo` | 15.80 | 3.0 | Anillo de foco sobre el fondo (no textual) |
| `sobre-acento` | `texto` | 16.83 | 3.0 | Anillo de foco sobre la tarjeta oscura (no textual) |
| `apagado` | `panel` | 3.42 | 3.0 | Flechas de apoyo (no textual) |
| `bien-claro` | `texto` | 8.75 | 3.0 | Indicadores sobre la tarjeta oscura (no textual) |
| `aviso-claro` | `texto` | 10.08 | 3.0 | Ídem |
| `emo-claro` | `texto` | 6.35 | 3.0 | Ídem |

Ajustes hechos para llegar a AA (6-dic-2026): `bien` pasó de `#059669` a `#047857`, `aviso` de `#D97706` a `#B45309` y `mal` de
`#DC2626` a `#B91C1C`; el texto de sección y los marcadores de posición pasaron de `moss` (2,2:1) a `tenue`; el texto atenuado
sobre la tarjeta oscura no baja de 70 % de opacidad. `moss`, `fog`, `borde` y `apagado` no se usan para texto sobre fondo claro.

### 10.3 Colores semánticos de las etapas cognitivas

Un color por etapa, el mismo en el canal cognitivo, la pizarra, las gráficas y los diagramas (`core/etapas.ts`).

| Etapa | Ficha | Fondo suave | Acción asociada |
|---|---|---|---|
| Percepción | `percep` | `percep-suave` | — |
| Memoria de trabajo (pizarra) | `memo` | `memo-suave` | — |
| Emoción (marcador somático) | `emo` | `emo-suave` | `avisar` |
| Selección de la acción | `selec` | `selec-suave` | — |
| Función motora | `moto` | `moto-suave` | `esperar` |
| Homeostasis (batería) | `homeo` | `homeo-suave` | `insistir` |

El color nunca es el único portador de significado: cada etapa lleva además su nombre, su número y un icono, y cada acción su
texto («Insistir con calma», «Esperar diez minutos», «Avisar a la familia»). Las gráficas del entrenamiento ofrecen la tabla de
datos equivalente.

### 10.4 Tipografía

| Ficha | Valor | Uso |
|---|---|---|
| `--font-sans` | `"DM Sans", system-ui, -apple-system, sans-serif` | Texto corrido (15 px en `body`) |
| `--font-display` | `"Sora", sans-serif` | Títulos (`h1`–`h3`, `.titulo`) |
| `--font-mono` | `"JetBrains Mono", ui-monospace, monospace` | Datos, cifras, rótulos y código |
| `--text-minimo` | `0.5rem` | 8 px: «powered by» |
| `--text-micro` | `0.625rem` | 10 px: rótulos en mayúsculas dentro de tarjetas |
| `--text-etiqueta` | `0.6875rem` | 11 px: etiquetas, rótulos de sección |
| `--text-nota` | `0.78125rem` | 12,5 px: pasos de los flujos |
| `--text-detalle` | `0.8125rem` | 13 px: detalle de listas |
| `--text-lectura` | `0.9375rem` | 15 px: tamaño base y entradas de encabezado |
| `--tracking-rotulo` | `0.14em` | Rótulos de grupo |
| `--tracking-seccion` | `0.12em` | Rótulos de sección |

Escala estándar de Tailwind 4 sin cambios para el resto: `text-xs` (12 px), `text-sm` (14), `text-base` (16), `text-lg` (18),
`text-xl` (20), `text-2xl` (24), `text-3xl` (30), `text-4xl` (36). Interlineado `leading-snug`, `leading-relaxed` y los
propios de la escala. Los rótulos en mayúsculas son siempre mono y con espaciado de letras.

### 10.5 Espaciado, radios y sombras

| Ficha | Valor | Uso |
|---|---|---|
| `--spacing` | `0.25rem` | Base de 4 px: `p-1` = 4 px, `p-4` = 16 px, `gap-6` = 24 px |
| `--radius-sm` | `4px` | Chips pequeños |
| `--radius-md` | `8px` | Botones de paginación, campos pequeños |
| `--radius-lg` | `12px` | Botones y campos (`rounded-lg`) |
| `--radius-xl` | `16px` | Tarjetas y esquemas (`rounded-xl`) |
| `--radius-full` | `9999px` | Píldoras y puntos |
| `--shadow-tarjeta` | `0 1px 2px rgb(0 0 0 / 0.03), 0 4px 12px -2px rgb(0 0 0 / 0.04)` | `.panel` en reposo |
| `--shadow-tarjeta-hover` | `0 1px 2px rgb(0 0 0 / 0.03), 0 8px 20px -4px rgb(4 32 44 / 0.1)` | `.panel` al pasar el puntero |
| `--shadow-boton` | `0 4px 16px rgb(4 32 44 / 0.25)` | `.boton` al pasar el puntero |
| `--shadow-icono` | `0 8px 24px -8px rgb(4 32 44 / 0.5)` | Icono de encabezado |
| `--shadow-marcador` | `0 12px 32px -12px rgb(190 24 93 / 0.35)` | Tarjeta del marcador somático |

### 10.6 Capas y movimiento

| Ficha | Valor | Uso |
|---|---|---|
| `--capa-elevado` | `10` | Marca central del marcador somático |
| `--capa-encabezado` | `30` | Barra lateral fija |
| `--capa-salto` | `50` | Enlace «Saltar al contenido» al recibir foco |
| `--duration-fast` | `150ms` | Botones y campos |
| `--duration-normal` | `200ms` | Enlaces de la barra lateral |
| `--duration-slow` | `300ms` | Entrada de página y de elementos escalonados |
| `--stagger-delay` | `60ms` | Retardo entre elementos escalonados |
| `--ease-apple` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | Curva general |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Entrada de nodos y puntos |

Toda animación (transición entre páginas, aparición al desplazar, trazos que se dibujan, pulso de nodos, conteo de KPI y avance
del recorrido) se desactiva con `prefers-reduced-motion: reduce` y el contenido nunca depende de ella.

### 10.7 Fichas semánticas que consume el kit

Referencian el color de arriba y no lo repiten (se declaran en `:root`).

| Ficha | Valor |
|---|---|
| `--color-bg-page` | `var(--color-fondo)` |
| `--color-bg-surface` | `var(--color-panel)` |
| `--color-bg-hover` | `var(--color-acento-suave)` |
| `--color-bg-muted` | `var(--color-fondo)` |
| `--color-border` | `var(--color-borde)` |
| `--color-border-subtle` | `var(--color-acento-suave)` |
| `--color-text-primary` | `var(--color-texto)` |
| `--color-text-secondary` | `var(--color-evergreen)` |
| `--color-text-muted` | `var(--color-tenue)` |
| `--color-text-placeholder` | `var(--color-tenue)` |
| `--color-text-accent` | `var(--color-tenue)` |
| `--color-focus-ring` | `var(--color-foco)` |

### 10.8 Estados

| Estado | Dónde | Qué ve la persona |
|---|---|---|
| Carga inicial | `componentes/estado.ts` | Tres esqueletos con `aria-busy` y «Cargando…» para lectores de pantalla |
| Vacío | `componentes/estado.ts` | Mensaje y el botón **Volver a cargar** (siempre hay una salida) |
| Error | `componentes/estado.ts` | Aviso con `role="alert"`, causa en español y botón **Reintentar** |
| Lectura transitoria (429 o 503) | `core/reintentos.ts` | Hasta 2 reintentos automáticos de las lecturas, con espera de 0,6 s y 1,2 s (o `Retry-After`, tope 5 s); luego, el estado de error con reintento manual. Las escrituras nunca se reintentan solas |
| Simulador: carga inicial | `paginas/simulador.ts` | Esqueleto solo mientras no hay ningún resultado |
| Simulador: actualización | `paginas/simulador.ts` | El último resultado **se queda** y junto a los controles aparece «Actualizando el resultado…» |
| Simulador: error de actualización | `paginas/simulador.ts` | Aviso junto a los controles y sobre el último resultado, con reintento; el refuerzo queda en pausa |
| Ruta inexistente (404) | `paginas/no-encontrada.ts` | La dirección pedida y salidas a Resumen, Simulador y Descargas (ya no redirige en silencio) |
| Error del servidor (50x) | `frontend/50x.html` | Página estática autocontenida que sirve nginx cuando falla |
| Foco | `styles.css` | Anillo de 3 px (blanco sobre fondo oscuro), con 2 px de separación |
| Desactivado | `.boton:disabled` | 50 % de opacidad y cursor no permitido |

La 404 y el 50x también llevan `X-Robots-Tag: noindex`.

### 10.9 Accesibilidad: WCAG 2.2 AA

Evidencia reproducible. «Automática» corre en `bash scripts/verificar.sh` (pruebas) o en `bash scripts/verificar.sh --e2e`
(recorrido con navegador sin ventana, `scripts/e2e.mjs`); «manual» es una revisión de las plantillas hecha el 6-dic-2026 sin
herramienta que la repita. Registro de la corrida que cierra la tarea T058: `specs/001-acompana/checklists/accesibilidad-2026-12-06.md`.

| Criterio | Cómo se cumple | Evidencia |
|---|---|---|
| 1.1.1 Contenido no textual | Figuras con `alt`; esquemas con `role="img"`, `<title>` y `<desc>`; la gráfica de entrenamiento ofrece su tabla de datos | Automática (e2e: abre la tabla de datos); resto, manual |
| 1.3.1 Información y relaciones | Encabezados jerárquicos, `<th scope>`, regiones con `aria-labelledby`, listas semánticas | Manual |
| 1.4.1 Uso del color | Etapas, acciones y estados llevan texto o icono además del color (10.3) | Manual |
| 1.4.3 Contraste (mínimo) | Todas las parejas en uso, ≥ 4,5:1 (10.2) | Automática: `backend/tests/test_diseno.py` |
| 1.4.4 Cambio de tamaño del texto | Sin pérdida de contenido ni desplazamiento horizontal a 640 px de ancho, que equivale al 200 % de zoom sobre 1280 px | Automática: e2e |
| 1.4.10 Reflujo | Sin desplazamiento horizontal de la página a 360, 640, 768 y 1440 px en las 14 rutas | Automática: e2e |
| 1.4.11 Contraste no textual | Foco, flechas e indicadores ≥ 3:1 (10.2) | Automática: `test_diseno.py` |
| 2.1.1 Teclado | En las 14 rutas, 40 pulsaciones de Tab recorren al menos 5 controles, todos dentro de la pantalla; el menú, los segmentos y los deslizadores son controles nativos | Automática: e2e |
| 2.2.2 Pausar, detener, ocultar | Los esquemas animados tienen el botón «Pausar animación» | Manual |
| 2.3.3 Animación por interacción | `prefers-reduced-motion: reduce` apaga las animaciones: ninguna animación infinita corre en `/unificado` ni `/simulador` | Automática: e2e |
| 2.4.1 Saltar bloques | El primer Tab llega a «Saltar al contenido» | Automática: e2e |
| 2.4.2 Título de la página | Un título por ruta, incluida la 404 | Automática: e2e (14 rutas) |
| 2.4.7 Foco visible | Anillo de 3 px con 2 px de separación, en blanco sobre fondo oscuro; cada elemento enfocado en el recorrido lo muestra | Automática: e2e |
| 2.4.11 Foco no oculto (mínimo) | `scroll-padding-top` evita que la barra fija tape lo enfocado; ningún foco cae fuera de la pantalla | Automática (fuera de pantalla); resto, manual |
| 2.5.8 Tamaño del objetivo (mínimo) | Botones y segmentos de la barra y del simulador de al menos 24 × 24 px | Automática: e2e |
| 3.1.1 Idioma de la página | `lang="es-MX"` | Manual |
| 4.1.3 Mensajes de estado | Errores con `role="alert"`, avances y recálculos con `role="status"` o `aria-live="polite"` | Automática: e2e comprueba el `role="alert"` del error |

Excepciones y límites conocidos, sin ocultar:

- Las **figuras isométricas incrustadas** (`docs/figuras/anatomia-*`, dentro de un `iframe`) son documentos aparte: el foco entra en
  ellas y su anillo lo pinta su propia hoja de estilo, de 1 a 2 px. No cumplen el anillo de 3 px de este portal; se corrigen en la
  herramienta que las genera y se regeneran, no a mano. Cada figura se ofrece además como PNG y SVG.
- El contraste está calculado para las parejas de color que usa el portal (incluido el kit en lo que el portal consume).
- No se ha hecho una auditoría con lector de pantalla real (NVDA, VoiceOver); queda como mejora.

## 11. Cómo se construyó (metodología)

- **Desarrollo guiado por especificaciones (Spec Kit)**: constitución → `spec.md` → `plan.md` → `tasks.md` en
  `specs/001-acompana/` y `.specify/memory/constitution.md`.
- **Método BMad de planeación ágil**: product brief, PRD, arquitectura, épicas e historias y `sprint-status.yaml` en
  `_bmad-output/`.
- **Pruebas antes de confirmar**: `bash scripts/verificar.sh` (pytest, `ng build`, guardián de estilo, `bash -n` y menciones prohibidas), el mismo que el CI. Restauración de las herramientas y ganchos de git en `docs/METODO.md`.

## 12. Desarrollo y despliegue

- Todo junto: `bash scripts/verificar.sh` (con `--e2e`, recorrido con navegador sin ventana).
- Pruebas: `cd backend && .venv/bin/python -m pytest -q` (sin base de datos).
- Portal en local sin Postgres ni Redis: `backend/.venv/bin/python scripts/servidor_local.py` y
  `cd frontend && npx ng serve --proxy-config proxy.local.json`.
- Despliegue: `bash deploy/deploy.sh` (datos del servidor en `deploy/.env.deploy`, fuera del repositorio). Desplegado el
  6-dic-2026; después de cada despliegue se comprueba `/api/health` (200), la 404 nueva y la cabecera `X-Robots-Tag`.
- Detalle en `specs/001-acompana/quickstart.md`.
