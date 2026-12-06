"""El marcador somático aprende, con una persona simulada, la mejor opción para cada perfil (determinista por semilla)."""
import pytest

from app import entrenamiento as E
from app import simulador as S


def test_la_misma_semilla_da_la_misma_curva():
    a, b = E.entrenar("reacia", 120, semilla=3), E.entrenar("reacia", 120, semilla=3)
    assert a == b and E.entrenar("reacia", 120, semilla=4) != a


@pytest.mark.parametrize("perfil,optima", [("receptiva", "insistir"), ("reacia", "avisar"), ("sensible", "esperar")])
def test_cada_perfil_tiene_una_opcion_optima_distinta(perfil, optima):
    assert E.accion_optima(perfil) == optima


@pytest.mark.parametrize("perfil", list(E.PERFILES))
def test_el_marcador_aprende_la_opcion_optima_en_casi_todas_las_semillas(perfil):
    """El refuerzo es ruidoso (α = 0,3 y resultados al azar): se pide que aprenda en al menos el 85 % de 40 semillas."""
    aprendio = sum(E.entrenar(perfil, 300, semilla=s)["aprendio"] for s in range(1, 41))
    assert aprendio >= 34, (perfil, aprendio)


@pytest.mark.parametrize("perfil", list(E.PERFILES))
def test_con_la_semilla_por_defecto_aprende(perfil):
    r = E.entrenar(perfil, 300)  # semilla = 7, la que usa el portal
    assert r["aprendio"] and r["preferida"] == E.accion_optima(perfil), r["elegidas"]


def test_la_aceptacion_mejora_con_la_experiencia():
    r = E.entrenar("reacia", 300, semilla=7)
    primera, ultima = r["curva"][0]["tasa_aceptacion"], sum(c["tasa_aceptacion"] for c in r["curva"][-5:]) / 5
    assert ultima > primera
    assert r["curva"][-1]["episodio"] == 300 and sum(r["elegidas"].values()) == 300


def test_los_valores_finales_se_acercan_a_la_recompensa_esperada():
    r = E.entrenar("receptiva", 500, semilla=1)
    mejor = r["accion_optima"]
    assert abs(r["valores_finales"][mejor] - r["esperado"][mejor]) < 0.25


def test_perfil_desconocido():
    with pytest.raises(S.ErrorSimulador):
        E.entrenar("agresiva")
