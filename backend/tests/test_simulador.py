"""El simulador sigue lo que describe fuente/contenido.py: percepción → memoria → emoción → selección → motora,
con el marcador somático como parte central y dos atajos (reflejo de paro y malestar intenso)."""
import copy

import pytest

from app import simulador as S

BASE = S.Escenario()  # toma sin novedad: ánimo neutro, envase reconocido, batería 80 %


def esc(**cambios):
    return S.Escenario(**{**BASE.__dict__, **cambios})


# ── Marcador somático: ordena las opciones ───────────────────────────────────────────────────────
def test_marcador_ordena_las_tres_opciones_por_valor(memoria):
    r = S.simular(esc(), memoria)
    assert [o["accion"] for o in r["opciones"]] == ["insistir", "esperar", "avisar"]  # sesgo innato neutro
    valores = [o["valor"] for o in r["opciones"]]
    assert valores == sorted(valores, reverse=True)
    assert [o["rango"] for o in r["opciones"]] == [1, 2, 3]
    assert not r["valores_aprendidos"]


@pytest.mark.parametrize("polaridad,primera", [("positiva", "insistir"), ("neutra", "insistir"), ("negativa", "esperar")])
def test_el_animo_cambia_el_orden_inicial(memoria, polaridad, primera):
    r = S.simular(esc(polaridad=polaridad, intensidad=0.5), memoria)
    assert r["opciones"][0]["accion"] == primera


def test_envase_no_reconocido_descarta_insistir(memoria):
    r = S.simular(esc(envase_reconocido=False), memoria)
    insistir = next(o for o in r["opciones"] if o["accion"] == "insistir")
    assert insistir["descartada"] and "Envase" in insistir["motivo"]
    assert r["opciones"][-1]["accion"] == "insistir"  # las descartadas van al final
    assert r["accion"]["clave"] == "esperar"  # la primera opción no descartada


def test_los_valores_son_por_situacion(memoria):
    e1, e2 = esc(franja="manana"), esc(franja="noche")
    m, _ = S.aplicar_refuerzo(e1, memoria, "insistir", "se_altero")
    assert S.simular(e1, m)["opciones"][0]["accion"] != "insistir"
    assert S.simular(e2, m)["opciones"][0]["accion"] == "insistir"  # otra situación: sigue el sesgo innato
    assert S.situacion(e1)["clave"] != S.situacion(e2)["clave"]


# ── Refuerzo ─────────────────────────────────────────────────────────────────────────────────────
def test_refuerzo_actualiza_con_la_regla_q_mas_alfa_por_r_menos_q(memoria):
    antes = S.prior(BASE)["insistir"]
    nueva, d = S.aplicar_refuerzo(BASE, memoria, "insistir", "acepto")
    r = S.RECOMPENSA["acepto"] - S.COSTO["insistir"]
    assert d["antes"] == pytest.approx(antes) and d["recompensa"] == pytest.approx(r)
    assert d["despues"] == pytest.approx(antes + S.ALFA * (r - antes), abs=1e-4)
    assert nueva["valores"][S.situacion(BASE)["clave"]]["insistir"] == pytest.approx(d["despues"])
    assert nueva["visitas"][S.situacion(BASE)["clave"]] == 1 and nueva["episodios"][-1]["resultado"] == "acepto"


def test_refuerzo_no_muta_la_memoria_de_entrada(memoria):
    copia = copy.deepcopy(memoria)
    S.aplicar_refuerzo(BASE, memoria, "esperar", "se_nego")
    assert memoria == copia


def test_un_resultado_malo_baja_el_valor_y_cambia_el_orden(memoria):
    m = memoria
    for _ in range(3):
        m, _d = S.aplicar_refuerzo(BASE, m, "insistir", "se_altero")
    r = S.simular(BASE, m)
    assert r["valores_aprendidos"] and r["opciones"][0]["accion"] == "esperar"
    assert next(o for o in r["opciones"] if o["accion"] == "insistir")["valor"] < 0


def test_un_resultado_bueno_sube_el_valor(memoria):
    m, d = S.aplicar_refuerzo(BASE, memoria, "avisar", "acepto")
    assert d["delta"] > 0
    m, d2 = S.aplicar_refuerzo(BASE, m, "avisar", "acepto")
    assert d2["despues"] > d["despues"]


def test_el_costo_de_la_accion_cuenta(memoria):
    assert S.recompensa("avisar", "acepto") < S.recompensa("insistir", "acepto")


def test_el_refuerzo_solo_acepta_las_opciones_del_marcador(memoria):
    for mala in ("paro", "recargar", "reposo"):
        with pytest.raises(S.ErrorSimulador):
            S.aplicar_refuerzo(BASE, memoria, mala, "acepto")
    with pytest.raises(S.ErrorSimulador):
        S.aplicar_refuerzo(BASE, memoria, "insistir", "gritó")


def test_la_bitacora_episodica_tiene_tope(memoria):
    m = memoria
    for _ in range(S.EPISODIOS_MAX + 10):
        m, _d = S.aplicar_refuerzo(BASE, m, "esperar", "acepto")
    assert len(m["episodios"]) == S.EPISODIOS_MAX


# ── Atajo 1: reflejo de paro, directo del sensor al motor ────────────────────────────────────────
@pytest.mark.parametrize("contacto", ["obstaculo", "contacto"])
def test_el_reflejo_de_paro_va_directo_al_motor(memoria, contacto):
    r = S.simular(esc(contacto=contacto), memoria)
    assert r["ruta"] == ["percepcion", "motora"]  # sin memoria, emoción ni selección
    assert set(r["omitidas"]) == {"memoria", "emocion", "seleccion"}
    assert r["atajo"] == "reflejo" and r["accion"] == {"clave": "paro", "etiqueta": "Paro inmediato", "via": "reflejo"}
    assert [p["etapa"] for p in r["pasos"]] == ["percepcion", "motora"]
    assert not r["refuerzo_aplicable"]


def test_el_reflejo_gana_incluso_con_malestar_intenso(memoria):
    r = S.simular(esc(contacto="contacto", polaridad="negativa", intensidad=0.95), memoria)
    assert r["accion"]["clave"] == "paro" and "avisará a la familia" in r["nota"]


# ── Atajo 2: malestar intenso salta la cola y avisa a la familia ─────────────────────────────────
def test_el_malestar_intenso_dispara_el_aviso(memoria):
    r = S.simular(esc(polaridad="negativa", intensidad=0.9), memoria)
    assert r["atajo"] == "malestar" and r["accion"]["clave"] == "avisar" and r["accion"]["via"] == "atajo_malestar"
    assert r["ruta"] == ["percepcion", "memoria", "emocion", "motora"] and r["omitidas"] == ["seleccion"]
    assert r["refuerzo_aplicable"]


def test_el_malestar_intenso_avisa_aunque_el_marcador_prefiera_otra_cosa(memoria):
    m = memoria
    e = esc(polaridad="negativa", intensidad=0.9)
    for _ in range(6):
        m, _d = S.aplicar_refuerzo(e, m, "avisar", "se_altero")  # el marcador aprende que avisar sale mal
    assert S.simular(e, m)["opciones"][0]["accion"] != "avisar"
    assert S.simular(e, m)["accion"]["clave"] == "avisar"  # pero el atajo salta la cola


@pytest.mark.parametrize("intensidad,intenso", [(0.79, False), (0.8, True), (1.0, True)])
def test_umbral_del_malestar(memoria, intensidad, intenso):
    r = S.simular(esc(polaridad="negativa", intensidad=intensidad), memoria)
    assert (r["atajo"] == "malestar") is intenso


def test_la_intensidad_alta_positiva_o_neutra_no_dispara_el_aviso(memoria):
    for pol in ("positiva", "neutra"):
        assert S.simular(esc(polaridad=pol, intensidad=1.0), memoria)["atajo"] is None


# ── Batería: motivo homeostático ─────────────────────────────────────────────────────────────────
def test_bateria_baja_sin_dosis_la_meta_es_recargar(memoria):
    r = S.simular(esc(hora_dosis=False, bateria=12), memoria)
    assert r["meta"] == "recargar" and r["accion"]["clave"] == "recargar"
    assert r["metas"][0]["meta"] == "recargar" and r["metas"][0]["prioridad"] == pytest.approx(0.88)
    assert not r["refuerzo_aplicable"]


def test_con_dosis_pendiente_la_recarga_queda_en_cola(memoria):
    r = S.simular(esc(hora_dosis=True, bateria=12), memoria)
    assert r["meta"] == "entregar_dosis" and r["accion"]["clave"] in S.ACCIONES
    por_meta = {m["meta"]: m["prioridad"] for m in r["metas"]}
    assert por_meta["entregar_dosis"] > por_meta["recargar"] > 0
    assert "en cola" in next(m for m in r["metas"] if m["meta"] == "recargar")["motivo"]


def test_bateria_suficiente_no_es_un_motivo(memoria):
    r = S.simular(esc(hora_dosis=False, bateria=S.BATERIA_BAJA + 1), memoria)
    assert r["meta"] == "reposo" and "recargar" not in [m["meta"] for m in r["metas"]]


def test_la_urgencia_crece_al_bajar_la_bateria(memoria):
    p = lambda b: next(m for m in S.simular(esc(hora_dosis=False, bateria=b), memoria)["metas"] if m["meta"] == "recargar")["prioridad"]  # noqa: E731
    assert p(5) > p(12) > p(20)


# ── Camino completo y validación ─────────────────────────────────────────────────────────────────
def test_camino_completo_pasa_por_las_cinco_funciones(memoria):
    r = S.simular(BASE, memoria)
    assert r["ruta"] == ["percepcion", "memoria", "emocion", "seleccion", "motora"] and r["omitidas"] == []
    assert [p["etapa"] for p in r["pasos"]] == r["ruta"]
    assert r["accion"]["via"] == "planificada" and r["accion"]["clave"] == "insistir"
    quien = {c["escribe"] for c in r["pizarra"]}
    assert {"percepcion", "memoria", "emocion", "homeostasis"} <= quien  # la pizarra es común


def test_determinista(memoria):
    assert S.simular(BASE, memoria) == S.simular(BASE, copy.deepcopy(memoria))


@pytest.mark.parametrize("campo,valor", [("polaridad", "furiosa"), ("franja", "madrugada"), ("contacto", "golpe"),
                                         ("intensidad", 1.5), ("bateria", 101), ("medicamento", "otro")])
def test_rechaza_valores_fuera_del_vocabulario(memoria, campo, valor):
    with pytest.raises(S.ErrorSimulador):
        S.simular(esc(**{campo: valor}), memoria)


# ── 12. La pizarra respeta la memoria de trabajo (como máximo MEMORIA_TRABAJO entradas, las más relevantes) ─────
def _ejemplos():
    from app import modelo
    return [(x["id"], S.Escenario(**x["escenario"])) for x in modelo.ESCENARIOS]


def test_la_pizarra_nunca_pasa_de_la_memoria_de_trabajo(memoria):
    for nombre, e in _ejemplos():
        assert len(S.simular(e, memoria)["pizarra"]) <= S.MEMORIA_TRABAJO, nombre


@pytest.mark.parametrize("contacto", ["ninguno", "obstaculo", "contacto"])
@pytest.mark.parametrize("polaridad,intensidad", [("neutra", 0.3), ("negativa", 0.5), ("negativa", 0.95), ("positiva", 0.9)])
@pytest.mark.parametrize("hora_dosis,bateria,envase", [(True, 90, True), (True, 10, False), (False, 12, True), (False, 70, True)])
def test_la_pizarra_cabe_en_siete_en_cualquier_escenario(memoria, contacto, polaridad, intensidad, hora_dosis, bateria, envase):
    e = esc(contacto=contacto, polaridad=polaridad, intensidad=intensidad, hora_dosis=hora_dosis, bateria=bateria, envase_reconocido=envase)
    assert len(S.simular(e, memoria)["pizarra"]) <= S.MEMORIA_TRABAJO


def test_la_pizarra_conserva_lo_que_decide_la_accion(memoria):
    campos = {c["campo"] for c in S.simular(BASE, memoria)["pizarra"]}
    assert {"opciones ordenadas", "emoción detectada", "agenda"} <= campos
    assert "persona" not in campos  # lo que nunca cambia es lo primero que se olvida


def test_el_envase_no_reconocido_y_la_bateria_baja_entran_en_la_pizarra(memoria):
    campos = {c["campo"] for c in S.simular(esc(envase_reconocido=False, bateria=10), memoria)["pizarra"]}
    assert {"envase", "batería"} <= campos


def test_la_pizarra_mantiene_el_orden_de_escritura_y_no_inventa_campos(memoria):
    completa = [c["campo"] for c in S._campos_pizarra(BASE, ("percepcion", "memoria", "emocion", "seleccion", "motora"), memoria)]
    recortada = [c["campo"] for c in S.simular(BASE, memoria)["pizarra"]]
    assert len(completa) > S.MEMORIA_TRABAJO >= len(recortada)
    assert recortada == [c for c in completa if c in recortada]


def test_la_pizarra_es_determinista_y_sin_empates_arbitrarios(memoria):
    assert S.simular(BASE, memoria)["pizarra"] == S.simular(BASE, copy.deepcopy(memoria))["pizarra"]
