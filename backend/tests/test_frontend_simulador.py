"""El navegador no se ejecuta en las pruebas del backend: se comprueba, sobre el código fuente de Angular, que la página del
simulador cumple lo que el servidor da por hecho (el refuerzo va con el escenario que produjo el paso, y el error 429 se ve)."""
import re
from pathlib import Path

FRONT = Path(__file__).resolve().parents[2] / "frontend" / "src" / "app"
PAGINA = (FRONT / "paginas" / "simulador.ts").read_text(encoding="utf-8")
REFUERZO = (FRONT / "componentes" / "refuerzo.ts").read_text(encoding="utf-8")
MEMORIA = (FRONT / "core" / "memoria.ts").read_text(encoding="utf-8")


def test_el_refuerzo_se_liga_al_escenario_que_produjo_el_paso():
    uso = re.search(r"<app-refuerzo[^>]*/>", PAGINA).group(0)
    assert '[escenario]="escenario()"' not in uso, "el refuerzo recibiría el escenario que se está editando, no el del paso"
    assert "escenarioDelPaso()" in uso
    # y ese escenario se guarda con el paso, cuando llega la respuesta
    assert re.search(r"next: \(p\) => \{[^}]*escenarioDelPaso\.set\(escenario\)", PAGINA, re.S)


def test_el_refuerzo_se_deshabilita_mientras_se_recalcula():
    assert '[bloqueado]="desactualizado()"' in PAGINA
    # se marca desactualizado en cuanto cambia el escenario o la memoria (antes del antirrebote), no al enviar la petición
    efecto = PAGINA[PAGINA.index("effect(() =>"):PAGINA.index("this.temporizador = setTimeout")]
    assert "desactualizado.set(true)" in efecto
    assert "bloqueado()" in REFUERZO and re.search(r'\[disabled\]="enviando\(\) \|\| bloqueado\(\)"', REFUERZO)
    assert "if (this.bloqueado() || this.enviando()) return;" in REFUERZO, "el método también debe negarse a enviar"


def test_el_error_se_muestra_aunque_ya_haya_un_resultado():
    aside = PAGINA[PAGINA.index("<aside"):PAGINA.index("</aside>")]
    assert "error()" in aside and 'role="alert"' in aside and "calcular()" in aside, "el error debe verse junto a los controles, con reintento"
    assert "429" in PAGINA and "Demasiados cálculos seguidos" in PAGINA


def test_el_antirrebote_deja_margen_bajo_el_limite_de_traefik():
    ms = int(re.search(r"ANTIRREBOTE_MS = (\d+)", PAGINA).group(1))
    assert ms >= 300


def test_el_navegador_solo_conserva_claves_de_situacion_validas():
    assert "CLAVE_SITUACION" in MEMORIA and "claveSegura(e['situacion'])" in MEMORIA


def test_el_marcador_no_muestra_la_clave_interna_de_la_situacion():
    marcador = (FRONT / "componentes" / "marcador.ts").read_text(encoding="utf-8")
    assert "{{ paso().situacion.clave }}" not in marcador and "situacionLegible(" in marcador
    formato = (FRONT / "core" / "formato.ts").read_text(encoding="utf-8")
    assert "ánimo neutro" in formato


def test_formato_numerico_es_mx_sin_coma_decimal_a_mano():
    """es-MX usa punto decimal: ningún archivo del portal convierte el punto en coma ni usa otro idioma de formato."""
    for ruta in FRONT.rglob("*.ts"):
        codigo = ruta.read_text(encoding="utf-8")
        assert not re.search(r"replace\(\s*'\.'\s*,\s*','\s*\)", codigo), ruta.name
        assert not re.search(r"toLocale\w*\(\s*'es(-ES)?'", codigo), ruta.name
        assert "es-ES" not in codigo, ruta.name
