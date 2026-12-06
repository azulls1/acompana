# Quickstart — Portal Acompaña

Rutas relativas a la raíz del repositorio (`dev/`, remoto `github.com/azulls1/acompana`, rama `main`). La fuente académica está
un nivel arriba, en `../fuente/contenido.py`; `scripts/generar_semilla.py` la copia a `dev/fuente/` para que un clon se pueda
reproducir solo.

## Requisitos

Python 3.11 · Node 22+ (la imagen usa Node 24) + npm · para desplegar (hecho el 6-dic-2026):
Docker en el servidor, acceso SSH y `deploy/.env.deploy` (plantilla en `deploy/.env.deploy.ejemplo`, fuera del repositorio).

## 1. Pruebas del backend (sin base de datos)

```bash
cd backend
python3.11 -m venv .venv && .venv/bin/pip install -r requirements.txt -r requirements-dev.txt
.venv/bin/python -m pytest -q
# → todas en verde: test_simulador.py, test_entrenamiento.py, test_cumplimiento.py y test_api.py
```

Las pruebas leen el contenido de `fuente/contenido.json` y los entregables de `entregables/`; si se cambió la fuente,
regenerarlos antes:

```bash
python3 scripts/generar_semilla.py        # → db/migraciones/003_contenido.sql, fuente/contenido.json y docs/figuras/
python3 scripts/preparar_entregables.py   # → entregables/ y db/catalogo_entregables.sql (requiere ../entregable/)
```

`preparar_entregables.py` toma la versión de **entrega** (`Actividad2_Grupal_Equipo2073F.docx` y `.pdf`); la versión de revisión del
equipo no entra al catálogo.

## 2. Portal completo en local, sin Postgres ni Redis

`scripts/servidor_local.py` levanta la misma API de `backend/app` con las consultas en memoria (contenido de
`fuente/contenido.json`, catálogo de `db/catalogo_entregables.sql`) y Celery en modo inmediato, así que el simulador, el
entrenamiento y el ZIP funcionan igual que en producción.

```bash
# Terminal 1 — API en http://127.0.0.1:8000 (puerto con PUERTO=…)
backend/.venv/bin/python scripts/servidor_local.py

# Terminal 2 — frontend en http://localhost:4200 con /api hacia la API local
cd frontend && npm ci && npx ng serve --proxy-config proxy.local.json
```

Sin `--proxy-config proxy.local.json`, `ng serve` usa `proxy.conf.json`, que manda `/api` al dominio en vivo (`acompana.iagentek.com.mx`).
Los ZIP generados en local quedan en `.paquetes_local/`. `scripts/generar_semilla.py` crea el enlace
`frontend/public/figuras` → `docs/figuras` para que `ng serve` y `ng build` encuentren las figuras.

## 3. Comprobaciones antes de confirmar un cambio

Todo junto, con tabla OK/FALLA (la misma que el CI): `bash scripts/verificar.sh` (con `--e2e`, además el recorrido con navegador
sin ventana). Corrida del 6-dic-2026: 7 pasos en OK, pytest con 228 pruebas, e2e con 12 de 12. Por partes:

```bash
cd backend && .venv/bin/python -m pytest -q          # todas en verde
cd frontend && npx ng build                          # sin errores
curl -s localhost:8000/api/cumplimiento | jq 'map(select(.cumplido | not)) | length'
# → 0 (14 de 14 cumplen)
curl -s localhost:8000/api/modelo | jq '.parametros | {alfa, umbral_malestar, bateria_baja}'
# → {"alfa": 0.3, "umbral_malestar": 0.8, "bateria_baja": 20}
curl -s -X POST localhost:8000/api/simulador/paso -H 'X-Requested-With: portal-acompana' \
     -H 'Content-Type: application/json' \
     -d '{"escenario":{"franja":"tarde","polaridad":"negativa","intensidad":0.55}}' \
     | jq '{ruta, accion: .accion.clave, opciones: [.opciones[] | {accion, valor}]}'
# → ruta de 5 etapas, accion "esperar", opciones esperar 0.3 · avisar 0.265 · insistir 0.0125
curl -s -X POST localhost:8000/api/simulador/refuerzo -H 'X-Requested-With: portal-acompana' \
     -H 'Content-Type: application/json' \
     -d '{"accion":"insistir","resultado":"acepto"}' | jq '.refuerzo.formula'
# → "Q ← Q + α·(r − Q) = +0.3000 + 0.3·(+1.00 − +0.3000) = +0.5100"
curl -s -X POST localhost:8000/api/simulador/entrenamiento -H 'X-Requested-With: portal-acompana' \
     -H 'Content-Type: application/json' -d '{"perfil":"reacia","episodios":200,"epsilon":0.1,"semilla":7}'
# → 202 {"id": "…", "estado": "pendiente"}; luego GET /api/simulador/entrenamiento/{id}
```

## 4. Cambiar el contenido académico

1. Editar **solo** `../fuente/contenido.py` (los textos). Los parámetros del simulador viven en `backend/app/simulador.py` y
   `backend/app/entrenamiento.py`, no en la fuente.
2. `python3 ../fuente/construir.py` (regenera las cinco figuras, la versión de entrega y la de revisión del equipo, y valida 5
   páginas como máximo y solo Calibri).
3. `python3 scripts/generar_semilla.py && python3 scripts/preparar_entregables.py` (o directamente `deploy/deploy.sh`, que los
   corre).
4. Correr las pruebas y revisar la página *Cumplimiento*.

## 5. Despliegue en producción — HECHO el 6-dic-2026

El portal está **en vivo** en `https://acompana.iagentek.com.mx` (TAG `70633de25718`, los 4 servicios 1/1). Para un clon nuevo,
una sola vez: copiar `deploy/.env.deploy.ejemplo` a `deploy/.env.deploy` y llenar `DOMINIO`,
`VPS`, `PUERTO`, `LLAVE`, `DESTINO`, `ARCHIVO_SECRETOS`, `DB_SUPERUSUARIO` y `DB_CONTENEDOR`. La contraseña del rol
(`ACOMPANA_DB_PASSWORD`) se genera sola en el servidor la primera vez (archivo con permisos 600) y el secreto
`acompana_db_dsn_v1` lo crea `deploy.sh` si falta.

Cada despliegue, desde la raíz del repo:

```bash
deploy/deploy.sh
```

`deploy.sh`:

1. Toma `TAG=$(git rev-parse --short=12 HEAD)` (o fecha si no hay git) y le añade `-dirty` si hay cambios sin confirmar en
   `backend`, `frontend`, `deploy`, `db` o `docs`.
2. Regenera la semilla y los entregables.
3. Sincroniza el repo con `rsync` (sin `.git`, `.venv`, `node_modules`, `dist`, `.env.deploy`).
4. En el servidor aplica `001_esquema.sql`, `003_contenido.sql`, `catalogo_entregables.sql` y, al final, `002_seguridad.sql`.
5. Construye `acompana-backend:$TAG` (la usan `api` y `worker`) y `acompana-frontend:$TAG`; crea el secreto del DSN si falta.
6. `docker stack deploy -c deploy/stack.yml acompana` y fuerza la imagen nueva con `docker service update`.
7. Muestra réplicas e imagen de `acompana_api`, `_worker`, `_web` y `_redis`, el estado de los contenedores, el código HTTP de
   la portada y `https://{dominio}/api/health`.

El límite de cuerpo de la API en Traefik (`acompana-cuerpo`) es de 65 536 bytes: alcanza para la memoria más grande que acepta
el simulador (research R10).

Rollback: `git checkout SHA_ANTERIOR && deploy/deploy.sh` (`api` y `web` usan `update_config` con `failure_action: rollback`).

Redis: la API y el worker usan `redis://acompana_redis:6379`; en `iagenteknet` el nombre corto `redis` resolvería al servicio de
otro stack.

## 6. Verificación de seguridad (sobre el despliegue en vivo)

Estado al 6-dic-2026: `/api/health` 200, TLS válido, `X-Robots-Tag: noindex, nofollow` y la 404 nueva servidos; los privilegios de
`Acompana_*` comprobados en la base (sin permisos para `anon`, `authenticated`, `service_role` ni `PUBLIC`). La consulta REST con
la llave `anon` (primer comando de abajo) queda por ejecutar con esa llave.

```bash
# anon de Supabase no ve filas (SC-007)
curl -s "https://${SUPABASE_MAESTRIA}/rest/v1/Acompana_contenido" -H "apikey: $ANON_KEY"   # → [] o 401/403
# escritura sin cabecera → 403
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://acompana.iagentek.com.mx/api/simulador/paso
# cabeceras
curl -sI https://acompana.iagentek.com.mx | grep -iE 'strict-transport|content-security|x-content-type'
# sin documentación interactiva → 404
curl -s -o /dev/null -w '%{http_code}\n' https://acompana.iagentek.com.mx/api/docs
# cuerpo mayor a 65536 bytes en un POST → 413
```
