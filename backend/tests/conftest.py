"""Las pruebas no usan base de datos: el contenido sale de fuente/contenido.json (lo genera scripts/generar_semilla.py)
y los entregables de dev/entregables (los arma scripts/preparar_entregables.py)."""
import json
import os
import sys
from pathlib import Path

import pytest

DEV = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(DEV / "backend"))
os.environ.setdefault("DATABASE_URL", "postgresql://local/sin-base")  # el pool nunca se abre en las pruebas


@pytest.fixture
def contenido():
    return json.loads((DEV / "fuente" / "contenido.json").read_text(encoding="utf-8"))


@pytest.fixture
def sin_base(monkeypatch, contenido):
    """consultas.contenido() devuelve el JSON local y los entregables se leen de dev/entregables."""
    from app import config, consultas
    monkeypatch.setattr(consultas, "contenido", lambda: contenido)
    monkeypatch.setenv("ENTREGABLES_DIR", str(DEV / "entregables"))
    config.config.cache_clear()
    yield
    config.config.cache_clear()


@pytest.fixture
def memoria():
    from app import simulador
    return simulador.memoria_vacia()
