# Contrato REST — `https://acompana.iagentek.com.mx/api` (en vivo desde el 6-dic-2026)

JSON UTF-8. Errores con forma `{"detail": "{mensaje en español}"}` y el código HTTP correspondiente (los de validación de
Pydantic, `{"detail": [ … ]}` con 422). Implementación: `backend/app/main.py` (sin `/docs`, `/redoc` ni `/openapi.json`).
El portal no tiene ruta `/api/resumen`: la página *Resumen* se arma con `/contenido`, `/cumplimiento` y `/modelo`.

| Método | Ruta | Éxito | Errores |
|---|---|---|---|
| GET | `/health` | 200 | 503 si falta db o redis |
| GET | `/contenido` | 200 | 404 si el contenido no está cargado |
| GET | `/cumplimiento` | 200 | 404 si el contenido no está cargado |
| GET | `/modelo` | 200 | |
| POST | `/simulador/paso` | 200 | 403 sin cabecera · 422 valor fuera de vocabulario o rango · 413 cuerpo > 65 536 bytes · 429 límite |
| POST | `/simulador/refuerzo` | 200 | 403 · 422 · 413 · 429 |
| POST | `/simulador/entrenamiento` | **202** `{id, estado}` | 403 · 422 rango o vocabulario · 429 · 503 cola |
| GET | `/simulador/entrenamiento/{eid}` | 200 | 404 (también si el id no es uuid) |
| GET | `/entregables` | 200 | |
| GET | `/entregables/archivo?ruta=…[&ver=1]` | 200 binario | 404 si la ruta no está en el catálogo o sale de la carpeta · 422 sin `ruta` |
| POST | `/entregables/generar` | **202** `{paquete_id}` o `{paquete_id, reutilizado: true}` | 403 · 429 · 503 |
| GET | `/entregables/paquete/{pid}` | 200 | 404 |
| GET | `/entregables/paquete/{pid}/descargar` | 200 `application/zip` | 404 si no existe o no está listo · 410 si el ZIP ya no está |

**Cabeceras**: toda petición `POST` exige `X-Requested-With: portal-acompana` (si falta o es otra → 403 «Petición no
permitida»); el interceptor de `app.config.ts` debe añadirla a toda llamada a `/api/`. CORS solo para los orígenes de
`CORS_ORIGINS` (en producción, el propio dominio; por defecto también `http://localhost:4200`), métodos `GET` y `POST`,
cabeceras `content-type` y `x-requested-with`. En Traefik: cuerpo ≤ 65 536 bytes (413 si se excede; ver `research.md`, R10);
tasa por IP de 20/s (ráfaga 60) en lecturas y de 60/min (ráfaga 10) en `POST`. Las descargas usan
`Content-Disposition: attachment`; con `ver=1`, `inline`.

**Sin estado en el servidor**: los dos `POST /simulador/paso` y `/refuerzo` no escriben en la base ni en Redis; la memoria del
robot viaja en el cuerpo y se devuelve actualizada. Solo el entrenamiento y los paquetes dejan filas.

---

## GET `/health`

```json
{ "status": "ok", "db": true, "redis": true }
```

Con algún componente caído: `"status": "degradado"` y código 503. (El servidor local responde
`{"status": "ok", "db": "memoria", "redis": "inmediato"}`.)

## GET `/contenido`

La fila de `Acompana_contenido` (ver `data-model.md`) más `actualizado_en`:

```json
{
  "encabezado": { "actividad": "Actividad 2 grupal. Diseño de un prototipo de IA bioinspirado",
                  "asignatura": "Inteligencia Artificial y Computación Cognitiva", "universidad": "UNIR México",
                  "titulo": "Acompaña: robot bioinspirado para la toma segura de medicamentos en casa",
                  "equipo": "Equipo 2073 F", "profesora": "Adriana Cervantes Castillo", "fecha": "6 de diciembre de 2026" },
  "titular": "Adonai Samael Hernández Mata",
  "integrantes": [ { "nombre": "Adonai Samael Hernández Mata", "funcion": "emocion", "funcion_nombre": "Emoción",
                     "titulo": "Emoción: valorar la situación y decidir el trato",
                     "modelo": "Marcador somático de Damasio (1994)", "titular": true } ],
  "aviso_reparto": "El reparto de funciones entre los integrantes es una propuesta que el equipo todavía revisa: …",
  "problema": [ "Muchas personas mayores que viven solas toman varios medicamentos al día. …", "Para cumplir su objetivo …" ],
  "tabla_funciones": [ { "funcion": "Valorar la situación y decidir el trato", "bioinspiracion": "Emoción (Tema 7)",
                         "modelo": "Marcador somático de Damasio (1994)", "responsable": "Adonai Samael Hernández Mata" } ],
  "funciones": {
    "percepcion": { "titulo": "Percepción visual: reconocer a la persona y el medicamento", "modelo": "…", "algoritmo": "…",
                    "tecnologias": "Redes convolucionales, estimación de pose 6D, …",
                    "natural": [ "Imagen en la retina", "Bosquejo inicial:\nbordes y brillo", "…" ],
                    "artificial": [ "Cámara RGB-D", "CNN: bordes\ny texturas", "…" ],
                    "nombre": "Percepción", "figura": "/figuras/funcion_percepcion.png" },
    "motora": { "…": "…", "reflejo": "Reflejo: sensor de fuerza o proximidad → paro inmediato" },
    "memoria": { "…": "…" }, "emocion": { "…": "…" }
  },
  "unificado": [ "Las cuatro funciones se integran alrededor de una memoria de trabajo común, …", "Hay dos atajos, …" ],
  "figura_unificada": "/figuras/prototipo_unificado.png",
  "conclusion": "Acompaña muestra que la bioinspiración no es una metáfora: …",
  "referencias": [ "Atkinson, R. C., y Shiffrin, R. M. (1968). …", "… 11 referencias APA, sin asteriscos …" ],
  "referencias_apa": [ [ { "t": "Atkinson, R. C., … (Eds.), " }, { "t": "The psychology of learning and motivation", "cursiva": true }, { "t": " (Vol. 2, pp. 89–195). Academic Press. " }, { "t": "https://doi.org/10.1016/S0079-7421(08)60422-3", "url": "https://doi.org/10.1016/S0079-7421(08)60422-3" } ], "…" ],
  "modelo_alto_nivel": "El prototipo trabaja con cinco objetos y sus atributos: Persona (id, rostro, ánimo), Toma (…) …",
  "modelo_objetos": [ { "nombre": "Persona", "atributos": ["id", "rostro", "ánimo"] }, "… 5 objetos …" ],
  "pie_unificado": { "numero": 5, "titulo": "Integración de las cuatro funciones en el prototipo Acompaña.", "nota": "Elaboración propia." },
  "enunciado": { "pasos": [ "Elegir un problema real.", "… 7 pasos …" ],
                 "suma_puntos": [ "Nombrar tecnologías de IA concretas.", "… 4 criterios …" ],
                 "formato": "5 páginas como máximo, Calibri 12, interlineado 1,5. No hace falta código." },
  "actualizado_en": "2026-12-06T18:00:00Z"
}
```

Solo la clave `reflejo` de la función motora es opcional. Todo el texto es el de `fuente/contenido.py`, sin reescribir.

## GET `/cumplimiento`

Lista de 17 requisitos, en este orden: P1–P7 («Los 7 pasos»), S1–S4 («Suma puntos») y F1–F6 («Formato»). Cada uno trae `aviso`
(true solo en F6: se mide y se muestra, pero no cuenta como falla). Si no hay .docx en la
carpeta de entregables, F1–F6 no se emiten (ver `research.md`, R11 sobre S2).

```json
[
  { "id": "P1", "grupo": "Los 7 pasos", "texto": "1. Elegir un problema real", "cumplido": true,
    "evidencia": "Adherencia a los medicamentos de personas mayores que viven solas, en la sección 1 del documento",
    "ruta": "/problema" },
  { "id": "P5", "grupo": "Los 7 pasos", "texto": "5. Describir cada modelo con su esquema", "cumplido": true,
    "evidencia": "5 figuras en el documento; en cada una el modelo natural va arriba", "ruta": "/funcion/memoria" },
  { "id": "S4", "grupo": "Suma puntos", "texto": "Citar en APA", "cumplido": true,
    "evidencia": "11 referencias, todas presentes en el documento; 11 con la cursiva APA medida en el .docx y 4 con DOI", "ruta": "/referencias" },
  { "id": "F1", "grupo": "Formato", "texto": "Extensión máxima de 5 páginas", "cumplido": true,
    "evidencia": "5 páginas en el PDF exportado por Word", "ruta": "/descargas" },
  { "id": "F2", "grupo": "Formato", "texto": "Cuerpo en Calibri 12 con interlineado 1,5", "cumplido": true, "aviso": false,
    "evidencia": "8598 de 8598 caracteres del cuerpo (texto corrido y referencias) en Calibri 12 a 1,5; estilo Normal: Calibri 12 pt · interlineado 1,5; fuentes del PDF: Calibri, Calibri-Bold, Calibri-Italic", "ruta": "/descargas" },
  { "id": "F6", "grupo": "Formato", "texto": "Tabla, pies de figura y cabecera con letra menor (aviso informativo)", "cumplido": true, "aviso": true,
    "evidencia": "tabla: Calibri 10 pt · interlineado 1 · pies de figura: Calibri 10/12 pt · interlineado 1 · …", "ruta": "/descargas" }
]
```

| Id | Qué comprueba |
|---|---|
| P1 | El primer párrafo del problema aparece en el .docx y trae la cita de la OMS (2003) |
| P2 | La tabla 1 del .docx tiene una fila por función computacional (cuatro) y coinciden con el portal |
| P3 | Las cuatro funciones de los integrantes son distintas y cada nombre está en el título de su apartado 2.1 a 2.4 |
| P4 | El modelo de cada función aparece en el .docx, en cuatro párrafos «Modelo cognitivo» |
| P5 | El .docx tiene al menos 5 imágenes, el pie «Adaptado de…» de las figuras 1 a 4 y el modelo de cada función |
| P6 | El algoritmo de cada función aparece en el .docx, en cuatro párrafos «Transferencia a la IA», con cinco pasos por figura |
| P7 | La sección 3, los dos párrafos de integración y el pie de la figura 5 aparecen en el .docx |
| S1 | Las tecnologías de IA de cada función y la frase «Tecnologías:» de la integración aparecen en el .docx |
| S2 | El párrafo del modelo de alto nivel aparece en el .docx con sus cinco objetos, sus atributos «Objeto (a, b, c)» y sus relaciones |
| S3 | La función emoción está elegida y su modelo menciona el «marcador somático» |
| S4 | Hay al menos 8 referencias, todas en el .docx, con las cursivas APA medidas en los runs del .docx |
| F1 | Páginas del PDF ≤ 5 (`pypdf`) |
| F2 | Cuerpo (texto corrido y referencias) en Calibri 12 con interlineado 1,5, medido carácter por carácter en los párrafos del .docx (formato directo, estilo, Normal y tema); fuentes del PDF solo Calibri |
| F3 | Todos los bloques de texto del portal aparecen tal cual en un párrafo del .docx (encabezado, problema, tabla 1, funciones, pies, integración, modelo de alto nivel, conclusión y referencias) |
| F4 | El .docx tiene cinco imágenes y los pies Figura 1 a 5 están en el .docx y en el PDF |
| F5 | Los cuatro integrantes están en la cabecera y en el título de su apartado |
| F6 | Aviso informativo (`aviso: true`, siempre `cumplido`): tabla, pies de figura y cabecera van a 10 pt con interlineado sencillo |

«Aparece en el .docx» significa que el bloque completo, con espacios normalizados, está dentro de un párrafo del .docx
(`word/document.xml`).

## GET `/modelo`

Los cinco objetos del documento, sus relaciones, todos los parámetros del simulador, el vocabulario, los perfiles y los
escenarios de ejemplo. Claves de primer nivel: `objetos`, `relaciones`, `parametros`, `vocabulario`, `perfiles`,
`escenarios`.

```json
{
  "objetos": [ { "nombre": "Persona", "descripcion": "La persona mayor que vive sola y a quien el robot acompaña.",
                 "variables": [ "estado de ánimo: polaridad (negativa, neutra o positiva) e intensidad de 0 a 1",
                                "perfil de respuesta aprendido (acepta, se niega o se altera)" ] },
               "… Medicamento, Toma, Situación y Acción …" ],
  "relaciones": [ { "de": "Persona", "a": "Toma", "texto": "recibe", "cardinalidad": "1 a N" },
                  { "de": "Situación", "a": "Acción", "texto": "valora (marcador somático)", "cardinalidad": "1 a 3" },
                  "… 6 relaciones …" ],
  "parametros": { "alfa": 0.3, "umbral_malestar": 0.8, "bateria_baja": 20, "memoria_trabajo": 7,
                  "recompensa": { "acepto": 1.0, "se_nego": -0.4, "se_altero": -1.0 },
                  "costo": { "insistir": 0.0, "esperar": 0.05, "avisar": 0.15 },
                  "prior": { "positiva": { "insistir": 0.4, "esperar": 0.1, "avisar": 0.0 },
                             "neutra": { "insistir": 0.3, "esperar": 0.2, "avisar": 0.05 },
                             "negativa": { "insistir": 0.15, "esperar": 0.3, "avisar": 0.1 } },
                  "ajuste_negativa": { "insistir": -0.25, "esperar": 0.0, "avisar": 0.3 } },
  "vocabulario": { "acciones": ["insistir", "esperar", "avisar"], "resultados": ["acepto", "se_nego", "se_altero"],
                   "polaridades": ["negativa", "neutra", "positiva"], "franjas": ["manana", "tarde", "noche"],
                   "contactos": ["ninguno", "obstaculo", "contacto"], "medicamentos": ["Medicamento A", "Medicamento B"],
                   "etiquetas": { "insistir": "Insistir con calma", "esperar": "Esperar diez minutos",
                                  "avisar": "Avisar a la familia", "recargar": "Ir a recargar",
                                  "reposo": "Permanecer en reposo", "paro": "Paro inmediato" } },
  "perfiles": { "receptiva": { "nombre": "Receptiva", "descripcion": "Acepta casi siempre que se insista con calma.",
                               "accion_optima": "insistir" },
                "reacia": { "nombre": "Reacia", "descripcion": "Se niega si se insiste; la familia sí la convence.",
                            "accion_optima": "avisar" },
                "sensible": { "nombre": "Sensible", "descripcion": "Se altera si se insiste; con tiempo y espacio acepta.",
                              "accion_optima": "esperar" } },
  "escenarios": [ { "id": "normal", "nombre": "Toma sin novedad",
                    "descripcion": "Hora de la dosis, ánimo neutro, envase reconocido y batería llena.",
                    "escenario": { "hora_dosis": true, "franja": "manana", "polaridad": "neutra", "intensidad": 0.3,
                                   "envase_reconocido": true, "bateria": 90, "contacto": "ninguno" } },
                  "… ocho escenarios: normal, enojo, alegre, envase, malestar, reflejo, bateria, bateria_dosis …" ]
}
```

Los escenarios de ejemplo no incluyen `medicamento`; el simulador usa «Medicamento A» por defecto.

## POST `/simulador/paso`

Un ciclo del agente. No guarda nada.

```json
{ "escenario": { "hora_dosis": true, "franja": "tarde", "medicamento": "Medicamento A", "polaridad": "negativa",
                 "intensidad": 0.55, "envase_reconocido": true, "bateria": 80, "contacto": "ninguno" },
  "memoria": { "valores": {}, "visitas": {}, "episodios": [] } }
```

Rangos y vocabulario: `hora_dosis` y `envase_reconocido` booleanos; `franja` ∈ `manana` | `tarde` | `noche`; `medicamento` ∈
`Medicamento A` | `Medicamento B`; `polaridad` ∈ `negativa` | `neutra` | `positiva`; `intensidad` 0–1; `bateria` entero 0–100;
`contacto` ∈ `ninguno` | `obstaculo` | `contacto`. Todos los campos son opcionales; sin `escenario` se usa el de «Toma sin
novedad» con batería 80 y sin `memoria`, una memoria vacía. `memoria.valores`: hasta 200 situaciones, cada una con las
claves `insistir`, `esperar` y `avisar` numéricas; `memoria.visitas`: hasta 200 enteros; `memoria.episodios`: hasta 50
sucesos.

Respuesta 200 (`simulador.simular()` y la memoria recibida):

```json
{
  "situacion": { "clave": "Medicamento A|tarde|negativa_media", "quien": "persona mayor", "medicamento": "Medicamento A",
                 "franja": "tarde", "estado": "negativa_media" },
  "ruta": ["percepcion", "memoria", "emocion", "seleccion", "motora"],
  "omitidas": [],
  "atajo": null,
  "pasos": [ { "etapa": "percepcion", "titulo": "Percepción: a quién ve y qué envase tiene enfrente",
               "detalle": [ "Persona mayor identificada por sus rasgos faciales.", "Envase reconocido por forma, etiqueta y OCR.",
                            "Emoción detectada (rostro y voz): negativa, intensidad 0.55 (media)." ] },
             { "etapa": "emocion", "titulo": "Emoción: el marcador somático ordena las opciones",
               "detalle": [ "Situación nueva: valores iniciales según la polaridad (sesgo innato).", "1. Esperar diez minutos: +0.30",
                            "2. Avisar a la familia: +0.27", "3. Insistir con calma: +0.01" ] },
             "… memoria, selección y motora …" ],
  "pizarra": [ { "campo": "contacto", "valor": "sin contacto ni obstáculo", "escribe": "percepcion" },
               { "campo": "tomas anteriores", "valor": "0 en esta situación", "escribe": "memoria" },
               { "campo": "batería", "valor": "80 %", "escribe": "homeostasis" },
               { "campo": "opciones ordenadas", "valor": "esperar > avisar > insistir", "escribe": "emocion" } ],
  "opciones": [ { "accion": "esperar", "etiqueta": "Esperar diez minutos", "valor": 0.3, "descartada": false, "motivo": "", "rango": 1 },
                { "accion": "avisar", "etiqueta": "Avisar a la familia", "valor": 0.265, "descartada": false, "motivo": "", "rango": 2 },
                { "accion": "insistir", "etiqueta": "Insistir con calma", "valor": 0.0125, "descartada": false, "motivo": "", "rango": 3 } ],
  "valores_aprendidos": false,
  "metas": [ { "meta": "entregar_dosis", "etiqueta": "Entregar la dosis", "prioridad": 1.0, "motivo": "Hay una dosis pendiente en la agenda." },
             { "meta": "reposo", "etiqueta": "Permanecer en reposo", "prioridad": 0.1, "motivo": "Sin dosis pendiente ni necesidad de recargar." } ],
  "meta": "entregar_dosis",
  "accion": { "clave": "esperar", "etiqueta": "Esperar diez minutos", "via": "planificada" },
  "refuerzo_aplicable": true,
  "nota": "",
  "memoria": { "valores": {}, "visitas": {}, "episodios": [] }
}
```

Significado de los campos:

| Campo | Qué es |
|---|---|
| `ruta` | Etapas recorridas, entre `percepcion`, `memoria`, `emocion`, `seleccion` y `motora` |
| `omitidas` | Etapas que un atajo se salta: `["memoria", "emocion", "seleccion"]` con el reflejo, `["seleccion"]` con el malestar intenso, vacía en el camino completo |
| `atajo` | `null`, `"reflejo"` (contacto u obstáculo) o `"malestar"` (polaridad negativa con intensidad ≥ 0,8) |
| `pasos[]` | Rastro legible: `etapa`, `titulo` y `detalle[]` |
| `pizarra[]` | Lo que cada función escribió en la memoria de trabajo; `escribe` ∈ `percepcion`, `memoria`, `homeostasis`, `emocion` |
| `opciones[]` | Insistir, esperar y avisar ordenadas por valor; las descartadas por el veto (envase no reconocido) van al final con `motivo` |
| `valores_aprendidos` | `true` si la situación ya se vivió y los valores son los aprendidos; `false` si son el sesgo innato |
| `metas[]` | Metas del momento con su prioridad: `entregar_dosis`, `recargar`, `reposo` |
| `meta` | La meta ganadora, o `null` con el reflejo sin dosis |
| `accion.clave` | `insistir`, `esperar`, `avisar`, `recargar`, `reposo` o `paro` |
| `accion.via` | `planificada`, `atajo_malestar` o `reflejo` |
| `refuerzo_aplicable` | `true` solo si la acción es una opción del marcador (insistir, esperar o avisar) |
| `nota` | Aviso adicional (p. ej., «Hay malestar intenso: tras el paro se avisará a la familia.») |

Otros resultados con los escenarios de ejemplo: «Obstáculo en el camino» → `ruta` `["percepcion", "motora"]`, `atajo`
`"reflejo"`, `accion` `paro`; «Malestar intenso» → `ruta` `["percepcion", "memoria", "emocion", "motora"]`, `atajo`
`"malestar"`, `accion` `avisar` con `via` `atajo_malestar`; «Batería baja sin dosis» → `meta` `recargar` (prioridad 0.88) y
`accion` `recargar`.

Errores: sin cabecera, `403 {"detail": "Petición no permitida"}`; valor fuera del vocabulario o del rango,
`422 {"detail": [{"type": "literal_error", "loc": ["body", "escenario", "franja"], "msg": "Input should be 'manana', 'tarde' or
'noche'", …}]}`; fallos del propio simulador, `422 {"detail": "{mensaje}"}` (por ejemplo «polaridad desconocida»).

## POST `/simulador/refuerzo`

El resultado de la toma vuelve como refuerzo al marcador somático y como suceso a la memoria episódica. No guarda nada.

```json
{ "escenario": { "franja": "manana", "polaridad": "neutra" },
  "memoria": { "valores": {}, "visitas": {}, "episodios": [] },
  "accion": "insistir", "resultado": "acepto" }
```

`accion` ∈ `insistir` | `esperar` | `avisar` (obligatoria; «recargar», «paro» y «reposo» → 422); `resultado` ∈ `acepto` | `se_nego` |
`se_altero` (obligatorio). Escenario y memoria con las mismas reglas que en `/paso`.

Respuesta 200:

```json
{
  "memoria": { "valores": { "Medicamento A|manana|neutra": { "insistir": 0.51, "esperar": 0.2, "avisar": 0.05 } },
               "visitas": { "Medicamento A|manana|neutra": 1 },
               "episodios": [ { "n": 1, "situacion": "Medicamento A|manana|neutra", "accion": "insistir", "resultado": "acepto",
                                "recompensa": 1.0, "antes": 0.3, "despues": 0.51 } ] },
  "refuerzo": { "situacion": "Medicamento A|manana|neutra", "accion": "insistir", "resultado": "acepto", "recompensa": 1.0,
                "antes": 0.3, "despues": 0.51, "delta": 0.21, "visitas": 1,
                "formula": "Q ← Q + α·(r − Q) = +0.3000 + 0.3·(+1.00 − +0.3000) = +0.5100" },
  "opciones": [ { "accion": "insistir", "etiqueta": "Insistir con calma", "valor": 0.51, "descartada": false, "motivo": "", "rango": 1 },
                { "accion": "esperar", "etiqueta": "Esperar diez minutos", "valor": 0.2, "descartada": false, "motivo": "", "rango": 2 },
                { "accion": "avisar", "etiqueta": "Avisar a la familia", "valor": 0.05, "descartada": false, "motivo": "", "rango": 3 } ]
}
```

`recompensa` = recompensa del resultado (aceptó +1,0; se negó −0,4; se alteró −1,0) menos el costo de la acción (insistir 0;
esperar 0,05; avisar 0,15); `despues` = `antes + 0,3 · (recompensa − antes)`. Con `se_altero` tras `insistir`, `despues` es −0.09
y el orden pasa a esperar > avisar > insistir. La bitácora `episodios` conserva los 50 sucesos más recientes; `n` es el total
acumulado de visitas de todas las situaciones. `opciones` es el orden nuevo para el mismo escenario.

## POST `/simulador/entrenamiento` → GET `/simulador/entrenamiento/{eid}`

```json
{ "perfil": "reacia", "episodios": 200, "epsilon": 0.1, "semilla": 7 }
```

Rangos: `perfil` ∈ `receptiva` | `reacia` | `sensible` (por defecto `reacia`), `episodios` 20–500 (200), `epsilon` 0–0,5 (0,1),
`semilla` 0–2³¹−1 (7); fuera de rango → 422. Respuesta **202**: `{ "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "estado":
"pendiente" }`. Si la cola no está disponible: la fila queda en `error` y se responde 503 «La cola de trabajos no está
disponible».

Consulta (el ejemplo, ilustrativo, usa 20 episodios para abreviar la curva):

```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "estado": "completada",
  "parametros": { "perfil": "reacia", "episodios": 20, "epsilon": 0.1, "semilla": 7 },
  "error": null,
  "duracion_ms": 2,
  "creado_en": "2026-12-06T19:40:02Z",
  "completado_en": "2026-12-06T19:40:02Z",
  "resultado": {
    "perfil": "reacia", "episodios": 20, "semilla": 7, "epsilon": 0.1,
    "situacion": { "clave": "Medicamento A|manana|neutra", "quien": "persona mayor", "medicamento": "Medicamento A",
                   "franja": "manana", "estado": "neutra" },
    "curva": [ { "episodio": 10, "tasa_aceptacion": 0.7, "recompensa_media": 0.46,
                 "valores": { "insistir": -0.0664, "esperar": 0.2, "avisar": 0.6579 } },
               { "episodio": 20, "tasa_aceptacion": 0.8, "recompensa_media": 0.57,
                 "valores": { "insistir": -0.0664, "esperar": 0.2, "avisar": 0.516 } } ],
    "valores_finales": { "avisar": 0.516, "esperar": 0.2, "insistir": -0.0664 },
    "orden_final": ["avisar", "esperar", "insistir"],
    "accion_optima": "avisar",
    "esperado": { "insistir": -0.17, "esperar": 0.29, "avisar": 0.54 },
    "elegidas": { "insistir": 6, "esperar": 0, "avisar": 14 },
    "preferida": "avisar",
    "aprendio": true
  }
}
```

`curva` trae un punto cada 10 episodios (y uno al final); `tasa_aceptacion` y `recompensa_media` son del bloque, no
acumuladas; `valores` son los de la situación entrenada al cierre del bloque. `esperado` es la recompensa esperada de cada
opción para el perfil (probabilidades del perfil por las recompensas, menos el costo de la opción). `preferida` es la opción
más elegida en el último tercio de los episodios y `aprendio` es `preferida == accion_optima`. Con la misma semilla el
resultado es idéntico. Estados: `pendiente` → `completada` | `error` (con `"error": "No se pudo completar el entrenamiento."`).

## GET `/entregables`

```json
{
  "archivos": [ { "ruta": "documento/Actividad2_Grupal_Equipo2073F.pdf", "nombre": "Documento de la actividad (PDF)",
                  "tipo": "PDF", "criterio": "Entrega", "detalle": "El mismo documento en PDF, listo para leer",
                  "bytes": 490976, "sha256": "623e2749fbea3ab59c2c82479349efa1d88507eeef0ac43af2a2ddfb2eae5bca" } ],
  "total_bytes": 2216573,
  "entrega": { "ruta": "documento/Actividad2_Grupal_Equipo2073F_Entrega.zip", "tipo": "Paquete", "…": "…",
               "contenido": [ { "nombre": "Actividad2_Grupal_Equipo2073F.docx", "bytes": 429882 },
                              { "nombre": "Actividad2_Grupal_Equipo2073F.pdf", "bytes": 490976 },
                              { "nombre": "LEEME.md", "bytes": "…" } ],
               "leeme": "# Actividad 2 grupal. Diseño de un prototipo de IA bioinspirado …" },
  "ultimo_paquete": { "id": "…", "estado": "completada", "archivo": "…", "…": "…" },
  "recientes": [ { "id": "…", "estado": "completada", "…": "…" } ]
}
```

El catálogo trae 19 archivos: el .docx, el .pdf y el paquete de entrega (con LEEME), las cinco figuras del documento, los 9 diagramas y las 2 figuras isométricas (`figuras/…`). Nunca
la versión de revisión del equipo. `entrega` es el registro de tipo `Paquete` del catálogo con su contenido **leído del
propio ZIP**; `null` si no existe. Descarga: `/api/entregables/archivo?ruta={ruta}`; con `&ver=1` se sirve en línea.

## POST `/entregables/generar` → GET `/entregables/paquete/{id}`

Sin cuerpo. Valores ilustrativos. Respuesta **202**: `{ "paquete_id": "…" }`, o `{ "paquete_id": "…", "reutilizado": true }` si hay
uno pendiente de menos de 2 minutos o el último completado sigue vigente (posterior al catálogo desplegado y presente en el
volumen). Consulta:

```json
{ "id": "…", "estado": "completada",
  "archivo": "Acompana_Actividad2_Equipo2073F_20261206-194100_7c9e6679.zip",
  "n_archivos": 9, "bytes": 2100000, "sha256": "…", "error": null,
  "creado_en": "2026-12-06T19:41:00Z", "completado_en": "2026-12-06T19:41:01Z" }
```

Descarga: `/api/entregables/paquete/{id}/descargar`. El ZIP (carpeta `Acompana_Actividad2/`) incluye los archivos del catálogo con
su ruta y `MANIFIESTO_SHA256.txt` en formato de `sha256sum` (`{hash}  {ruta}`); `n_archivos` cuenta el manifiesto. Se conservan
los 3 paquetes más recientes.
