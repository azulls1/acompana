/** Interfaces de la API (coinciden con las respuestas reales de backend/app/main.py). */

// ── Contenido académico (GET /api/contenido) ────────────────────────────────
export type ClaveFuncion = 'percepcion' | 'motora' | 'memoria' | 'emocion';

export interface Encabezado {
  actividad: string;
  asignatura: string;
  universidad: string;
  titulo: string;
  equipo: string;
  profesora: string;
  fecha: string;
}

export interface Integrante {
  nombre: string;
  funcion: ClaveFuncion;
  funcion_nombre: string;
  titulo: string;
  modelo: string;
  titular: boolean;
}

export interface FilaFuncion {
  funcion: string;
  bioinspiracion: string;
  modelo: string;
  responsable: string;
}

/** Pie de figura del documento (APA 7): título en cursiva y nota («Adaptado de…»). */
export interface PieFigura {
  numero: number;
  titulo: string;
  nota: string;
}

/** Un tramo de una referencia APA: texto normal, en cursiva o un enlace (DOI o dirección). */
export interface SegmentoReferencia {
  t: string;
  cursiva?: boolean;
  url?: string;
}

export interface ObjetoDocumento {
  nombre: string;
  atributos: string[];
}

export interface Funcion {
  titulo: string;
  modelo: string;
  algoritmo: string;
  tecnologias: string;
  natural: string[];
  artificial: string[];
  reflejo?: string;
  nombre: string;
  figura: string;
  pie: PieFigura;
}

export interface Contenido {
  encabezado: Encabezado;
  titular: string;
  integrantes: Integrante[];
  aviso_reparto: string;
  problema: string[];
  tabla_funciones: FilaFuncion[];
  funciones: Record<ClaveFuncion, Funcion>;
  unificado: string[];
  figura_unificada: string;
  pie_unificado: PieFigura;
  /** Esbozo del modelo de alto nivel tal como lo dice el documento: objetos con atributos y sus relaciones. */
  modelo_alto_nivel: string;
  modelo_objetos: ObjetoDocumento[];
  conclusion: string;
  referencias: string[];
  referencias_apa: SegmentoReferencia[][];
  enunciado: { pasos: string[]; suma_puntos: string[]; formato: string };
}

// ── Cumplimiento (GET /api/cumplimiento) ────────────────────────────────────
export interface Requisito {
  id: string;
  grupo: string;
  texto: string;
  cumplido: boolean;
  /** Informativo: se mide y se muestra, pero no cuenta como falla. */
  aviso?: boolean;
  evidencia: string;
  ruta: string;
}

// ── Entregables (GET /api/entregables) ──────────────────────────────────────
export interface ArchivoEntregable {
  ruta: string;
  nombre: string;
  tipo: string;
  criterio: string;
  detalle: string;
  bytes: number;
  sha256: string;
}

export interface Entrega extends ArchivoEntregable {
  contenido: { nombre: string; bytes: number }[];
  leeme: string;
}

export interface Paquete {
  id: string;
  estado: 'pendiente' | 'completada' | 'error';
  archivo: string | null;
  n_archivos: number | null;
  bytes: number | null;
  sha256: string | null;
  error: string | null;
  creado_en?: string;
  completado_en?: string | null;
}

export interface Entregables {
  archivos: ArchivoEntregable[];
  total_bytes: number;
  entrega: Entrega | null;
  ultimo_paquete: Paquete | null;
  recientes: Paquete[];
}

// ── Modelo y simulador ──────────────────────────────────────────────────────
export type Accion = 'insistir' | 'esperar' | 'avisar';
export type Resultado = 'acepto' | 'se_nego' | 'se_altero';
export type Polaridad = 'negativa' | 'neutra' | 'positiva';
export type Franja = 'manana' | 'tarde' | 'noche';
export type Contacto = 'ninguno' | 'obstaculo' | 'contacto';
export type Etapa = 'percepcion' | 'memoria' | 'emocion' | 'seleccion' | 'motora';
export type Perfil = 'receptiva' | 'reacia' | 'sensible';

export interface Escenario {
  hora_dosis: boolean;
  franja: Franja;
  medicamento: string;
  polaridad: Polaridad;
  intensidad: number;
  envase_reconocido: boolean;
  bateria: number;
  contacto: Contacto;
}

export interface ObjetoModelo {
  nombre: string;
  descripcion: string;
  variables: string[];
}

export interface Relacion {
  de: string;
  a: string;
  texto: string;
  cardinalidad: string;
}

export interface PresetEscenario {
  id: string;
  nombre: string;
  descripcion: string;
  escenario: Omit<Escenario, 'medicamento'> & { medicamento?: string };
}

export interface Modelo {
  objetos: ObjetoModelo[];
  relaciones: Relacion[];
  parametros: {
    alfa: number;
    umbral_malestar: number;
    bateria_baja: number;
    memoria_trabajo: number;
    recompensa: Record<Resultado, number>;
    costo: Record<Accion, number>;
    prior: Record<Polaridad, Record<Accion, number>>;
    ajuste_negativa: Record<Accion, number>;
  };
  vocabulario: {
    acciones: Accion[];
    resultados: Resultado[];
    polaridades: Polaridad[];
    franjas: Franja[];
    contactos: Contacto[];
    medicamentos: string[];
    etiquetas: Record<string, string>;
  };
  perfiles: Record<Perfil, { nombre: string; descripcion: string; accion_optima: Accion }>;
  escenarios: PresetEscenario[];
}

export interface Episodio {
  n: number;
  situacion: string;
  accion: Accion;
  resultado: Resultado;
  recompensa: number;
  antes: number;
  despues: number;
}

/** La memoria del robot: vive en el navegador y viaja con cada petición. */
export interface MemoriaRobot {
  valores: Record<string, Record<Accion, number>>;
  visitas: Record<string, number>;
  episodios: Episodio[];
}

export interface Situacion {
  clave: string;
  quien: string;
  medicamento: string;
  franja: Franja;
  estado: string;
}

export interface PasoCognitivo {
  etapa: Etapa;
  titulo: string;
  detalle: string[];
}

export interface CampoPizarra {
  campo: string;
  valor: string;
  escribe: 'percepcion' | 'memoria' | 'emocion' | 'homeostasis';
}

export interface OpcionMarcador {
  accion: Accion;
  etiqueta: string;
  valor: number;
  descartada: boolean;
  motivo: string;
  rango: number;
}

export interface MetaRobot {
  meta: string;
  etiqueta: string;
  prioridad: number;
  motivo: string;
}

export interface AccionElegida {
  clave: string;
  etiqueta: string;
  via: 'planificada' | 'atajo_malestar' | 'reflejo';
}

export interface PasoSimulador {
  situacion: Situacion;
  ruta: Etapa[];
  omitidas: string[];
  atajo: 'reflejo' | 'malestar' | null;
  pasos: PasoCognitivo[];
  pizarra: CampoPizarra[];
  opciones: OpcionMarcador[];
  valores_aprendidos: boolean;
  metas: MetaRobot[];
  meta: string | null;
  accion: AccionElegida;
  refuerzo_aplicable: boolean;
  nota: string;
  memoria: MemoriaRobot;
}

export interface DetalleRefuerzo {
  situacion: string;
  accion: Accion;
  resultado: Resultado;
  recompensa: number;
  antes: number;
  despues: number;
  delta: number;
  visitas: number;
  formula: string;
}

export interface RespuestaRefuerzo {
  memoria: MemoriaRobot;
  refuerzo: DetalleRefuerzo;
  opciones: OpcionMarcador[];
}

export interface PuntoCurva {
  episodio: number;
  tasa_aceptacion: number;
  recompensa_media: number;
  valores: Record<Accion, number>;
}

export interface ResultadoEntrenamiento {
  perfil: Perfil;
  episodios: number;
  semilla: number;
  epsilon: number;
  situacion: Situacion;
  curva: PuntoCurva[];
  valores_finales: Record<Accion, number>;
  orden_final: Accion[];
  accion_optima: Accion;
  esperado: Record<Accion, number>;
  elegidas: Record<Accion, number>;
  /** La opción que más elige en el último tercio de los episodios (con ella se decide «aprendió»). */
  preferida: Accion;
  aprendio: boolean;
}

export interface Entrenamiento {
  id: string;
  estado: 'pendiente' | 'completada' | 'error';
  parametros?: { perfil: Perfil; episodios: number; epsilon: number; semilla: number };
  resultado: ResultadoEntrenamiento | null;
  error: string | null;
  duracion_ms: number | null;
}
