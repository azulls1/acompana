/*
 * Brazo motor de Acompaña: dos eslabones redondos, tres articulaciones esféricas y una pinza que sostiene el pastillero,
 * en el plano vertical x-z. Es una función pura del kit isométrico (K), de las piezas de revolución (T), la cámara (P),
 * la geometría (geo) y los ángulos de hombro y codo en grados; la usan el generador (Node) y la figura (navegador),
 * así que el dibujo en reposo y el vivo son el mismo.
 */
(function (raiz) {
  "use strict";
  const R = Math.PI / 180;
  const POSES = {
    // [hombro, codo]: ángulos de cada eslabón medidos desde +x hacia arriba
    reposo: [98, 8],
    insistir: [52, 2],
    esperar: [72, -34],
    avisar: [96, 92],
    aproximando: [64, -8],
  };

  function brazo(K, T, P, geo, a1, a2) {
    const [px, py, pz] = geo.pivot;
    const d1 = [Math.cos(a1 * R), 0, Math.sin(a1 * R)];
    const d2 = [Math.cos(a2 * R), 0, Math.sin(a2 * R)];
    const el = [px + d1[0] * geo.l1, py, pz + d1[2] * geo.l1];
    const wr = [el[0] + d2[0] * geo.l2, py, el[2] + d2[2] * geo.l2];
    const at = (d, s) => [d[0] * s, d[1] * s, d[2] * s];
    const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const items = [];
    const put = (centro, svg, sesgo) => items.push({ k: K.depthOf(centro, P) + (sesgo || 0), svg });
    const S = (paths, style) => K.solidSvg(paths, style);

    const F1 = T.frameAlong([px, py, pz], d1);
    put(sum([px, py, pz], at(d1, geo.l1 / 2)), S(T.disc(0, geo.l1, 5.2, F1, P), { tone: "mid" }) + S(T.disc(geo.l1 * 0.42, geo.l1 * 0.42 + 4, 5.7, F1, P), { tone: "mid", className: "rb-aro" }));
    put(el, S(T.sphereOf(el, 6.6, P, { steps: 40 }), { tone: "hi" }), 0.05);
    const F2 = T.frameAlong(el, d2);
    put(sum(el, at(d2, geo.l2 / 2)), S(T.disc(0, geo.l2, 4.3, F2, P), { tone: "mid" }) + S(T.disc(geo.l2 * 0.5, geo.l2 * 0.5 + 3.4, 4.8, F2, P), { tone: "mid", className: "rb-aro" }));
    put(wr, S(T.sphereOf(wr, 4.9, P, { steps: 32 }), { tone: "hi" }), 0.05);
    const FP = T.frameAlong(wr, d2);
    put(sum(wr, at(d2, 3.5)), S(T.disc(0, 7, 5.3, FP, P), { tone: "hi" }));
    // dedos a cada lado (±y) y el pastillero entre ellos, siempre nivelado
    for (const dy of [-3.5, 3.5]) {
      const o = sum(sum(wr, at(d2, 7)), [0, dy, 0]);
      put(sum(o, at(d2, 5)), S(T.disc(0, 10, 1.5, T.frameAlong(o, d2), P, { steps: 14 }), { tone: "lo" }));
    }
    const caja = sum(wr, at(d2, 13));
    const plan = { x: caja[0] - 6, y: py - 2.7, w: 12, d: 5.4, r: 0.8 };
    const z0 = caja[2] - 2.6;
    const tapa = [];
    for (let i = 1; i < 7; i++) tapa.push(K.lineOnTop([plan.x + (plan.w / 7) * i, plan.y + 0.6], [plan.x + (plan.w / 7) * i, plan.y + plan.d - 0.6], z0 + 5.2, P));
    put(caja, S(K.slabOf(plan, z0, 5.2, P, 3, 0.3), { tone: "hi", className: "rb-pastillero", inner: K.lineSvg(tapa.join(""), { tone: "faint" }) }));
    items.sort((a, b) => a.k - b.k);
    return { svg: items.map((i) => i.svg).join(""), codo: el, muneca: wr, punta: caja };
  }

  const api = { brazo, POSES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.AcompanaBrazo = api;
})(typeof window !== "undefined" ? window : globalThis);
