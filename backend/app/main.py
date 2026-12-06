"""API REST — contrato en specs/001-acompana/contracts/api.md."""
import logging
import zipfile
from contextlib import asynccontextmanager
from typing import Annotated, Literal

import redis
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator

from . import consultas, cumplimiento, db, modelo, simulador
from .config import config

log = logging.getLogger("acompana")


@asynccontextmanager
async def ciclo_vida(_: FastAPI):
    yield
    db.cerrar()


# Sin documentación interactiva en producción: no se publica el mapa de la API
app = FastAPI(title="Acompaña · Robot bioinspirado", version="1.0.0", lifespan=ciclo_vida,
              docs_url=None, openapi_url=None, redoc_url=None)
app.add_middleware(CORSMiddleware, allow_origins=config().cors, allow_methods=["GET", "POST"],
                   allow_headers=["content-type", "x-requested-with"])

@app.exception_handler(RequestValidationError)
async def entrada_invalida(_: Request, exc: RequestValidationError):
    """422 sin devolver el valor recibido: un NaN o Infinity en `input` no se puede serializar y el 422 se volvía un 500."""
    detalle = [{"loc": list(e["loc"]), "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
    return JSONResponse({"detail": detalle}, status_code=422)


CABECERA_PORTAL = "portal-acompana"


def desde_el_portal(request: Request) -> None:
    """Las acciones que escriben exigen una cabecera propia: obliga a un preflight CORS, así que otra web no
    puede dispararlas desde el navegador de un visitante (solo se permite el origen del portal)."""
    if request.headers.get("x-requested-with") != CABECERA_PORTAL:
        raise HTTPException(403, "Petición no permitida")


def _contenido() -> dict:
    c = consultas.contenido()
    if not c:
        raise HTTPException(404, "El contenido de la actividad no está cargado")
    return c


# ── Salud ───────────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    estado = {"db": False, "redis": False}
    try:
        estado["db"] = db.uno("select 1 as ok")["ok"] == 1
    except Exception as e:
        log.warning("db no responde: %s", e)
    try:
        estado["redis"] = bool(redis.Redis.from_url(config().redis_url, socket_timeout=2).ping())
    except Exception as e:
        log.warning("redis no responde: %s", e)
    ok = all(estado.values())
    return JSONResponse({"status": "ok" if ok else "degradado", **estado}, status_code=200 if ok else 503)


# ── Contenido de la actividad ───────────────────────────────────────────────
@app.get("/api/contenido")
def contenido():
    """Textos del documento (de fuente/contenido.py), tal cual se entregaron."""
    return _contenido()


@app.get("/api/cumplimiento")
def get_cumplimiento():
    _contenido()
    return cumplimiento.requisitos()


@app.get("/api/modelo")
def get_modelo():
    """Los cinco objetos, sus relaciones, los parámetros del simulador y los escenarios de ejemplo."""
    return modelo.modelo()


# ── Simulador del agente (determinista, sin guardar nada en el servidor) ─────
class EscenarioIn(BaseModel):
    hora_dosis: bool = True
    franja: Literal["manana", "tarde", "noche"] = "manana"
    medicamento: Literal["Medicamento A", "Medicamento B"] = "Medicamento A"
    polaridad: Literal["negativa", "neutra", "positiva"] = "neutra"
    intensidad: float = Field(0.3, ge=0, le=1)
    envase_reconocido: bool = True
    bateria: int = Field(80, ge=0, le=100)
    contacto: Literal["ninguno", "obstaculo", "contacto"] = "ninguno"

    def a_escenario(self) -> simulador.Escenario:
        return simulador.Escenario(**self.model_dump())


Valor = Annotated[float, Field(strict=True, allow_inf_nan=False, ge=-10, le=10)]  # los Q reales están en [-1,2; 1]
Contador = Annotated[int, Field(strict=True, ge=0, le=10**9)]


class ValoresIn(BaseModel):
    """Los tres valores del marcador para una situación: ni uno menos, ni de más, ni infinitos."""
    model_config = ConfigDict(extra="forbid")
    insistir: Valor
    esperar: Valor
    avisar: Valor


def _clave_valida(clave: str) -> str:
    if clave not in simulador.CLAVES_SITUACION:
        raise ValueError(f"situación desconocida: {clave[:60]!r}")
    return clave


class EpisodioIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    n: Annotated[int, Field(strict=True, ge=0, le=10**9)]
    situacion: str
    accion: Literal["insistir", "esperar", "avisar"]
    resultado: Literal["acepto", "se_nego", "se_altero"]
    recompensa: Valor
    antes: Valor
    despues: Valor

    _situacion = field_validator("situacion")(_clave_valida)


class MemoriaIn(BaseModel):
    """La memoria del robot viaja con cada petición (el navegador la guarda): el servidor no guarda estado.
    Se valida por completo aquí para que lo inválido sea un 422 y nunca llegue al motor (donde sería un 500)."""
    model_config = ConfigDict(extra="forbid")
    valores: dict[str, ValoresIn] = Field(default_factory=dict, max_length=200)
    visitas: dict[str, Contador] = Field(default_factory=dict, max_length=200)
    episodios: list[EpisodioIn] = Field(default_factory=list, max_length=simulador.EPISODIOS_MAX)

    _claves = field_validator("valores", "visitas")(lambda d: {_clave_valida(k): v for k, v in d.items()})

    def a_dict(self) -> dict:
        return self.model_dump()


class PeticionPaso(BaseModel):
    escenario: EscenarioIn = Field(default_factory=EscenarioIn)
    memoria: MemoriaIn = Field(default_factory=MemoriaIn)


class PeticionRefuerzo(PeticionPaso):
    accion: Literal["insistir", "esperar", "avisar"]
    resultado: Literal["acepto", "se_nego", "se_altero"]


@app.post("/api/simulador/paso", dependencies=[Depends(desde_el_portal)])
def simulador_paso(p: PeticionPaso):
    """Un ciclo del agente: percepción → memoria → emoción → selección → motora (o un atajo)."""
    try:
        return {**simulador.simular(p.escenario.a_escenario(), p.memoria.a_dict()), "memoria": p.memoria.a_dict()}
    except simulador.ErrorSimulador as e:
        raise HTTPException(422, str(e)) from e


@app.post("/api/simulador/refuerzo", dependencies=[Depends(desde_el_portal)])
def simulador_refuerzo(p: PeticionRefuerzo):
    """El resultado de la toma vuelve como refuerzo al marcador somático y como suceso a la memoria episódica."""
    try:
        escenario, memoria_in = p.escenario.a_escenario(), p.memoria.a_dict()
        simulador.verificar_decision(escenario, memoria_in, p.accion)  # solo se refuerza lo que el motor decidió
        memoria, detalle = simulador.aplicar_refuerzo(escenario, memoria_in, p.accion, p.resultado)
    except simulador.ErrorSimulador as e:
        raise HTTPException(422, str(e)) from e
    nuevo = simulador.simular(p.escenario.a_escenario(), memoria)
    return {"memoria": memoria, "refuerzo": detalle, "opciones": nuevo["opciones"]}


# ── Entrenamiento del marcador somático (Celery) ────────────────────────────
class PeticionEntrenamiento(BaseModel):
    perfil: Literal["receptiva", "reacia", "sensible"] = "reacia"
    episodios: int = Field(200, ge=20, le=500)
    epsilon: float = Field(0.1, ge=0, le=0.5)
    semilla: int = Field(7, ge=0, le=2**31 - 1)


@app.post("/api/simulador/entrenamiento", status_code=202, dependencies=[Depends(desde_el_portal)])
def entrenar(peticion: PeticionEntrenamiento):
    from .tareas import entrenar_marcador

    parametros = peticion.model_dump()
    e = consultas.crear_entrenamiento(parametros)
    try:
        r = entrenar_marcador.apply_async(args=[e["id"], parametros], task_id=e["id"])
    except Exception as exc:
        log.exception("No se pudo encolar el entrenamiento")
        consultas.fallar_entrenamiento(e["id"], "La cola de trabajos no está disponible.")
        raise HTTPException(503, "La cola de trabajos no está disponible") from exc
    consultas.asignar_tarea_entrenamiento(e["id"], r.id)
    return {"id": e["id"], "estado": e["estado"]}


@app.get("/api/simulador/entrenamiento/{eid}")
def entrenamiento(eid: str):
    try:
        e = consultas.entrenamiento(eid)
    except Exception:
        e = None  # un id que no es uuid
    if not e:
        raise HTTPException(404, "Entrenamiento no encontrado")
    return e


# ── Entregables ─────────────────────────────────────────────────────────────
def _entrega(archivos: list[dict]) -> dict | None:
    """El paquete oficial de entrega, con su contenido leído del propio archivo (no de una lista fija)."""
    registro = next((a for a in archivos if a["tipo"] == "Paquete"), None)
    if not registro:
        return None
    ruta = config().dir_entregables / registro["ruta"]
    if not ruta.is_file():
        return None
    with zipfile.ZipFile(ruta) as z:
        contenido_zip = [{"nombre": i.filename.split("/", 1)[-1], "bytes": i.file_size} for i in z.infolist() if not i.is_dir()]
        leeme = next((z.read(i).decode() for i in z.namelist() if i.endswith("LEEME.md")), "")
    return {**registro, "contenido": contenido_zip, "leeme": leeme}


@app.get("/api/entregables")
def entregables():
    archivos = consultas.entregables()
    return {"archivos": archivos, "total_bytes": sum(a["bytes"] for a in archivos), "entrega": _entrega(archivos),
            "ultimo_paquete": consultas.ultimo_paquete(), "recientes": consultas.paquetes_recientes()}


# Tipo de contenido por extensión: el del sistema (mimetypes) no conoce .docx/.md/.yaml en la imagen del contenedor
TIPOS_ARCHIVO = {
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".md": "text/markdown; charset=utf-8",
    ".yaml": "text/plain; charset=utf-8",
    ".yml": "text/plain; charset=utf-8",
}


def tipo_de_archivo(destino) -> str | None:
    """Tipo propio de la extensión, o None para que FileResponse lo deduzca (pdf, zip, png, csv...)."""
    return TIPOS_ARCHIVO.get(destino.suffix.lower())


@app.get("/api/entregables/archivo")
def entregable_archivo(ruta: str, ver: bool = False):
    """Descarga (o muestra en línea, con ver=1) un archivo del catálogo. Solo se sirven rutas registradas."""
    registro = consultas.entregable_por_ruta(ruta)
    base = config().dir_entregables.resolve()
    destino = (base / ruta).resolve() if registro else None
    if not registro or base not in destino.parents or not destino.is_file():
        raise HTTPException(404, "Archivo no encontrado")
    if ver:
        return FileResponse(destino, media_type=tipo_de_archivo(destino), content_disposition_type="inline", filename=destino.name)
    return FileResponse(destino, media_type=tipo_de_archivo(destino), filename=destino.name)


@app.post("/api/entregables/generar", status_code=202, dependencies=[Depends(desde_el_portal)])
def entregables_generar():
    from .tareas import generar_entregable

    # Si el último sigue vigente (posterior al catálogo desplegado), se reutiliza
    ultimo = consultas.ultimo_paquete()
    if ultimo and (config().dir_paquetes / ultimo["archivo"]).is_file() and \
            ultimo["completado_en"].timestamp() > _version_catalogo():
        return {"paquete_id": ultimo["id"], "reutilizado": True}

    # La reserva es atómica: si ya se está generando uno (otra solicitud, otro worker), se reutiliza ese
    p, nuevo = consultas.reservar_paquete()
    if not nuevo:
        return {"paquete_id": p["id"], "reutilizado": True}
    try:
        r = generar_entregable.apply_async(args=[p["id"]], task_id=p["id"])
    except Exception as e:
        log.exception("No se pudo encolar el paquete")
        consultas.fallar_paquete(p["id"], "La cola de trabajos no está disponible.")
        raise HTTPException(503, "La cola de trabajos no está disponible") from e
    consultas.asignar_tarea_paquete(p["id"], r.id)
    return {"paquete_id": p["id"]}


def _version_catalogo() -> float:
    base = config().dir_entregables
    return max((f.stat().st_mtime for f in base.rglob("*") if f.is_file()), default=0.0)


@app.get("/api/entregables/paquete/{pid}")
def entregables_paquete(pid: str):
    try:
        p = consultas.paquete(pid)
    except Exception:
        p = None
    if not p:
        raise HTTPException(404, "Paquete no encontrado")
    return p


@app.get("/api/entregables/paquete/{pid}/descargar")
def entregables_descargar(pid: str):
    try:
        p = consultas.paquete(pid)
    except Exception:
        p = None
    if not p or p["estado"] != "completada":
        raise HTTPException(404, "El paquete no existe o todavía no está listo")
    destino = config().dir_paquetes / p["archivo"]
    if not destino.is_file():
        raise HTTPException(410, "El archivo del paquete ya no está en el servidor; genera uno nuevo")
    return FileResponse(destino, filename=p["archivo"], media_type="application/zip")
