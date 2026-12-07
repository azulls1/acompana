# Data Model — Fase 1

PostgreSQL 15 de Supabase maestría, esquema `public`. Cuatro tablas con prefijo `Acompana_` (los nombres se citan entre
comillas dobles por la mayúscula). Migraciones: `db/migraciones/001_esquema.sql`, `002_seguridad.sql` y `003_contenido.sql`
(generada), más `db/catalogo_entregables.sql` (generado). Todas son idempotentes.

**Quién escribe**: `Acompana_contenido` la llena `003_contenido.sql` (de `scripts/generar_semilla.py`) y
`Acompana_entregables`, `db/catalogo_entregables.sql` (de `scripts/preparar_entregables.py`); `deploy.sh` aplica ambos con
el administrador de la base. La API solo las lee. `Acompana_entrenamientos` y `Acompana_paquetes` las escribe la API
(insertar) y el worker (actualizar).

**Lo que no se guarda**: la memoria del robot (valores aprendidos, veces vividas y sucesos), los escenarios del simulador,
sus rastros y el cumplimiento se calculan en la API o viven en el navegador (principio II y VII). No se guardan IP ni datos
de visitantes.

```mermaid
erDiagram
  Acompana_contenido ||..o{ Acompana_entrenamientos : "situación por defecto de"
  Acompana_entregables ||..o{ Acompana_paquetes : "se empaquetan en"
```

(Relaciones lógicas, sin claves foráneas: el entrenamiento copia sus parámetros y el paquete copia los archivos en el ZIP.)

## 1. `Acompana_contenido` — una sola fila

| Columna | Tipo | Restricciones / origen |
|---|---|---|
| `id` | text | PK, `check (id = 'actividad2grupal')` |
| `datos` | jsonb | not null · todo el contenido (ver estructura) |
| `actualizado_en` | timestamptz | not null, `default now()`; se renueva en cada carga |

Estructura de `datos` (la arma `generar_semilla.construir()`):

| Clave | Contenido | Origen |
|---|---|---|
| `encabezado` | actividad, asignatura, universidad, título, equipo, profesora, fecha | `contenido.ENCABEZADO` |
| `titular` | integrante dueño del portal (Adonai Samael Hernández Mata) | `contenido.TITULAR` |
| `integrantes[]` | `{nombre, funcion, funcion_nombre, titulo, modelo, titular}` × 4 | `contenido.INTEGRANTES`, `FUNCIONES`, `TABLA_FUNCIONES` |
| `aviso_reparto` | el reparto de funciones es una propuesta que el equipo revisa | `AVISO_REPARTO` de `generar_semilla.py` |
| `problema[]` | dos párrafos del planteamiento | `contenido.PROBLEMA` |
| `tabla_funciones[]` | `{funcion, bioinspiracion, modelo, responsable}` × 4 (tabla 1) | `contenido.TABLA_FUNCIONES` |
| `funciones` | `percepcion`, `motora`, `memoria`, `emocion`; cada una con `titulo`, `modelo`, `algoritmo`, `tecnologias`, `natural[5]`, `artificial[5]`, `nombre`, `figura` (`/figuras/funcion_{clave}.png`) y, solo en la motora, `reflejo` | `contenido.FUNCIONES` + `NOMBRE_FUNCION` |
| `unificado[]` | dos párrafos del diagrama unificado | `contenido.UNIFICADO` |
| `figura_unificada` | `/figuras/prototipo_unificado.png` | `generar_semilla.py` |
| `conclusion` | párrafo de conclusión | `contenido.CONCLUSION` |
| `referencias[]` | 11 referencias APA en texto plano (sin los `*` de la cursiva) | `contenido.REFERENCIAS` |
| `referencias_apa[]` | las mismas 11 partidas en tramos `{t, cursiva?, url?}`: cursivas APA 7 y enlaces a los DOI | `generar_semilla.py` |
| `modelo_alto_nivel` | párrafo del esbozo con objetos, atributos y relaciones | `contenido.MODELO_ALTO_NIVEL` |
| `modelo_objetos[]` | `{nombre, atributos[]}` × 5, leídos del párrafo anterior | `generar_semilla.py` |
| `pie_unificado` y `funciones.*.pie` | `{numero, titulo, nota}` de cada figura (APA 7: «Adaptado de…») | `contenido.PIES` |
| `enunciado` | `{pasos[7], suma_puntos[4], formato}` | `ENUNCIADO` de `generar_semilla.py` |

Los textos van tal como los entrega `contenido.py`; los pasos `natural` y `artificial` conservan los saltos de línea
(`\n`) de las figuras. Las mismas claves se escriben en `fuente/contenido.json`, que usan las pruebas y el servidor local.

## 2. `Acompana_entrenamientos`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | uuid | PK, `default gen_random_uuid()` (también es el id de la tarea de Celery) |
| `task_id` | text | null · id de Celery |
| `estado` | text | not null, `default 'pendiente'`, `check (estado in ('pendiente','completada','error'))` |
| `parametros` | jsonb | not null · `{perfil, episodios, epsilon, semilla}` |
| `resultado` | jsonb | null · salida de `entrenamiento.entrenar()`, ver `contracts/api.md` |
| `error` | text | null · mensaje genérico en español (el detalle va al log del worker) |
| `duracion_ms` | int | null |
| `creado_en` | timestamptz | not null, `default now()` |
| `completado_en` | timestamptz | null |

Índice `"Acompana_entrenamientos_creado"` sobre `(creado_en desc)`. El worker conserva los 200 más recientes
(`consultas.purgar_entrenamientos`).

## 3. `Acompana_entregables`

| Columna | Tipo | Restricciones |
|---|---|---|
| `ruta` | text | PK · relativa a `/app/entregables` en la imagen del backend |
| `nombre` | text | not null |
| `tipo` | text | not null · Documento, PDF, Paquete, Figura |
| `criterio` | text | not null · Entrega, Figuras |
| `detalle` | text | not null, `default ''` |
| `bytes` | bigint | not null |
| `sha256` | text | not null, `check (length(sha256) = 64)` |
| `orden` | smallint | not null, `default 0` |

`preparar_entregables.py` recalcula `bytes` y `sha256` en cada despliegue (dato medido, no escrito) y el catálogo se
reemplaza completo (`delete` + `insert` en una transacción). Contenido: 19 archivos, todos de la versión de **entrega** (documento, paquete, figuras del documento, 9 diagramas y 2 figuras isométricas):
`documento/Actividad2_Grupal_Equipo2073F.docx`, `.pdf` y `_Entrega.zip` (con el LEEME), y las cinco figuras
(`figuras/funcion_percepcion.png`, `funcion_motora.png`, `funcion_memoria.png`, `funcion_emocion.png` y
`prototipo_unificado.png`). La versión de revisión del equipo (`…_REVISION_EQUIPO`) no entra al catálogo.

## 4. `Acompana_paquetes`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | uuid | PK, `default gen_random_uuid()` |
| `task_id` | text | null |
| `estado` | text | not null, `default 'pendiente'`, `check (estado in ('pendiente','completada','error'))` |
| `archivo` | text | null · `Acompana_Actividad2_Equipo2073F_{fecha}_{id8}.zip` en el volumen `paquetes` |
| `n_archivos` | int | null · archivos del catálogo + `MANIFIESTO_SHA256.txt` |
| `bytes` | bigint | null |
| `sha256` | text | null |
| `error` | text | null |
| `creado_en` | timestamptz | not null, `default now()` |
| `completado_en` | timestamptz | null |

El worker conserva los 3 paquetes más recientes y borra del volumen cualquier ZIP que ya no esté registrado. Un paquete
`pendiente` de menos de 2 minutos, o el último completado posterior al catálogo desplegado, se reutiliza en lugar de generar
otro.

## Estructuras calculadas (no se guardan)

`backend/app/simulador.py`:

- **Escenario** (`dataclass` congelada, validada con `validar()`): `hora_dosis` (bool, por defecto `true`), `franja`
  (`manana` | `tarde` | `noche`), `medicamento` (`Medicamento A` | `Medicamento B`), `polaridad` (`negativa` | `neutra` |
  `positiva`), `intensidad` (0–1, por defecto 0,3), `envase_reconocido` (bool), `bateria` (0–100, por defecto 80) y
  `contacto` (`ninguno` | `obstaculo` | `contacto`).
- **Situación** (`situacion(e)`): `{clave, quien, medicamento, franja, estado}` con `clave = medicamento|franja|estado` y
  `estado` = `neutra` o `{polaridad}_{baja|media|alta}`.
- **Memoria del robot** (`memoria_vacia()`): `{valores: {clave: {insistir, esperar, avisar}}, visitas: {clave: n},
  episodios: [{n, situacion, accion, resultado, recompensa, antes, despues}]}`; hasta 200 situaciones y 50 sucesos.
  Vive en el navegador.
- **Opción** (`opciones(e, memoria)`): `{accion, etiqueta, valor, descartada, motivo, rango}`; las descartadas por el veto de
  seguridad van al final.
- **Meta** (`metas(e)`): `{meta, etiqueta, prioridad, motivo}` entre `entregar_dosis`, `recargar` y `reposo`.
- **Ciclo** (`simular(e, memoria)`): `{situacion, ruta, omitidas, atajo, pasos, pizarra, opciones, valores_aprendidos, metas,
  meta, accion: {clave, etiqueta, via}, refuerzo_aplicable, nota}`; `via` ∈ `planificada` | `atajo_malestar` | `reflejo`.
- **Refuerzo** (`aplicar_refuerzo(...)`): memoria nueva y `{situacion, accion, resultado, recompensa, antes, despues, delta,
  visitas, formula}`.

| Escenario de ejemplo | Ruta | Acción | Valores iniciales (insistir · esperar · avisar) |
|---|---|---|---|
| Toma sin novedad | percepción → memoria → emoción → selección → motora | Insistir con calma | 0,30 · 0,20 · 0,05 |
| Persona molesta (negativa 0,55) | las cinco etapas | Esperar diez minutos | 0,0125 · 0,30 · 0,265 |
| Persona de buen humor (positiva 0,6) | las cinco etapas | Insistir con calma | 0,40 · 0,10 · 0,00 |
| Envase no reconocido | las cinco etapas | Esperar diez minutos (insistir descartada) | 0,30 · 0,20 · 0,05 |
| Malestar intenso (negativa 0,92) | percepción → memoria → emoción → motora | Avisar a la familia | −0,08 · 0,30 · 0,376 |
| Obstáculo en el camino | percepción → motora | Paro inmediato | 0,30 · 0,20 · 0,05 |
| Batería baja sin dosis (12 %) | las cinco etapas | Ir a recargar | 0,30 · 0,20 · 0,05 |
| Batería baja con dosis pendiente | las cinco etapas | Insistir con calma | 0,30 · 0,20 · 0,05 |

`backend/app/entrenamiento.py`:

- **Perfil** (`PERFILES`): `{nombre, descripcion, insistir, esperar, avisar}` con las probabilidades (aceptó, se negó, se
  alteró) de cada opción.
- **Resultado del entrenamiento**: `{perfil, episodios, semilla, epsilon, situacion, curva[{episodio, tasa_aceptacion,
  recompensa_media, valores}], valores_finales, orden_final, accion_optima, esperado, elegidas, preferida, aprendio}`.

`backend/app/cumplimiento.py`: **Requisito** `{id, grupo, texto, cumplido, aviso, evidencia, ruta}`; los ids van de `P1` a `P7`, de
`S1` a `S4` y de `F1` a `F6` (17 en total; `aviso` es verdadero solo en F6).

`backend/app/modelo.py`: **Objeto** `{nombre, descripcion, variables[]}` × 5 (Persona, Medicamento, Toma, Situación,
Acción) y **Relación** `{de, a, texto, cardinalidad}` × 6.

## Seguridad (`002_seguridad.sql`)

```sql
-- rol propio (contraseña con -v app_password=…)
create role acompana_app login;            -- si no existe
alter role acompana_app set search_path = public;
grant usage on schema public to acompana_app;
-- para cada tabla t con prefijo Acompana_ (y cada secuencia):
revoke all on public."Acompana_t" from anon, authenticated;
alter table public."Acompana_t" enable row level security;
alter table public."Acompana_t" force row level security;
grant select, insert, update, delete on public."Acompana_t" to acompana_app;
create policy "Acompana_app_todo" on public."Acompana_t"
  for all to acompana_app using (true) with check (true);
```

`acompana_app` es `LOGIN`, sin `BYPASSRLS`. El archivo se reaplica al final de cada despliegue porque los privilegios por
defecto del esquema `public` de Supabase abren las tablas nuevas a `anon`/`authenticated`.

## Reglas de validación

- La API valida cada escenario, memoria y petición con Pydantic (vocabularios con `Literal`, rangos con `Field`) y el
  simulador vuelve a validar el escenario (`ErrorSimulador` → 422).
- `MemoriaIn` limita `valores` y `visitas` a 200 claves y `episodios` a 50 sucesos (`simulador.EPISODIOS_MAX`).
- Las restricciones `check` de la base rechazan estados y huellas inválidos; `003_contenido.sql` y el catálogo van en una
  transacción, así que si algo falla la carga se revierte completa.
