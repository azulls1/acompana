"""Tareas de Celery."""
import hashlib
import logging
import time
import zipfile
from datetime import datetime

from . import consultas, entrenamiento
from .celery_app import celery
from .config import config

log = logging.getLogger("acompana.tareas")
PAQUETES_CONSERVADOS = 3


@celery.task(name="acompana.entrenar_marcador")
def entrenar_marcador(entrenamiento_id: str, parametros: dict) -> dict:
    """Entrena el marcador somático con una persona simulada; deja la curva en Acompana_entrenamientos."""
    inicio = time.perf_counter()
    try:
        r = entrenamiento.entrenar(parametros["perfil"], episodios=parametros["episodios"],
                                   semilla=parametros["semilla"], epsilon=parametros["epsilon"])
    except Exception:
        # El detalle va al log del worker; al visitante solo un mensaje genérico
        log.exception("Fallo al entrenar %s", entrenamiento_id)
        consultas.fallar_entrenamiento(entrenamiento_id, "No se pudo completar el entrenamiento.")
        raise
    ms = int((time.perf_counter() - inicio) * 1000)
    consultas.completar_entrenamiento(entrenamiento_id, r, ms)
    consultas.purgar_entrenamientos()
    return {"aprendio": r["aprendio"], "duracion_ms": ms}


@celery.task(name="acompana.generar_entregable")
def generar_entregable(paquete_id: str) -> dict:
    """Empaqueta los entregables del catálogo (versión de entrega) en un ZIP con su manifiesto SHA-256."""
    try:
        cfg = config()
        archivos = consultas.entregables()
        cfg.dir_paquetes.mkdir(parents=True, exist_ok=True)
        nombre = f"Acompana_Actividad2_Equipo2073F_{datetime.now():%Y%m%d-%H%M%S}_{paquete_id[:8]}.zip"
        destino = cfg.dir_paquetes / nombre
        with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
            for a in archivos:
                z.write(cfg.dir_entregables / a["ruta"], arcname=f"Acompana_Actividad2/{a['ruta']}")
            z.writestr("Acompana_Actividad2/MANIFIESTO_SHA256.txt",
                       "".join(f"{a['sha256']}  {a['ruta']}\n" for a in archivos))
        sha = hashlib.sha256(destino.read_bytes()).hexdigest()
        consultas.completar_paquete(paquete_id, nombre, len(archivos) + 1, destino.stat().st_size, sha)
        _purgar(cfg.dir_paquetes)
        return {"archivo": nombre, "sha256": sha}
    except Exception:
        log.exception("Fallo al generar el paquete %s", paquete_id)
        consultas.fallar_paquete(paquete_id, "No se pudo generar el paquete.")
        raise


def _purgar(carpeta) -> None:
    """Conserva solo los últimos paquetes: borra registros viejos y cualquier ZIP que ya no esté registrado."""
    consultas.purgar_paquetes(PAQUETES_CONSERVADOS)
    vigentes = {p["archivo"] for p in consultas.paquetes_recientes(PAQUETES_CONSERVADOS + 5) if p.get("archivo")}
    for f in carpeta.glob("*.zip"):
        if f.name not in vigentes:
            f.unlink(missing_ok=True)
