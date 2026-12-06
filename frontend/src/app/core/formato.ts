/** Formatos numéricos es-MX (punto decimal) con signo menos tipográfico. */

/** Número con punto decimal y separador de miles de es-MX: 0.7336 → "0.73". */
const num = (x: number, decimales: number) =>
  x.toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

/** 0.7336 → "0.73" */
export const dec = (x: number | null | undefined, decimales = 2) =>
  x == null ? '—' : num(x, decimales).replace(/^-(?=\d)/, '−');

/** 0.3 → "+0.30"; -0.25 → "−0.25" (valores del marcador somático y recompensas) */
export const signo = (x: number | null | undefined, decimales = 2) => {
  if (x == null) return '—';
  const t = num(Math.abs(x), decimales);
  return (x < 0 && Number(t.replace(/,/g, '')) !== 0 ? '−' : '+') + t;
};

/** 0.4123 → "41 %" */
export const pct = (x: number | null | undefined, decimales = 0) => (x == null ? '—' : `${num(x * 100, decimales)} %`);

export const kb = (b: number) => (b > 1e6 ? `${num(b / 1e6, 1)} MB` : `${num(b / 1024, 1)} KB`);

const FRANJAS: Record<string, string> = { manana: 'mañana', tarde: 'tarde', noche: 'noche' };
export const franja = (f: string) => FRANJAS[f] ?? f;

/** «neutra» → «ánimo neutro»; «negativa_media» → «negativa media» */
export const estadoLegible = (estado: string) => (estado === 'neutra' ? 'ánimo neutro' : estado.replace(/_/g, ' '));

/** «Medicamento A|manana|negativa_media» → «Medicamento A · mañana · negativa media» */
export const situacionLegible = (clave: string) => {
  const [med, fr, estado] = clave.split('|');
  return [med, franja(fr ?? ''), estadoLegible(estado ?? '')].filter(Boolean).join(' · ');
};

export const NOMBRE_RESULTADO: Record<string, string> = { acepto: 'aceptó', se_nego: 'se negó', se_altero: 'se alteró' };

/** Textos que arma el simulador: acentos y signo menos tipográfico («manana» → «mañana», «-0.30» → «−0.30»). */
export const limpiar = (t: string) => t.replace(/\bmanana\b/g, 'mañana').replace(/(^|[\s(])-(?=\d)/g, '$1−');
