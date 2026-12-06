/** Formatos con coma decimal y signo menos tipográfico, como en el documento. */

/** 0.7336 → "0,73" */
export const dec = (x: number | null | undefined, decimales = 2) =>
  x == null ? '—' : x.toFixed(decimales).replace('.', ',').replace(/^-(?=\d)/, '−');

/** 0.3 → "+0,30"; -0.25 → "−0,25" (valores del marcador somático y recompensas) */
export const signo = (x: number | null | undefined, decimales = 2) => {
  if (x == null) return '—';
  const t = Math.abs(x).toFixed(decimales).replace('.', ',');
  return (x < 0 && Number(t.replace(',', '.')) !== 0 ? '−' : '+') + t;
};

/** 0.4123 → "41 %" */
export const pct = (x: number | null | undefined, decimales = 0) =>
  x == null ? '—' : `${(x * 100).toFixed(decimales).replace('.', ',')} %`;

export const kb = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1).replace('.', ',')} MB` : `${(b / 1024).toFixed(1).replace('.', ',')} KB`);

const FRANJAS: Record<string, string> = { manana: 'mañana', tarde: 'tarde', noche: 'noche' };
export const franja = (f: string) => FRANJAS[f] ?? f;

/** «Medicamento A|manana|negativa_media» → «Medicamento A · mañana · negativa media» */
export const situacionLegible = (clave: string) => {
  const [med, fr, estado] = clave.split('|');
  return [med, franja(fr ?? ''), (estado ?? '').replace('_', ' ')].filter(Boolean).join(' · ');
};

export const NOMBRE_RESULTADO: Record<string, string> = { acepto: 'aceptó', se_nego: 'se negó', se_altero: 'se alteró' };

/** Textos que arma el simulador: acentos y formato numérico del documento («manana» → «mañana», «0.30» → «0,30»). */
export const limpiar = (t: string) =>
  t.replace(/\bmanana\b/g, 'mañana').replace(/(\d)\.(\d)/g, '$1,$2').replace(/(^|[\s(])-(?=\d)/g, '$1−');
