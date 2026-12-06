"""Consultas SQL a las tablas Acompana_* de Supabase maestría."""
from .db import todos, uno


# ── Contenido académico (una fila con todo lo que sale de fuente/contenido.py) ──
def contenido() -> dict | None:
    fila = uno('''select datos, actualizado_en from "Acompana_contenido" where id = 'actividad2grupal' ''')
    return {**fila["datos"], "actualizado_en": fila["actualizado_en"]} if fila else None


# ── Entrenamientos del marcador somático (los ejecuta el worker de Celery) ──────────────────────
def crear_entrenamiento(parametros: dict) -> dict:
    from psycopg.types.json import Jsonb
    return uno('insert into "Acompana_entrenamientos" (parametros) values (%s) returning id::text, estado',
               (Jsonb(parametros),))


def asignar_tarea_entrenamiento(eid: str, task_id: str) -> None:
    uno('update "Acompana_entrenamientos" set task_id = %s where id = %s returning id', (task_id, eid))


def completar_entrenamiento(eid: str, resultado: dict, duracion_ms: int) -> None:
    from psycopg.types.json import Jsonb
    uno('''update "Acompana_entrenamientos" set estado = 'completada', resultado = %s, duracion_ms = %s,
           completado_en = now() where id = %s returning id''', (Jsonb(resultado), duracion_ms, eid))


def fallar_entrenamiento(eid: str, error: str) -> None:
    uno('''update "Acompana_entrenamientos" set estado = 'error', error = %s, completado_en = now()
           where id = %s returning id''', (error, eid))


def entrenamiento(eid: str) -> dict | None:
    return uno('''select id::text, estado, parametros, resultado, error, duracion_ms, creado_en, completado_en
                  from "Acompana_entrenamientos" where id = %s''', (eid,))


def purgar_entrenamientos(conservar: int = 200) -> None:
    uno('''with viejos as (select id from "Acompana_entrenamientos" order by creado_en desc offset %s)
           delete from "Acompana_entrenamientos" where id in (select id from viejos) returning 1''', (conservar,))


# ── Entregables y paquetes ──────────────────────────────────────────────────
def entregables() -> list[dict]:
    return todos('select ruta, nombre, tipo, criterio, detalle, bytes, sha256 from "Acompana_entregables" order by orden, ruta')


def entregable_por_ruta(ruta: str) -> dict | None:
    return uno('select ruta from "Acompana_entregables" where ruta = %s', (ruta,))


def crear_paquete() -> dict:
    return uno('insert into "Acompana_paquetes" default values returning id::text, estado')


def reservar_paquete() -> tuple[dict, bool]:
    """Reserva ATÓMICAMENTE el único paquete pendiente. Devuelve (paquete, nuevo): si otra solicitud ya lo reservó
    (índice único parcial «Acompana_paquetes_un_pendiente»), devuelve el de esa solicitud con nuevo=False.
    Consultar y luego insertar dejaba una ventana en la que dos solicitudes creaban dos ZIP a la vez."""
    # Un pendiente que nadie terminó (worker caído) deja de bloquear pasados dos minutos
    uno('''update "Acompana_paquetes" set estado = 'error', error = 'Se agotó el tiempo de espera del paquete.',
           completado_en = now() where estado = 'pendiente' and creado_en <= now() - interval '2 minutes' returning id''')
    for _ in range(3):
        nuevo = uno('insert into "Acompana_paquetes" default values on conflict do nothing returning id::text, estado')
        if nuevo:
            return nuevo, True
        en_curso = paquete_en_curso()  # lo reservó otra solicitud; si ya terminó entre una consulta y otra, se reintenta
        if en_curso:
            return en_curso, False
    raise RuntimeError("no se pudo reservar el paquete")


def asignar_tarea_paquete(pid: str, task_id: str) -> None:
    uno('update "Acompana_paquetes" set task_id = %s where id = %s returning id', (task_id, pid))


def completar_paquete(pid: str, archivo: str, n: int, bytes_: int, sha: str) -> None:
    uno('''update "Acompana_paquetes" set estado = 'completada', archivo = %s, n_archivos = %s, bytes = %s,
           sha256 = %s, completado_en = now() where id = %s returning id''', (archivo, n, bytes_, sha, pid))


def fallar_paquete(pid: str, error: str) -> None:
    uno('''update "Acompana_paquetes" set estado = 'error', error = %s, completado_en = now()
           where id = %s returning id''', (error, pid))


_COLS_PAQUETE = 'id::text, estado, archivo, n_archivos, bytes, sha256, error, creado_en, completado_en'


def paquete(pid: str) -> dict | None:
    return uno(f'select {_COLS_PAQUETE} from "Acompana_paquetes" where id = %s', (pid,))


def paquete_en_curso() -> dict | None:
    return uno(f'''select {_COLS_PAQUETE} from "Acompana_paquetes"
                   where estado = 'pendiente' and creado_en > now() - interval '2 minutes'
                   order by creado_en desc limit 1''')


def ultimo_paquete() -> dict | None:
    return uno(f'''select {_COLS_PAQUETE} from "Acompana_paquetes" where estado = 'completada'
                   order by completado_en desc limit 1''')


def paquetes_recientes(n: int = 5) -> list[dict]:
    return todos(f'select {_COLS_PAQUETE} from "Acompana_paquetes" order by creado_en desc limit %s', (n,))


def purgar_paquetes(conservar: int) -> None:
    uno('''with viejos as (select id from "Acompana_paquetes" order by creado_en desc offset %s)
           delete from "Acompana_paquetes" where id in (select id from viejos) returning 1''', (conservar,))
