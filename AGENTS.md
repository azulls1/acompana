# Acompaña · instrucciones para quien trabaje en el código

Lo lee cualquier persona o asistente antes de tocar el repositorio. Lo que decide el producto vive en `PRODUCT.md`; las reglas
que prevalecen sobre todo, en `.specify/memory/constitution.md`. **Última actualización: 6-dic-2026.**

## Alcance

Portal web de la **Actividad 2 grupal** de *Inteligencia Artificial y Computación Cognitiva* (UNIR México, maestría; Equipo 2073 F).
Presenta, simula y comprueba el diseño de Acompaña, un robot doméstico bioinspirado. Es un proyecto académico personal alojado
en el VPS iaGentek: no usa servicios de pago, modelos de lenguaje de terceros ni cuentas corporativas.
En vivo: https://acompana.iagentek.com.mx (desplegado desde el 6-dic-2026).

Dos capas que nunca se mezclan: la **propuesta académica** (texto del documento entregado, fuente única `fuente/contenido.py`) y el
**portal** (este software). Todo lo que el portal agrega se rotula «ampliación del portal».

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22 (standalone, signals, `httpResource`) · Tailwind CSS 4 · Forest Design System (`frontend/src/forest/`) |
| API | Python 3.11 · FastAPI · psycopg 3 con pool · pypdf |
| Trabajos | Celery 5.6 · Redis 7 (AOF activo, `noeviction`) |
| Datos | PostgreSQL 15 de Supabase maestría, tablas `Acompana_*`, rol `acompana_app`, RLS forzado |
| Despliegue | Docker Swarm (stack `acompana`) · Traefik v3 · nginx sin privilegios |

## Comandos

Desde `dev/`.

| Qué | Comando |
|---|---|
| Entorno de Python (una vez) | `python3 -m venv backend/.venv && backend/.venv/bin/pip install -r backend/requirements.txt -r backend/requirements-dev.txt` |
| Dependencias del frontend (una vez) | `cd frontend && npm ci` |
| Pruebas del backend | `cd backend && .venv/bin/python -m pytest -q` |
| Build del frontend | `cd frontend && npx ng build` |
| Guardián del estilo | `cd frontend && node herramientas/revisa-estilo-global.mjs` |
| **Todo junto (el mismo que el CI)** | `bash scripts/verificar.sh` (con `--e2e` añade el recorrido con navegador) |
| Portal en local sin Postgres ni Redis | `backend/.venv/bin/python scripts/servidor_local.py` y, en otra terminal, `cd frontend && npx ng serve --proxy-config proxy.local.json` |
| Ganchos de git (una vez por clon) | `git config core.hooksPath .githooks` |
| Despliegue | `bash deploy/deploy.sh` (datos del servidor en `deploy/.env.deploy`, fuera del repositorio) |

Una prueba en rojo bloquea el cambio. «Pendiente de pruebas» no es un estado de cierre.

## Restricciones

- **Fuente única:** el frontend no contiene texto académico ni cifras del documento; las muestra desde `/api/contenido`. Un cambio
  se hace en `../fuente/`, se regenera con `scripts/generar_semilla.py` y se despliega.
- **Estilo:** ningún color, tamaño, radio, sombra ni capa se escribe a mano fuera de `frontend/src/styles.css` y del kit Forest.
  El guardián (`herramientas/revisa-estilo-global.mjs`) lo rechaza. Las fichas están descritas en `docs/DISENO.md`, y una prueba
  comprueba que el documento y el maestro coinciden.
- **Simulador determinista:** `backend/app/simulador.py` no usa azar, reloj ni servicios externos.
- **Seguridad:** nada de credenciales en git; secreto de Swarm para el DSN; `deploy/.env.deploy` nunca se imprime ni se versiona;
  toda tabla nueva se reaplica con `db/migraciones/002_seguridad.sql`; las escrituras exigen `X-Requested-With: portal-acompana`.
- **Accesibilidad:** WCAG 2.2 AA, foco de 3 px, movimiento reducido respetado.
- **Idioma:** español de México en interfaz, mensajes, código y documentos.
- **Herramientas de asistencia:** no se nombran en lo versionado (`bash scripts/verificar.sh` lo comprueba).
- **Git:** commits pequeños, uno por arreglo y módulo; `git add` por ruta; sin `-A`.
- **Método:** Spec Kit (cómo y con qué evidencia) y BMad (qué y por qué); restauración en `docs/METODO.md`.
- No se toca `README.md` fuera de su propia fase.

## Fuente académica

Enunciado y material en `../enunciado/` y `../material/`; documento entregado en `../entregable/`; texto fuente en
`../fuente/contenido.py` (copia sincronizada en `fuente/`). Entrega: 11-ene-2027, 23:59, la sube un integrante por todo el equipo.
Modelos: Marr (1982) y Ellis y Young (1992), Atkinson y Shiffrin (1968) y Baddeley, control motor jerárquico, y el marcador
somático de Damasio (1994).

## Dónde vive todo

| Qué | Dónde |
|---|---|
| Producto | `PRODUCT.md` |
| Diseño visual | `docs/DISENO.md` |
| Método y restauración de herramientas | `docs/METODO.md` |
| Planeación (BMad) | `_bmad-output/planning-artifacts/` |
| Especificaciones (Spec Kit) | `specs/001-acompana/` |
| Constitución | `.specify/memory/constitution.md` |
| Despliegue | `deploy/` |
