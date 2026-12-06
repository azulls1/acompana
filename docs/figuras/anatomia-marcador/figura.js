/*
 * Figura viva: el marcador somático de Acompaña.
 * Tres rieles (insistir, esperar, avisar): la posición del carro es el valor aprendido Q de la situación. Al registrar
 * «aceptó», «se negó» o «se alteró», se alza una bandera en la recompensa r y el carro de la opción que el robot decidió
 * avanza hacia ella con Q ← Q + α(r − Q), α = 0.3. Los postes de sesgo marcan el valor con el que arranca la situación
 * según la polaridad del ánimo. Todo número sale de AcompanaModelo (modelo.js), el mismo cálculo que
 * backend/app/simulador.py. Sin módulos ni scripts en línea (CSP script-src 'self').
 * Teclas: A aceptó · N se negó · L se alteró · O olvida lo aprendido.
 * Parámetros de URL: ?quieto (sin recorrido automático ni animación).
 * postMessage (mismo origen): { tipo: "marcador", escenario: {…}, memoria: {…} } fija el escenario y la memoria del simulador.
 */
(function () {
  "use strict";
  const K = window.IsoKit;
  const M = window.AcompanaModelo;
  const stage = document.querySelector(".mc-stage");
  if (!K || !M || !stage) return;

  const GEO = JSON.parse(stage.getAttribute("data-geo"));
  const P = GEO.P;
  const svg = stage.querySelector("svg");
  const $ = (sel, raiz) => (raiz || svg).querySelector(sel);
  const $$ = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search);
  const calm = () => still.matches || params.has("quieto");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const qx = (q) => GEO.zeroX + q * GEO.scale;
  const f2 = (n) => n.toFixed(2);

  const fila = {};
  GEO.acciones.forEach((a, i) => {
    const g = (parte) => $(`[data-part="${parte}"][data-fila="${a}"]`);
    fila[a] = { i, y: GEO.filas[i], carro: g("carro"), resorte: g("resorte"), bandera: g("bandera"), sesgo: g("sesgo"), lampara: g("lampara"), q: 0, v: 0, s: 0, qDib: null, sDib: null };
  });
  const botones3d = $$('[data-part="boton"]', svg);
  const pegs = $$(".mc-peg", svg);
  const tarjeta = (p) => $(`[data-part="tarjeta-${p}"]`);
  const ui = {
    decision: document.querySelector('[data-lectura="decision"]'),
    formula: document.querySelector('[data-lectura="formula"]'),
    tomas: document.querySelector('[data-lectura="tomas"]'),
    intensidad: document.querySelector('[data-lectura="intensidad"]'),
    rango: document.querySelector("[data-intensidad]"),
    esquina: document.querySelector("[data-readout]"),
    contador: $('[data-part="contador"]'),
  };

  // ---------- estado ----------
  let e = M.escenario();
  let mem = M.memoriaVacia();
  let sim = M.simular(e, mem);
  let evento = null; // { a, r, edad, movido, antes, despues }
  let ultimo = null; // detalle del último refuerzo
  let reloj = 0, ultimoTick = 0, frame = 0, visible = false;
  let tour = !calm(), tourReloj = 0, tourPaso = 0, tocadoPorTour = false, idle = 0;
  const GUION = ["acepto", "acepto", "se_nego", "acepto", "se_altero", "acepto"];
  const PASO_TOUR = 3.4;

  const valores = () => M.valoresSituacion(e, mem).valores;
  const objetivoQ = () => valores();
  const estadoTexto = () => { const s = M.situacion(e); return s.estado.replace("_", " "); };

  function pintarTexto() {
    const sit = M.situacion(e);
    const v = M.valoresSituacion(e, mem);
    const set = (p, t) => { const el = tarjeta(p); if (el) el.textContent = t; };
    set("med", sit.medicamento);
    set("franja", M.FRANJA_TEXTO[sit.franja]);
    set("estado", estadoTexto());
    set("estatus", v.visitas ? "aprendida" : "situación nueva");
    if (ui.contador) ui.contador.textContent = `${v.visitas} ${v.visitas === 1 ? "toma" : "tomas"}`;
    ui.decision.textContent = sim.accion.etiqueta + (sim.atajo === "malestar" ? " (atajo por malestar intenso)" : "");
    ui.tomas.textContent = v.visitas ? `situación aprendida · ${v.visitas} ${v.visitas === 1 ? "toma" : "tomas"}` : "situación nueva · sesgo inicial según la polaridad";
    ui.formula.textContent = ultimo ? ultimo.formula : `Q ← Q + α(r − Q), α = ${M.fmt(M.ALFA, 1)}`;
    ui.intensidad.textContent = M.fmt(e.intensidad, 1);
    if (ui.esquina) ui.esquina.textContent = ultimo && evento ? `Q ${ultimo.accion}: ${M.fmt(ultimo.antes)} → ${M.fmt(ultimo.despues)}` : `decide: ${sim.accion.etiqueta}`;
    pegs.forEach((p) => p.toggleAttribute("data-on", p.getAttribute("data-pol") === e.polaridad));
    GEO.acciones.forEach((a) => {
      fila[a].carro.setAttribute("data-sel", a === sim.accion.clave ? "si" : "no");
      fila[a].lampara.toggleAttribute("data-on", a === sim.accion.clave);
    });
    $$("[data-med]").forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-med") === e.medicamento)));
    $$("[data-franja]").forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-franja") === e.franja)));
    $$("[data-pol]").forEach((b) => { if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", String(b.getAttribute("data-pol") === e.polaridad)); });
    if (document.activeElement !== ui.rango) ui.rango.value = String(e.intensidad);
  }

  function recalcular() {
    sim = M.simular(e, mem);
    pintarTexto();
    if (calm()) GEO.acciones.forEach((a) => { fila[a].q = valores()[a]; fila[a].v = 0; fila[a].s = M.prior(e)[a]; });
    run();
  }

  // ---------- dibujo ----------
  function resorte(a, ev, alfa) {
    const f = fila[a];
    if (!ev || alfa < 0.05) { if (f.resorte.firstChild) f.resorte.textContent = ""; return; }
    const x0 = qx(f.q), x1 = qx(ev.r);
    const dir = Math.sign(x1 - x0) || 1;
    const desde = x0 + dir * (GEO.carro.hw + 0.4), hasta = x1 - dir * 0.9;
    if (Math.abs(hasta - desde) < 3 || (hasta - desde) * dir <= 0) { f.resorte.textContent = ""; return; }
    const vueltas = Math.max(1.5, Math.abs(hasta - desde) / 5.5);
    const c = K.coil(desde, hasta, [f.y, 6], 2.3, vueltas, "x", P);
    f.resorte.innerHTML = `<g opacity="${alfa.toFixed(2)}">${K.lineSvg(c.back, { tone: "lo" })}${K.lineSvg(c.front, { tone: "mid" })}</g>`;
  }
  function dibujar() {
    GEO.acciones.forEach((a) => {
      const f = fila[a];
      if (f.qDib === null || Math.abs(f.q - f.qDib) > 1e-4) { f.qDib = f.q; f.carro.setAttribute("transform", K.translateAlong(P, [qx(f.q), 0, 0])); }
      if (f.sDib === null || Math.abs(f.s - f.sDib) > 1e-4) { f.sDib = f.s; f.sesgo.setAttribute("transform", K.translateAlong(P, [qx(f.s), 0, 0])); }
    });
    let alfa = 0;
    GEO.acciones.forEach((a) => {
      const f = fila[a];
      const mio = evento && evento.a === a;
      alfa = mio ? smooth(0, 0.3, evento.edad) * (1 - smooth(1.7, 2.2, evento.edad)) : 0;
      if (calm() && mio) alfa = evento.edad < 2.2 ? 1 : 0;
      f.bandera.setAttribute("opacity", alfa.toFixed(2));
      if (mio) {
        f.bandera.setAttribute("transform", K.translateAlong(P, [qx(evento.r), 0, -(1 - alfa) * 7]));
        const flag = $(".mc-bandera", f.bandera);
        if (flag) flag.toggleAttribute("data-neg", evento.r < 0);
      }
      resorte(a, mio ? evento : null, alfa);
    });
  }

  // ---------- bucle ----------
  function tick(now) {
    const dt = ultimoTick ? Math.min((now - ultimoTick) / 1000, 1 / 30) : 1 / 60;
    ultimoTick = now;
    reloj += dt;
    let moviendo = false;
    if (tour && !calm()) {
      tourReloj += dt;
      if (tourReloj >= PASO_TOUR) {
        tourReloj = 0;
        if (tourPaso < GUION.length) { aplicar(GUION[tourPaso++], true); }
        else { tourPaso = 0; mem = M.memoriaVacia(); ultimo = null; evento = null; recalcular(); }
      }
    }
    if (evento) {
      evento.edad += dt;
      if (!evento.movido && (evento.edad >= 0.45 || calm())) { evento.movido = true; mem = evento.memoria; sim = M.simular(e, mem); pintarTexto(); }
      if (evento.edad > 2.4) { evento = null; if (ui.esquina) ui.esquina.textContent = `decide: ${sim.accion.etiqueta}`; }
      else moviendo = true;
    }
    const meta = valores(), sesgo = M.prior(e);
    GEO.acciones.forEach((a) => {
      const f = fila[a];
      if (calm()) { f.q = meta[a]; f.v = 0; f.s = sesgo[a]; return; }
      // Q: resorte críticamente amortiguado (0.35 s); el sesgo: seguimiento exponencial
      const w = 1 / 0.35;
      for (let i = 0; i < 4; i++) { f.v += ((meta[a] - f.q) * w * w - 2 * w * f.v) * (dt / 4); f.q += f.v * (dt / 4); }
      if (Math.abs(meta[a] - f.q) < 3e-4 && Math.abs(f.v) < 3e-4) { f.q = meta[a]; f.v = 0; } else moviendo = true;
      f.s += (sesgo[a] - f.s) * (1 - Math.exp(-dt / 0.22));
      if (Math.abs(sesgo[a] - f.s) < 3e-4) f.s = sesgo[a]; else moviendo = true;
    });
    dibujar();
    frame = visible && (moviendo || (tour && !calm())) ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame && visible) { ultimoTick = 0; frame = requestAnimationFrame(tick); } };

  // ---------- acciones ----------
  function aplicar(resultado, delTour) {
    if (!delTour) tomarControl();
    const a = sim.accion.clave;
    if (!M.ACCIONES.includes(a)) return;
    const res = M.aplicarRefuerzo(e, mem, a, resultado);
    ultimo = res.detalle;
    if (delTour) tocadoPorTour = true;
    const boton = botones3d.find((b) => b.getAttribute("data-res") === resultado);
    if (boton) { boton.style.transform = K.translateAlong(P, [0, 0, -1.6]); setTimeout(() => { boton.style.transform = ""; }, 180); }
    evento = { a, r: res.detalle.recompensa, edad: 0, movido: false, memoria: res.memoria };
    ui.formula.textContent = res.detalle.formula;
    if (ui.esquina) ui.esquina.textContent = `Q ${a}: ${M.fmt(res.detalle.antes)} → ${M.fmt(res.detalle.despues)}`;
    if (calm()) { evento.movido = true; mem = res.memoria; sim = M.simular(e, mem); }
    pintarTexto();
    GEO.acciones.forEach((x) => { if (calm()) { fila[x].q = valores()[x]; } });
    run();
  }
  function tomarControl() {
    if (!tour) return;
    tour = false;
    if (tocadoPorTour) { mem = M.memoriaVacia(); ultimo = null; evento = null; tocadoPorTour = false; recalcular(); }
    clearTimeout(idle);
    idle = setTimeout(() => { if (!calm()) { tour = true; tourReloj = 0; tourPaso = 0; mem = M.memoriaVacia(); ultimo = null; evento = null; recalcular(); } }, 20000);
  }
  function cambiar(cambio) {
    tomarControl();
    e = M.escenario(Object.assign({}, e, cambio));
    recalcular();
  }

  // ---------- entrada ----------
  $$("[data-med]").forEach((b) => b.addEventListener("click", () => cambiar({ medicamento: b.getAttribute("data-med") })));
  $$("[data-franja]").forEach((b) => b.addEventListener("click", () => cambiar({ franja: b.getAttribute("data-franja") })));
  $$("button[data-pol]").forEach((b) => b.addEventListener("click", () => cambiar({ polaridad: b.getAttribute("data-pol") })));
  ui.rango.addEventListener("input", () => cambiar({ intensidad: Number(ui.rango.value) }));
  $$("button[data-res]").forEach((b) => b.addEventListener("click", () => aplicar(b.getAttribute("data-res"))));
  const olvidar = () => { tomarControl(); mem = M.memoriaVacia(); ultimo = null; evento = null; recalcular(); };
  $$('[data-accion="olvidar"]').forEach((b) => b.addEventListener("click", olvidar));
  botones3d.forEach((b) => b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); aplicar(b.getAttribute("data-res")); }));
  stage.addEventListener("keydown", (ev) => {
    const k = ev.key.toLowerCase();
    const mapa = { a: "acepto", n: "se_nego", l: "se_altero" };
    if (mapa[k]) { ev.preventDefault(); aplicar(mapa[k]); }
    else if (k === "o" || k === "r") { ev.preventDefault(); olvidar(); }
  });
  stage.addEventListener("pointerdown", () => { stage.focus({ preventScroll: true }); tomarControl(); });
  if (still.addEventListener) still.addEventListener("change", () => { if (still.matches) tour = false; recalcular(); });
  window.addEventListener("message", (ev) => {
    if (ev.origin !== location.origin || !ev.data || ev.data.tipo !== "marcador") return;
    try {
      tomarControl();
      if (ev.data.escenario) e = M.escenario(ev.data.escenario);
      if (ev.data.memoria && ev.data.memoria.valores && ev.data.memoria.visitas) mem = Object.assign(M.memoriaVacia(), ev.data.memoria);
      recalcular();
    } catch (_) { /* mensaje mal formado: se ignora */ }
  });

  // ---------- arranque ----------
  GEO.acciones.forEach((a) => { fila[a].q = valores()[a]; fila[a].s = M.prior(e)[a]; });
  pintarTexto();
  dibujar();
  if (calm()) tour = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
  } else { visible = true; run(); }
  if (window.parent !== window) window.parent.postMessage({ tipo: "marcador-listo" }, location.origin);
})();
