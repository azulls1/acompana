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
  /** Hex para el SVG */
  hex: string;
}

export const ETAPAS: InfoEtapa[] = [
  { clave: 'percepcion', nombre: 'Percepción', corto: 'Percibe', icono: 'ojo', solido: 'bg-percep', suave: 'bg-percep-suave', texto: 'text-percep', borde: 'border-percep', hex: '#0E7490' },
  { clave: 'memoria', nombre: 'Memoria de trabajo', corto: 'Pizarra', icono: 'chip', solido: 'bg-memo', suave: 'bg-memo-suave', texto: 'text-memo', borde: 'border-memo', hex: '#6D28D9' },
  { clave: 'emocion', nombre: 'Emoción', corto: 'Marcador somático', icono: 'corazon', solido: 'bg-emo', suave: 'bg-emo-suave', texto: 'text-emo', borde: 'border-emo', hex: '#BE185D' },
  { clave: 'seleccion', nombre: 'Selección de la acción', corto: 'Elige', icono: 'diana', solido: 'bg-selec', suave: 'bg-selec-suave', texto: 'text-selec', borde: 'border-selec', hex: '#3730A3' },
  { clave: 'motora', nombre: 'Función motora', corto: 'Ejecuta', icono: 'mano', solido: 'bg-moto', suave: 'bg-moto-suave', texto: 'text-moto', borde: 'border-moto', hex: '#B45309' },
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
export const FUNCION_UI: Record<string, { icono: NombreIcono; solido: string; suave: string; texto: string; borde: string; arriba: string; hex: string }> = {
  percepcion: { icono: 'ojo', solido: 'bg-percep', suave: 'bg-percep-suave', texto: 'text-percep', borde: 'border-percep', arriba: 'border-t-percep', hex: '#0E7490' },
  motora: { icono: 'mano', solido: 'bg-moto', suave: 'bg-moto-suave', texto: 'text-moto', borde: 'border-moto', arriba: 'border-t-moto', hex: '#B45309' },
  memoria: { icono: 'chip', solido: 'bg-memo', suave: 'bg-memo-suave', texto: 'text-memo', borde: 'border-memo', arriba: 'border-t-memo', hex: '#6D28D9' },
  emocion: { icono: 'corazon', solido: 'bg-emo', suave: 'bg-emo-suave', texto: 'text-emo', borde: 'border-emo', arriba: 'border-t-emo', hex: '#BE185D' },
};

export const COLOR_ACCION: Record<string, string> = { insistir: '#047857', esperar: '#B45309', avisar: '#BE185D' };
