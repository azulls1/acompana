/*
 * Figura viva: el robot Acompaña por dentro.
 * Recorre las etapas del agente (percepción → memoria → emoción → selección → motora) y los dos atajos: el reflejo de paro
 * (del parachoques al brazo, sin pasar por memoria, emoción ni selección) y el aviso a la familia ante un malestar intenso.
 * Los textos de cada paso, la pizarra de siete elementos, los valores del marcador y la acción decidida salen de
 * AcompanaModelo (modelo.js), el mismo cálculo que backend/app/simulador.py. Sin módulos ni scripts en línea (CSP script-src 'self').
 * Teclas: ← → recorren las etapas · espacio pausa o reanuda el recorrido · 1, 2, 3 eligen la situación.
 * Parámetros de URL: ?escenario=normal|reflejo|malestar · ?paso=1…5 · ?quieto (fija la vista y no recorre solo).
 * postMessage (mismo origen): { tipo: "robot", escenario: {…}, memoria: {…}, paso: n } fija la situación del simulador.
 */
(function () {
  "use strict";
  const K = window.IsoKit;
  const T = window.IsoTorno;
  const M = window.AcompanaModelo;
  const B = window.AcompanaBrazo;
  const stage = document.querySelector(".rb-stage");
  if (!K || !T || !M || !B || !stage) return;

  const GEO = JSON.parse(stage.getAttribute("data-geo"));
  const ESC = JSON.parse(stage.getAttribute("data-escenarios"));
  const P = GEO.P;
  const svg = stage.querySelector("svg");
  const $ = (sel) => svg.querySelector(sel);
  const $$ = (sel, raiz) => Array.from((raiz || svg).querySelectorAll(sel));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search);
  const fijo = params.has("quieto") || params.has("paso");
  const calm = () => still.matches || params.has("quieto");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const f2 = (n) => n.toFixed(2);

  const ui = {
    titulo: document.querySelector('[data-lectura="titulo"]'),
    detalle: document.querySelector('[data-lectura="detalle"]'),
    pizarra: document.querySelector('[data-lectura="pizarra"]'),
    esquina: document.querySelector("[data-readout]"),
    escenarios: $$("[data-escenario]", document),
    etapas: $$("[data-etapa]", document),
    recorrido: document.querySelector('[data-accion="recorrido"]'),
    anterior: document.querySelector('[data-accion="anterior"]'),
    siguiente: document.querySelector('[data-accion="siguiente"]'),
  };
  const NOMBRE_ETAPA = { percepcion: "Percepción", memoria: "Memoria", emocion: "Emoción", seleccion: "Selección", motora: "Motora" };
  const COLOR_ESCRIBE = { percepcion: "percep", memoria: "memo", homeostasis: "homeo", emocion: "emo" };
  const COLOR_CARRIL = { ab: GEO.colores.percepcion, lp: GEO.colores.memoria, bd: GEO.colores.memoria, de: GEO.colores.emocion, bat: GEO.colores.homeostasis, ef: GEO.colores.seleccion, reflejo: GEO.colores.reflejo, familia: GEO.colores.familia };
  const MODULOS = { percepcion: ["A"], memoria: ["B", "C"], emocion: ["D"], seleccion: ["E", "H"], motora: ["F"] };
  const LAMPARA = { A: "lampara-A", B: "lampara-B", C: "lampara-C", D: "lampara-D", E: "lampara-E", F: "lampara-F" };

  // ---------- piezas ----------
  const halos = {};
  $$(".rb-halo").forEach((h) => { halos[h.getAttribute("data-mod")] = h; });
  const lamps = {};
  $$('[data-part^="lampara"]').forEach((l) => { lamps[l.getAttribute("data-part")] = l; });
  const baliza = $('[data-part="baliza"]');
  const bumper = $('[data-part="bumper"]');
  const brazoG = $('[data-part="brazo"]');
  const puntero = $('[data-part="puntero"]');
  const detentes = $$(".rb-detente");
  const capaPulsos = $('[data-capa="pulsos"]');
  const carriles = {};
  $$("[data-carril]").forEach((c) => { carriles[c.getAttribute("data-carril")] = c; });
  const tarjetas = $$('[data-part="tarjeta"]').map((g) => ({ g, txt: $('[data-part="texto-tarjeta"]', g) || g.querySelector("text"), a: 0, texto: "", fn: "memo" }));
  const descartes = $$('[data-part="descarte"]').map((g) => ({ g, txt: g.querySelector("text"), a: 0, texto: "" }));
  const cajones = $$('[data-part="cajon"]').map((g) => ({ g, d: 0, dDib: 0 }));
  const emoCarros = {};
  $$('[data-part="emo-carro"]').forEach((g) => { emoCarros[g.getAttribute("data-fila")] = { g, q: null, v: 0 }; });

  // carriles: longitud y punto a distancia s
  const lane = {};
  Object.entries(GEO.lanes).forEach(([n, pts]) => {
    const tramos = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); tramos.push(l); total += l; }
    lane[n] = { pts, tramos, total, alfa: 0, activo: false, ida: true };
  });
  function puntoCarril(l, s) {
    let d = clamp(s, 0, l.total);
    for (let i = 0; i < l.tramos.length; i++) {
      if (d <= l.tramos[i] || i === l.tramos.length - 1) { const t = l.tramos[i] ? d / l.tramos[i] : 0; return [l.pts[i][0] + (l.pts[i + 1][0] - l.pts[i][0]) * t, l.pts[i][1] + (l.pts[i + 1][1] - l.pts[i][1]) * t]; }
      d -= l.tramos[i];
    }
    return l.pts[l.pts.length - 1];
  }
  const NS = "http://www.w3.org/2000/svg";
  const PULSOS = 3;
  Object.entries(lane).forEach(([n, l]) => {
    l.dots = Array.from({ length: PULSOS }, () => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "rb-pulso");
      c.setAttribute("r", "2.6");
      c.setAttribute("fill", COLOR_CARRIL[n]);
      c.setAttribute("opacity", "0");
      capaPulsos.appendChild(c);
      return c;
    });
  });

  // ---------- estado ----------
  let esc = 0;
  let e = M.escenario(ESC[0].e);
  let mem = M.memoriaVacia();
  let sim = M.simular(e, mem);
  let paso = 0;
  let tour = !fijo && !still.matches;
  let pausado = !tour;
  let tourReloj = 0, reposoTimer = 0;
  let reloj = 0, ultimoTick = 0, frame = 0, visible = false;
  const arm = { a1: B.POSES.reposo[0], a2: B.POSES.reposo[1], v1: 0, v2: 0, dib1: null, dib2: null, meta: B.POSES.reposo.slice(), tau: 0.5, parado: false };
  const sel = { ang: GEO.sel.ang.reposo, meta: GEO.sel.ang.reposo, dib: null };
  const PASO_TOUR = 4.6;

  const etapaActual = () => sim.ruta[paso];
  const usa = (etapa) => sim.ruta.includes(etapa);
  const pasoDe = (etapa) => sim.ruta.indexOf(etapa);

  // ---------- el mundo según la etapa ----------
  function metas() {
    const et = etapaActual();
    const idx = paso;
    const reflejo = sim.atajo === "reflejo", malestar = sim.atajo === "malestar";
    const on = new Set(MODULOS[et] || []);
    // lo que ya corrió sigue conectado: los módulos de etapas anteriores quedan con su lámpara tenue (apagada)
    const activos = {};
    on.forEach((m) => { activos[m] = true; });
    const lanes = new Set();
    if (et === "memoria") { lanes.add("ab"); lanes.add("lp"); }
    if (et === "emocion") { lanes.add("bd"); if (malestar) lanes.add("familia"); }
    if (et === "seleccion") { lanes.add("de"); lanes.add("bat"); }
    if (et === "motora") { if (reflejo) lanes.add("reflejo"); else if (malestar) lanes.add("familia"); else lanes.add("ef"); }
    const g = {
      activos, lanes,
      paro: reflejo && et === "motora",
      bumper: reflejo,
      baliza: malestar && (et === "emocion" || et === "motora"),
      malestar: malestar && (et === "emocion" || et === "motora"),
    };
    // cajones: leer en memoria, escribir el suceso al final
    g.cajones = [0, 0, 0];
    if (et === "memoria") { g.cajones[2] = GEO.cajon.abre; g.cajones[1] = GEO.cajon.abre; }
    if (et === "motora" && !reflejo) g.cajones[1] = GEO.cajon.abre;
    // selector: apunta a la acción solo cuando la selección la eligió
    g.puntero = (usa("seleccion") && idx >= pasoDe("seleccion")) ? (GEO.sel.ang[sim.accion.clave] ?? GEO.sel.ang.reposo) : GEO.sel.ang.reposo;
    // brazo
    if (reflejo) {
      g.arm = et === "motora" ? null : B.POSES.aproximando;
      g.armTau = 1.7;
    } else if (et === "motora") {
      g.arm = B.POSES[sim.accion.clave] || B.POSES.reposo; g.armTau = 0.55;
    } else { g.arm = B.POSES.reposo; g.armTau = 0.6; }
    return g;
  }
  let G0 = metas();

  function pintarMundo() {
    G0 = metas();
    Object.entries(halos).forEach(([m, h]) => {
      h.toggleAttribute("data-on", !!G0.activos[m] || (m === "G" && G0.baliza));
      if (m === "F") h.toggleAttribute("data-paro", G0.paro);
    });
    Object.entries(LAMPARA).forEach(([m, parte]) => { if (lamps[parte]) lamps[parte].toggleAttribute("data-on", !!G0.activos[m]); });
    if (lamps["lampara-malestar"]) lamps["lampara-malestar"].toggleAttribute("data-on", G0.malestar);
    if (lamps["lampara-paro"]) lamps["lampara-paro"].toggleAttribute("data-on", G0.paro);
    if (baliza) baliza.toggleAttribute("data-on", G0.baliza);
    if (bumper) bumper.toggleAttribute("data-on", G0.bumper);
    Object.entries(lane).forEach(([n, l]) => { l.activo = G0.lanes.has(n); carriles[n].toggleAttribute("data-activo", l.activo); });
    // pizarra: lo que cabe en los siete tras las etapas que ya corrieron
    const etapas = sim.ruta.slice(0, paso + 1);
    const pz = M.pizarra(e, etapas, mem);
    const total = pz.dentro.length + pz.fuera.length;
    tarjetas.forEach((t, i) => {
      const c = pz.dentro[i];
      const texto = c ? c.campo : t.texto;
      if (c && (c.campo !== t.texto || t.g.getAttribute("data-fn") !== COLOR_ESCRIBE[c.escribe])) { if (t.texto && t.texto !== c.campo) t.a = 0.2; t.g.setAttribute("data-fn", COLOR_ESCRIBE[c.escribe]); }
      t.texto = texto; t.quiere = c ? 1 : 0;
      if (t.txt && c) t.txt.textContent = c.campo;
    });
    descartes.forEach((d, i) => { const c = pz.fuera[i]; if (c) { d.texto = c.campo; if (d.txt) d.txt.textContent = c.campo; } d.quiere = c ? 1 : 0; });
    ui.pizarra.textContent = `Pizarra: ${pz.dentro.length} de ${total} datos${pz.fuera.length ? " (límite " + M.MEMORIA_TRABAJO + "; descartados: " + pz.fuera.map((c) => c.campo).join(", ") + ")" : " (límite " + M.MEMORIA_TRABAJO + ")"}`;
    // selector, brazo y marcador
    sel.meta = G0.puntero;
    if (G0.arm) { arm.meta = G0.arm.slice(); arm.tau = G0.armTau; arm.parado = false; }
    else { arm.parado = true; arm.meta = calm() ? B.POSES.aproximando.slice() : [arm.a1, arm.a2]; arm.tau = 0.05; }
    detentes.forEach((d) => d.toggleAttribute("data-on", GEO.sel.ang[d.getAttribute("data-accion")] === G0.puntero && usa("seleccion") && paso >= pasoDe("seleccion")));
    if (calm()) { arm.a1 = arm.meta[0]; arm.a2 = arm.meta[1]; arm.v1 = arm.v2 = 0; sel.ang = sel.meta; cajones.forEach((c, i) => { c.d = G0.cajones[i]; }); tarjetas.forEach((t) => { t.a = t.quiere; }); descartes.forEach((d) => { d.a = d.quiere; }); }
  }

  function pintarTexto() {
    const p = sim.pasos[paso];
    ui.titulo.textContent = `${paso + 1}. ${p.titulo}`;
    ui.detalle.innerHTML = "";
    p.detalle.forEach((d) => { const li = document.createElement("li"); li.textContent = d; ui.detalle.appendChild(li); });
    if (ui.esquina) ui.esquina.textContent = `Paso ${paso + 1} de ${sim.ruta.length} · ${NOMBRE_ETAPA[etapaActual()]}`;
    ui.etapas.forEach((b) => {
      const id = b.getAttribute("data-etapa");
      const dentro = usa(id);
      b.toggleAttribute("data-omitida", !dentro);
      b.setAttribute("aria-disabled", String(!dentro));
      b.title = dentro ? "" : "Esta etapa se omite en la situación elegida";
      b.setAttribute("aria-pressed", String(dentro && id === etapaActual()));
    });
    ui.escenarios.forEach((b, i) => b.setAttribute("aria-pressed", String(i === esc)));
    ui.recorrido.setAttribute("aria-pressed", String(!pausado));
    ui.anterior.disabled = paso === 0 && !tour;
    ui.siguiente.disabled = false;
    stage.setAttribute("aria-description", `${sim.pasos[paso].titulo}. ${sim.pasos[paso].detalle.join(" ")}`);
  }

  function fijar(nuevoPaso, desdeTour) {
    paso = ((nuevoPaso % sim.ruta.length) + sim.ruta.length) % sim.ruta.length;
    pintarTexto();
    pintarMundo();
    run();
    if (!desdeTour) tourReloj = 0;
  }
  function cambiarEscenario(i, conservarPaso) {
    esc = ((i % ESC.length) + ESC.length) % ESC.length;
    e = M.escenario(ESC[esc].e);
    sim = M.simular(e, mem);
    paso = conservarPaso ? clamp(paso, 0, sim.ruta.length - 1) : 0;
    // el emoCarros sigue los valores de la situación
    // el brazo del reflejo arranca desde el reposo
    arm.a1 = B.POSES.reposo[0]; arm.a2 = B.POSES.reposo[1]; arm.v1 = arm.v2 = 0; arm.dib1 = null;
    sel.ang = GEO.sel.ang.reposo; sel.dib = null;
    pintarTexto();
    pintarMundo();
    run();
  }

  // ---------- dibujo ----------
  const SUAVE = (dt, tau) => 1 - Math.exp(-dt / tau);
  function dibujarBrazo() {
    if (arm.dib1 !== null && Math.abs(arm.a1 - arm.dib1) < 0.04 && Math.abs(arm.a2 - arm.dib2) < 0.04) return;
    arm.dib1 = arm.a1; arm.dib2 = arm.a2;
    brazoG.innerHTML = B.brazo(K, T, P, GEO.arm, arm.a1, arm.a2).svg;
  }
  function dibujarPuntero() {
    if (sel.dib !== null && Math.abs(sel.ang - sel.dib) < 0.05) return;
    sel.dib = sel.ang;
    const t = (sel.ang * Math.PI) / 180, [cx, cy] = GEO.sel.c, z = GEO.sel.z + 3.5, r = GEO.sel.r - 3.4;
    puntero.setAttribute("d", K.lineOnTop([cx - Math.sin(t) * 2.4, cy + Math.cos(t) * 2.4], [cx + Math.sin(t) * r, cy - Math.cos(t) * r], z, P));
  }
  function dibujarPulsos() {
    Object.entries(lane).forEach(([n, l]) => {
      const objetivo = l.activo && !calm() ? 1 : 0;
      l.alfa += (objetivo - l.alfa) * 0.12;
      if (Math.abs(objetivo - l.alfa) < 0.01) l.alfa = objetivo;
      const velocidad = 62; // unidades de mundo por segundo
      const ciclo = Math.max(1.1, l.total / velocidad);
      l.dots.forEach((c, i) => {
        if (l.alfa <= 0) { if (c.getAttribute("opacity") !== "0") c.setAttribute("opacity", "0"); return; }
        let u = ((reloj / ciclo) + i / PULSOS) % 1;
        if (n === "lp") u = u < 0.5 ? u * 2 : (1 - u) * 2; // la cajonera se lee y se escribe: va y vuelve
        const [x, y] = puntoCarril(l, u * l.total);
        const [sx, sy] = K.iso([x, y, GEO.carrilZ + 0.5], P);
        c.setAttribute("cx", f2(sx)); c.setAttribute("cy", f2(sy));
        c.setAttribute("opacity", (l.alfa * Math.sin(Math.PI * clamp(u, 0, 1)) ).toFixed(2));
      });
    });
  }
  function dibujar(dt) {
    let mueve = false;
    const instante = calm() || !dt;
    // cajones
    cajones.forEach((c, i) => {
      const meta = G0.cajones[i];
      c.d = instante ? meta : c.d + (meta - c.d) * SUAVE(dt, 0.22);
      if (Math.abs(meta - c.d) < 0.01) c.d = meta; else mueve = true;
      if (Math.abs(c.d - c.dDib) > 0.01) { c.dDib = c.d; c.g.setAttribute("transform", K.translateAlong(P, [0, c.d, 0])); }
    });
    // tarjetas de la pizarra: entran desde la izquierda
    [...tarjetas, ...descartes].forEach((t) => {
      const meta = t.quiere || 0;
      t.a = instante ? meta : t.a + (meta - t.a) * SUAVE(dt, 0.2);
      if (Math.abs(meta - t.a) < 0.01) t.a = meta; else mueve = true;
      t.g.setAttribute("opacity", t.a.toFixed(2));
      t.g.setAttribute("transform", K.translateAlong(P, [-(1 - t.a) * 26, 0, 0]));
    });
    // carros de la consola emocional: el valor Q de cada opción en la situación
    const valores = M.valoresSituacion(e, mem).valores;
    M.ACCIONES.forEach((a) => {
      const c = emoCarros[a]; if (!c) return;
      const meta = valores[a];
      if (c.q === null || instante) { c.q = meta; c.v = 0; } else {
        const w = 1 / 0.3;
        for (let i = 0; i < 4; i++) { c.v += ((meta - c.q) * w * w - 2 * w * c.v) * (dt / 4); c.q += c.v * (dt / 4); }
        if (Math.abs(meta - c.q) < 3e-4 && Math.abs(c.v) < 3e-4) { c.q = meta; c.v = 0; } else mueve = true;
      }
      c.g.setAttribute("transform", K.translateAlong(P, [GEO.emk.zero + c.q * GEO.emk.scale, 0, 0]));
    });
    // selector
    sel.ang = instante ? sel.meta : sel.ang + (sel.meta - sel.ang) * SUAVE(dt, 0.28);
    if (Math.abs(sel.meta - sel.ang) < 0.05) sel.ang = sel.meta; else mueve = true;
    dibujarPuntero();
    // brazo: resorte críticamente amortiguado hacia la pose; en el paro se detiene en seco
    if (!instante) {
      const w = 1 / arm.tau;
      const meta = arm.parado ? [arm.a1, arm.a2] : arm.meta;
      if (arm.parado) { arm.v1 = arm.v2 = 0; }
      else for (let i = 0; i < 4; i++) {
        arm.v1 += ((meta[0] - arm.a1) * w * w - 2 * w * arm.v1) * (dt / 4); arm.a1 += arm.v1 * (dt / 4);
        arm.v2 += ((meta[1] - arm.a2) * w * w - 2 * w * arm.v2) * (dt / 4); arm.a2 += arm.v2 * (dt / 4);
      }
      if (!arm.parado) {
        if (Math.abs(meta[0] - arm.a1) < 0.03 && Math.abs(arm.v1) < 0.03 && Math.abs(meta[1] - arm.a2) < 0.03 && Math.abs(arm.v2) < 0.03) { arm.a1 = meta[0]; arm.a2 = meta[1]; arm.v1 = arm.v2 = 0; } else mueve = true;
      }
    } else { arm.a1 = arm.meta[0]; arm.a2 = arm.meta[1]; }
    dibujarBrazo();
    dibujarPulsos();
    return mueve;
  }

  // ---------- bucle ----------
  function tick(now) {
    const dt = ultimoTick ? Math.min((now - ultimoTick) / 1000, 1 / 30) : 1 / 60;
    ultimoTick = now;
    reloj += dt;
    if (tour && !pausado && !calm()) {
      tourReloj += dt;
      if (tourReloj >= PASO_TOUR) {
        tourReloj = 0;
        if (paso + 1 < sim.ruta.length) fijar(paso + 1, true);
        else { cambiarEscenario(esc + 1); }
      }
    }
    const mueve = dibujarMundoYSigue(dt);
    frame = visible && (mueve || (!calm() && Object.values(lane).some((l) => l.activo || l.alfa > 0)) || (tour && !pausado && !calm())) ? requestAnimationFrame(tick) : 0;
  }
  const dibujarMundoYSigue = (dt) => dibujar(dt);
  const run = () => { if (!frame && visible) { ultimoTick = 0; frame = requestAnimationFrame(tick); } };

  // ---------- entrada ----------
  function tomarControl() {
    pausado = true;
    clearTimeout(reposoTimer);
    ui.recorrido.setAttribute("aria-pressed", "false");
    if (!fijo && !still.matches) reposoTimer = setTimeout(() => { pausado = false; tour = true; tourReloj = 0; ui.recorrido.setAttribute("aria-pressed", "true"); run(); }, 30000);
  }
  ui.escenarios.forEach((b, i) => b.addEventListener("click", () => { tomarControl(); cambiarEscenario(i); }));
  ui.etapas.forEach((b) => b.addEventListener("click", () => { const i = pasoDe(b.getAttribute("data-etapa")); if (i >= 0) { tomarControl(); fijar(i); } }));
  ui.anterior.addEventListener("click", () => { tomarControl(); fijar(paso - 1); });
  ui.siguiente.addEventListener("click", () => { tomarControl(); fijar(paso + 1); });
  ui.recorrido.addEventListener("click", () => {
    if (pausado) { tour = true; pausado = false; tourReloj = 0; clearTimeout(reposoTimer); } else { pausado = true; clearTimeout(reposoTimer); }
    pintarTexto(); run();
  });
  stage.addEventListener("keydown", (ev) => {
    const k = ev.key;
    let h = true;
    if (k === "ArrowRight" || k === "ArrowDown") { tomarControl(); fijar(paso + 1); }
    else if (k === "ArrowLeft" || k === "ArrowUp") { tomarControl(); fijar(paso - 1); }
    else if (k === "Home") { tomarControl(); fijar(0); }
    else if (k === "End") { tomarControl(); fijar(sim.ruta.length - 1); }
    else if (k === " " || k === "Enter") { ui.recorrido.click(); }
    else if (/^[1-3]$/.test(k)) { tomarControl(); cambiarEscenario(Number(k) - 1); }
    else h = false;
    if (h) ev.preventDefault();
  });
  stage.addEventListener("pointerdown", () => { stage.focus({ preventScroll: true }); tomarControl(); });
  if (still.addEventListener) still.addEventListener("change", () => { if (still.matches) { tour = false; pausado = true; } pintarMundo(); pintarTexto(); run(); });
  window.addEventListener("message", (ev) => {
    if (ev.origin !== location.origin || !ev.data || ev.data.tipo !== "robot") return;
    try {
      tomarControl();
      if (ev.data.memoria && ev.data.memoria.valores && ev.data.memoria.visitas) mem = Object.assign(M.memoriaVacia(), ev.data.memoria);
      if (ev.data.escenario) { e = M.escenario(ev.data.escenario); esc = -1; sim = M.simular(e, mem); }
      paso = clamp(Number(ev.data.paso || 1) - 1, 0, sim.ruta.length - 1);
      pintarTexto(); pintarMundo(); run();
    } catch (_) { /* mensaje mal formado: se ignora */ }
  });

  // ---------- arranque ----------
  const pedido = ESC.findIndex((s) => s.id === params.get("escenario"));
  if (pedido > 0) { esc = pedido; e = M.escenario(ESC[esc].e); sim = M.simular(e, mem); }
  if (params.has("paso")) paso = clamp((Number(params.get("paso")) || 1) - 1, 0, sim.ruta.length - 1);
  pintarTexto();
  pintarMundo();
  // en reposo y con ?paso el estado final de cada pieza se ve sin animación
  if (calm()) { tarjetas.concat(descartes).forEach((t) => { t.a = t.quiere || 0; }); }
  arm.a1 = arm.meta[0]; arm.a2 = arm.meta[1]; sel.ang = sel.meta;
  cajones.forEach((c, i) => { c.d = G0.cajones[i]; });
  dibujar(0);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
  } else { visible = true; run(); }
  if (window.parent !== window) window.parent.postMessage({ tipo: "robot-listo" }, location.origin);
})();
