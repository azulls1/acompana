import { NombreIcono } from '../componentes/icono';
import { Etapa } from './modelos';

/** Datos de presentación de cada etapa del canal cognitivo (las clases van completas para que Tailwind las encuentre). */
export interface InfoEtapa {
  clave: Etapa;
  nombre: string;
  corto: string;
  icono: NombreIcono;
  /** Color sólido (relleno del número, marca) */
  solido: string;
  /** Fondo suave, texto y borde cuando la etapa está encendida */
  suave: string;
  texto: string;
  borde: string;
  /** Color para el SVG (ficha del maestro) */
  tinta: string;
}

export const ETAPAS: InfoEtapa[] = [
  { clave: 'percepcion', nombre: 'Percepción', corto: 'Percibe', icono: 'ojo', solido: 'bg-percep', suave: 'bg-percep-suave', texto: 'text-percep', borde: 'border-percep', tinta: 'var(--color-percep)' },
  { clave: 'memoria', nombre: 'Memoria de trabajo', corto: 'Pizarra', icono: 'chip', solido: 'bg-memo', suave: 'bg-memo-suave', texto: 'text-memo', borde: 'border-memo', tinta: 'var(--color-memo)' },
  { clave: 'emocion', nombre: 'Emoción', corto: 'Marcador somático', icono: 'corazon', solido: 'bg-emo', suave: 'bg-emo-suave', texto: 'text-emo', borde: 'border-emo', tinta: 'var(--color-emo)' },
  { clave: 'seleccion', nombre: 'Selección de la acción', corto: 'Elige', icono: 'diana', solido: 'bg-selec', suave: 'bg-selec-suave', texto: 'text-selec', borde: 'border-selec', tinta: 'var(--color-selec)' },
  { clave: 'motora', nombre: 'Función motora', corto: 'Ejecuta', icono: 'mano', solido: 'bg-moto', suave: 'bg-moto-suave', texto: 'text-moto', borde: 'border-moto', tinta: 'var(--color-moto)' },
];

export const infoEtapa = (c: string) => ETAPAS.find((e) => e.clave === c);

/** Color por quien escribe en la pizarra común. */
export const ROL_PIZARRA: Record<string, { nombre: string; punto: string; chip: string }> = {
  percepcion: { nombre: 'Percepción', punto: 'bg-percep', chip: 'border-percep/30 bg-percep-suave' },
  memoria: { nombre: 'Memoria', punto: 'bg-memo', chip: 'border-memo/30 bg-memo-suave' },
  emocion: { nombre: 'Emoción', punto: 'bg-emo', chip: 'border-emo/30 bg-emo-suave' },
  homeostasis: { nombre: 'Homeostasis (batería)', punto: 'bg-homeo', chip: 'border-homeo/30 bg-homeo-suave' },
};

/** Color y rótulo de cada función cognitiva (páginas de función y resumen). */
export const FUNCION_UI: Record<string, { icono: NombreIcono; solido: string; suave: string; texto: string; borde: string; arriba: string; tinta: string }> = {
  percepcion: { icono: 'ojo', solido: 'bg-percep', suave: 'bg-percep-suave', texto: 'text-percep', borde: 'border-percep', arriba: 'border-t-percep', tinta: 'var(--color-percep)' },
  motora: { icono: 'mano', solido: 'bg-moto', suave: 'bg-moto-suave', texto: 'text-moto', borde: 'border-moto', arriba: 'border-t-moto', tinta: 'var(--color-moto)' },
  memoria: { icono: 'chip', solido: 'bg-memo', suave: 'bg-memo-suave', texto: 'text-memo', borde: 'border-memo', arriba: 'border-t-memo', tinta: 'var(--color-memo)' },
  emocion: { icono: 'corazon', solido: 'bg-emo', suave: 'bg-emo-suave', texto: 'text-emo', borde: 'border-emo', arriba: 'border-t-emo', tinta: 'var(--color-emo)' },
};

/** Color de cada acción: el mismo en la gráfica, la leyenda y los diagramas (fichas del maestro). */
export const COLOR_ACCION: Record<string, string> = { insistir: 'var(--color-homeo)', esperar: 'var(--color-moto)', avisar: 'var(--color-emo)' };
export const FONDO_ACCION: Record<string, string> = { insistir: 'bg-homeo', esperar: 'bg-moto', avisar: 'bg-emo' };
