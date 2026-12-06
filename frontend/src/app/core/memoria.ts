import { Injectable, signal } from '@angular/core';
import { Accion, Episodio, MemoriaRobot, Resultado } from './modelos';

const CLAVE = 'acompana-memoria-v1';
const ACCIONES: Accion[] = ['insistir', 'esperar', 'avisar'];
const RESULTADOS: Resultado[] = ['acepto', 'se_nego', 'se_altero'];
// Mismos topes que valida el servidor
const MAX_SITUACIONES = 200;
const MAX_EPISODIOS = 50;

export const memoriaVacia = (): MemoriaRobot => ({ valores: {}, visitas: {}, episodios: [] });

const esNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
// Solo las situaciones que el marcador puede generar (medicamento|franja|estado): el servidor rechaza cualquier otra clave
const CLAVE_SITUACION = /^Medicamento [AB]\|(manana|tarde|noche)\|(neutra|(negativa|positiva)_(baja|media|alta))$/;
const claveSegura = (k: string) => CLAVE_SITUACION.test(k);
const esObjeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Lee lo guardado y descarta lo que no tenga la forma esperada (un valor corrupto nunca llega al servidor). */
export function validarMemoria(bruto: unknown): MemoriaRobot {
  const m = memoriaVacia();
  if (!esObjeto(bruto)) return m;
  if (esObjeto(bruto['valores'])) {
    for (const [clave, v] of Object.entries(bruto['valores']).slice(0, MAX_SITUACIONES)) {
      if (!claveSegura(clave) || !esObjeto(v) || !ACCIONES.every((a) => esNumero(v[a]) && Math.abs(v[a] as number) <= 10)) continue;
      m.valores[clave] = { insistir: v['insistir'] as number, esperar: v['esperar'] as number, avisar: v['avisar'] as number };
    }
  }
  if (esObjeto(bruto['visitas'])) {
    for (const [clave, n] of Object.entries(bruto['visitas']).slice(0, MAX_SITUACIONES)) {
      if (esNumero(n) && Number.isInteger(n) && n >= 0 && clave in m.valores) m.visitas[clave] = n;
    }
  }
  if (Array.isArray(bruto['episodios'])) {
    const validos = bruto['episodios'].filter(
      (e): e is Episodio =>
        esObjeto(e) && esNumero(e['n']) && typeof e['situacion'] === 'string' && claveSegura(e['situacion']) && ACCIONES.includes(e['accion'] as Accion) &&
        RESULTADOS.includes(e['resultado'] as Resultado) && esNumero(e['recompensa']) && esNumero(e['antes']) && esNumero(e['despues']),
    );
    m.episodios = validos.slice(-MAX_EPISODIOS);
  }
  return m;
}

/** Memoria del robot: señal reactiva respaldada en localStorage (si el navegador lo permite). */
@Injectable({ providedIn: 'root' })
export class MemoriaDelRobot {
  readonly memoria = signal<MemoriaRobot>(this.leer());

  actualizar(nueva: MemoriaRobot) {
    const m = validarMemoria(nueva);
    this.memoria.set(m);
    try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch { /* sin almacenamiento: la memoria dura lo que la página */ }
  }

  olvidar() {
    this.memoria.set(memoriaVacia());
    try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  }

  private leer(): MemoriaRobot {
    try {
      const crudo = localStorage.getItem(CLAVE);
      return crudo ? validarMemoria(JSON.parse(crudo)) : memoriaVacia();
    } catch {
      return memoriaVacia();
    }
  }
}
