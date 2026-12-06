/*
 * Modelo del agente Acompaña para las figuras isométricas: es el mismo cálculo que dev/backend/app/simulador.py
 * (marcador somático con refuerzo, pizarra de siete elementos, atajos de reflejo y de malestar intenso).
 * herramientas/anatomia/paridad.mjs lo compara con el simulador de Python; si cambia uno, cambia el otro.
 * Script clásico (sin módulos: la CSP del portal solo admite script-src 'self'); también se carga con require().
 */
(function (raiz) {
  "use strict";

  // ── Vocabulario y parámetros (los de simulador.py) ──────────────────────────────────────────────────
  const ACCIONES = ["insistir", "esperar", "avisar"];
  const RESULTADOS = ["acepto", "se_nego", "se_altero"];
  const POLARIDADES = ["negativa", "neutra", "positiva"];
  const FRANJAS = ["manana", "tarde", "noche"];
  const FRANJA_TEXTO = { manana: "mañana", tarde: "tarde", noche: "noche" };
  const MEDICAMENTOS = ["Medicamento A", "Medicamento B"];
  const ETIQUETA = {
    insistir: "Insistir con calma", esperar: "Esperar diez minutos", avisar: "Avisar a la familia",
    recargar: "Ir a recargar", reposo: "Permanecer en reposo", paro: "Paro inmediato",
  };
  const ETIQUETA_RESULTADO = { acepto: "aceptó la dosis", se_nego: "se negó", se_altero: "se alteró" };
  const ALFA = 0.3;
  const UMBRAL_MALESTAR = 0.8;
  const BATERIA_BAJA = 20;
  const MEMORIA_TRABAJO = 7;
  const RECOMPENSA = { acepto: 1.0, se_nego: -0.4, se_altero: -1.0 };
  const COSTO = { insistir: 0.0, esperar: 0.05, avisar: 0.15 };
  const PRIOR = {
    positiva: { insistir: 0.40, esperar: 0.10, avisar: 0.00 },
    neutra: { insistir: 0.30, esperar: 0.20, avisar: 0.05 },
    negativa: { insistir: 0.15, esperar: 0.30, avisar: 0.10 },
  };
  const AJUSTE_NEGATIVA = { insistir: -0.25, esperar: 0.0, avisar: 0.30 };

  // toFixed redondea el valor binario exacto, igual que round() de Python (Math.round difiere en los empates aparentes)
  const r4 = (x) => Number(x.toFixed(4));
  /** Número es-MX: punto decimal y signo menos tipográfico. */
  const fmt = (x, dec = 2, signo = false) => {
    const t = (signo && x >= 0 ? "+" : "") + x.toFixed(dec);
    return t.replace("-", "−");
  };

  function escenario(sobre) {
    return Object.assign({ hora_dosis: true, franja: "manana", medicamento: MEDICAMENTOS[0], polaridad: "neutra", intensidad: 0.3,
      envase_reconocido: true, bateria: 80, contacto: "ninguno" }, sobre || {});
  }
  const nivel = (i) => (i < 0.34 ? "baja" : i < 0.67 ? "media" : "alta");
  const estadoAnimo = (e) => (e.polaridad === "neutra" ? "neutra" : e.polaridad + "_" + nivel(e.intensidad));
  function situacion(e) {
    const estado = estadoAnimo(e);
    return { clave: e.medicamento + "|" + e.franja + "|" + estado, quien: "persona mayor", medicamento: e.medicamento, franja: e.franja, estado,
      etiqueta: e.medicamento + " · " + FRANJA_TEXTO[e.franja] + " · " + estado.replace("_", " ") };
  }
  const malestarIntenso = (e) => e.polaridad === "negativa" && e.intensidad >= UMBRAL_MALESTAR;

  function prior(e) {
    const v = Object.assign({}, PRIOR[e.polaridad]);
    if (e.polaridad === "negativa") for (const a of ACCIONES) v[a] += AJUSTE_NEGATIVA[a] * e.intensidad;
    const out = {};
    for (const a of ACCIONES) out[a] = r4(v[a]);
    return out;
  }
  function memoriaVacia() { return { valores: {}, visitas: {}, episodios: [] }; }
  function valoresSituacion(e, memoria) {
    const clave = situacion(e).clave;
    if (Object.prototype.hasOwnProperty.call(memoria.valores, clave)) return { valores: Object.assign({}, memoria.valores[clave]), visitas: memoria.visitas[clave] || 0 };
    return { valores: prior(e), visitas: 0 };
  }
  function opciones(e, memoria) {
    const { valores } = valoresSituacion(e, memoria);
    const lista = ACCIONES.map((a) => {
      const veto = a === "insistir" && !e.envase_reconocido;
      return { accion: a, etiqueta: ETIQUETA[a], valor: r4(valores[a]), descartada: veto,
        motivo: veto ? "Envase no verificado: no se acerca una dosis sin identificar el medicamento." : "" };
    });
    lista.sort((x, y) => (x.descartada - y.descartada) || (y.valor - x.valor) || (ACCIONES.indexOf(x.accion) - ACCIONES.indexOf(y.accion)));
    lista.forEach((o, i) => { o.rango = i + 1; });
    return lista;
  }
  function metas(e) {
    const urgencia = Number((1 - e.bateria / 100).toFixed(2));
    const baja = e.bateria <= BATERIA_BAJA;
    const lista = [];
    if (e.hora_dosis) lista.push({ meta: "entregar_dosis", etiqueta: "Entregar la dosis", prioridad: 1.0, motivo: "Hay una dosis pendiente en la agenda." });
    if (baja) lista.push({ meta: "recargar", etiqueta: "Recargar la batería", prioridad: Math.min(urgencia, 0.99),
      motivo: "Batería baja: motivo primario homeostático." + (e.hora_dosis ? " Queda en cola mientras haya una dosis pendiente." : "") });
    lista.push({ meta: "reposo", etiqueta: "Permanecer en reposo", prioridad: 0.1, motivo: "Sin dosis pendiente ni necesidad de recargar." });
    lista.sort((a, b) => b.prioridad - a.prioridad);
    return lista;
  }

  function relevancia(e, visitas) {
    return {
      "opciones ordenadas": 1.0, "emoción detectada": 0.95, agenda: 0.9,
      contacto: e.contacto !== "ninguno" ? 1.0 : 0.5, envase: !e.envase_reconocido ? 0.9 : 0.6,
      "batería": e.bateria <= BATERIA_BAJA ? 0.9 : 0.55, "tomas anteriores": visitas ? 0.8 : 0.5, medicamento: 0.4, persona: 0.3,
    };
  }
  function camposPizarra(e, etapas, memoria) {
    const sit = situacion(e);
    const { visitas } = valoresSituacion(e, memoria);
    let ultimo = null;
    for (let i = memoria.episodios.length - 1; i >= 0; i--) if (memoria.episodios[i].situacion === sit.clave) { ultimo = memoria.episodios[i]; break; }
    const campos = [];
    if (etapas.includes("percepcion")) {
      campos.push(
        { campo: "contacto", valor: { ninguno: "sin contacto ni obstáculo", obstaculo: "obstáculo cercano", contacto: "contacto detectado" }[e.contacto], escribe: "percepcion" },
        { campo: "persona", valor: "persona mayor identificada", escribe: "percepcion" },
        { campo: "envase", valor: e.envase_reconocido ? "reconocido (forma y etiqueta)" : "no reconocido", escribe: "percepcion" },
        { campo: "emoción detectada", valor: e.polaridad + ", intensidad " + fmt(e.intensidad), escribe: "percepcion" });
    }
    if (etapas.includes("memoria")) {
      campos.push(
        { campo: "agenda", valor: e.hora_dosis ? "hora de la toma" : "sin toma pendiente", escribe: "memoria" },
        { campo: "medicamento", valor: e.medicamento, escribe: "memoria" },
        { campo: "tomas anteriores", valor: visitas + " en esta situación" + (ultimo ? "; la última: " + ETIQUETA_RESULTADO[ultimo.resultado] : ""), escribe: "memoria" },
        { campo: "batería", valor: e.bateria + " %", escribe: "homeostasis" });
    }
    if (etapas.includes("emocion")) campos.push({ campo: "opciones ordenadas", valor: opciones(e, memoria).map((o) => o.accion).join(" > "), escribe: "emocion" });
    return campos;
  }
  /** Lo que cabe en la memoria de trabajo: como máximo siete entradas, las más relevantes, en el orden en que se escribieron. */
  function pizarra(e, etapas, memoria) {
    const campos = camposPizarra(e, etapas, memoria);
    if (campos.length <= MEMORIA_TRABAJO) return { dentro: campos, fuera: [] };
    const { visitas } = valoresSituacion(e, memoria);
    const peso = relevancia(e, visitas);
    const orden = campos.map((_, i) => i).sort((a, b) => ((peso[campos[b].campo] || 0) - (peso[campos[a].campo] || 0)) || (a - b));
    const elegidos = orden.slice(0, MEMORIA_TRABAJO).sort((a, b) => a - b);
    return { dentro: elegidos.map((i) => campos[i]), fuera: campos.filter((_, i) => !elegidos.includes(i)) };
  }

  const MOTOR = {
    insistir: ["Árbol de comportamiento: ir hacia la persona y acercar el pastillero", "Planificador RRT*: trayectoria sin choques",
      "Cinemática inversa: consignas por articulación", "Control de impedancia: movimiento suave del brazo"],
    esperar: ["Árbol de comportamiento: mantener distancia y atención", "Temporizador de diez minutos; después se reevalúa la situación"],
    avisar: ["Árbol de comportamiento: abrir el canal con la familia", "Aviso con la situación, la hora y el estado de ánimo detectado"],
    recargar: ["Árbol de comportamiento: ir a la base", "Planificador RRT*: trayectoria sin choques hasta la base"],
    reposo: ["Sin metas pendientes: el robot espera la siguiente hora de toma"],
    paro: ["Paro inmediato del brazo y la base", "No se consulta al planificador; el nivel superior se entera después"],
  };

  /** Un ciclo del agente: la ruta que sigue, el rastro paso a paso y la acción que decide (igual que simulador.simular). */
  function simular(e, memoria) {
    memoria = memoria || memoriaVacia();
    const sit = situacion(e);
    const ops = opciones(e, memoria);
    const { visitas } = valoresSituacion(e, memoria);
    const aprendido = visitas > 0;
    const listaMetas = metas(e);
    const base = { situacion: sit, opciones: ops, metas: listaMetas, valores_aprendidos: aprendido, visitas };
    if (e.contacto !== "ninguno") {
      const etapas = ["percepcion", "motora"];
      return Object.assign(base, {
        ruta: etapas, omitidas: ["memoria", "emocion", "seleccion"], atajo: "reflejo", meta: null,
        accion: { clave: "paro", etiqueta: ETIQUETA.paro, via: "reflejo" }, refuerzo_aplicable: false,
        pasos: [
          { etapa: "percepcion", titulo: "El sensor de fuerza o proximidad detecta " + (e.contacto === "obstaculo" ? "un obstáculo" : "un contacto"),
            detalle: ["El reflejo no pasa por los niveles superiores, como el reflejo medular."] },
          { etapa: "motora", titulo: "Reflejo de paro: el brazo se detiene al instante", detalle: MOTOR.paro },
        ],
        pizarra: pizarra(e, etapas, memoria),
      });
    }
    const pasoPercepcion = { etapa: "percepcion", titulo: "Percepción: a quién ve y qué envase tiene enfrente", detalle: [
      "Persona mayor identificada por sus rasgos faciales.",
      "Envase " + (e.envase_reconocido ? "reconocido por forma, etiqueta y OCR." : "NO reconocido: no coincide con ningún medicamento de la agenda."),
      "Emoción detectada (rostro y voz): " + e.polaridad + ", intensidad " + fmt(e.intensidad) + " (" + nivel(e.intensidad) + ")."] };
    const pasoMemoria = { etapa: "memoria", titulo: "Memoria de trabajo: la pizarra reúne agenda, historia y datos", detalle: [
      e.hora_dosis ? "Agenda: es hora de la toma de " + e.medicamento + "." : "Agenda: no hay toma pendiente.",
      "Situación: " + sit.quien + " · " + sit.etiqueta + ".",
      aprendido ? "Esta situación se ha vivido " + visitas + (visitas === 1 ? " vez." : " veces.") : "Situación nueva: aún no hay valores aprendidos.",
      "Batería: " + e.bateria + " %."] };
    if (malestarIntenso(e)) {
      const etapas = ["percepcion", "memoria", "emocion", "motora"];
      return Object.assign(base, {
        ruta: etapas, omitidas: ["seleccion"], atajo: "malestar", meta: e.hora_dosis ? "entregar_dosis" : null,
        accion: { clave: "avisar", etiqueta: ETIQUETA.avisar, via: "atajo_malestar" }, refuerzo_aplicable: true,
        pasos: [pasoPercepcion, pasoMemoria,
          { etapa: "emocion", titulo: "Emoción: malestar intenso, el marcador dispara el aviso", detalle: [
            "Polaridad negativa con intensidad " + fmt(e.intensidad) + " (umbral " + fmt(UMBRAL_MALESTAR) + ").", "Salta la cola: no se compara con insistir ni con esperar."] },
          { etapa: "motora", titulo: "Función motora: avisar a la familia", detalle: MOTOR.avisar }],
        pizarra: pizarra(e, etapas, memoria),
      });
    }
    const meta = listaMetas[0].meta;
    const etapas = ["percepcion", "memoria", "emocion", "seleccion", "motora"];
    const pasos = [pasoPercepcion, pasoMemoria];
    let accion;
    if (meta === "entregar_dosis") {
      const elegida = ops.find((o) => !o.descartada);
      pasos.push({ etapa: "emocion", titulo: "Emoción: el marcador somático ordena las opciones", detalle: [
        aprendido ? "Valores aprendidos por refuerzo para esta situación." : "Situación nueva: valores iniciales según la polaridad (sesgo innato).",
        ...ops.map((o) => o.rango + ". " + o.etiqueta + ": " + fmt(o.valor, 2, true) + (o.descartada ? " · DESCARTADA: " + o.motivo : ""))] });
      pasos.push({ etapa: "seleccion", titulo: "Selección: la meta es entregar la dosis, se elige «" + elegida.etiqueta + "»", detalle: [
        "Elige la primera opción no descartada que cumple la meta del momento.",
        ...(e.bateria <= BATERIA_BAJA ? ["La recarga de batería queda en cola mientras haya una dosis pendiente."] : [])] });
      accion = elegida.accion;
    } else {
      accion = meta === "recargar" ? "recargar" : "reposo";
      pasos.push({ etapa: "emocion", titulo: "Emoción: sin dosis pendiente no hay nada que ordenar", detalle: ["El marcador somático solo ordena las opciones de una toma; aquí no hay toma."] });
      pasos.push({ etapa: "seleccion", titulo: "Selección: la meta es «" + listaMetas[0].etiqueta + "»", detalle: [listaMetas[0].motivo] });
    }
    pasos.push({ etapa: "motora", titulo: "Función motora: " + ETIQUETA[accion].toLowerCase(), detalle: MOTOR[accion] });
    return Object.assign(base, {
      ruta: etapas, omitidas: [], atajo: null, meta, accion: { clave: accion, etiqueta: ETIQUETA[accion], via: "planificada" },
      refuerzo_aplicable: ACCIONES.includes(accion), pasos, pizarra: pizarra(e, etapas, memoria),
    });
  }

  // ── Refuerzo: Q ← Q + α·(r − Q) ─────────────────────────────────────────────────────────────────────
  const recompensa = (accion, resultado) => r4(RECOMPENSA[resultado] - COSTO[accion]);
  function aplicarRefuerzo(e, memoria, accion, resultado) {
    const nueva = JSON.parse(JSON.stringify(memoria));
    const clave = situacion(e).clave;
    const { valores, visitas } = valoresSituacion(e, nueva);
    const antes = valores[accion];
    const r = recompensa(accion, resultado);
    const despues = r4(antes + ALFA * (r - antes));
    valores[accion] = despues;
    nueva.valores[clave] = valores;
    nueva.visitas[clave] = visitas + 1;
    nueva.episodios.push({ situacion: clave, accion, resultado, recompensa: r, antes, despues });
    nueva.episodios = nueva.episodios.slice(-50);
    return { memoria: nueva, detalle: { situacion: clave, accion, resultado, recompensa: r, antes, despues, delta: r4(despues - antes), visitas: visitas + 1,
      formula: "Q ← Q + α·(r − Q) = " + fmt(antes, 4) + " + " + fmt(ALFA, 1) + "·(" + fmt(r, 2) + " − " + fmt(antes, 4) + ") = " + fmt(despues, 4) } };
  }

  const api = { ACCIONES, RESULTADOS, POLARIDADES, FRANJAS, FRANJA_TEXTO, MEDICAMENTOS, ETIQUETA, ETIQUETA_RESULTADO, ALFA, UMBRAL_MALESTAR, BATERIA_BAJA,
    MEMORIA_TRABAJO, RECOMPENSA, COSTO, PRIOR, AJUSTE_NEGATIVA, fmt, escenario, nivel, estadoAnimo, situacion, malestarIntenso, prior, memoriaVacia,
    valoresSituacion, opciones, metas, pizarra, simular, recompensa, aplicarRefuerzo };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.AcompanaModelo = api;
})(typeof window !== "undefined" ? window : globalThis);
