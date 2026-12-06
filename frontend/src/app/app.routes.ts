import { ResolveFn, Routes } from '@angular/router';

const t = (s: string) => `${s} · Acompaña`;

const NOMBRES_FUNCION: Record<string, string> = { percepcion: 'Percepción', motora: 'Función motora', memoria: 'Memoria', emocion: 'Emoción' };
const tituloFuncion: ResolveFn<string> = (ruta) => t(NOMBRES_FUNCION[ruta.paramMap.get('clave') ?? ''] ?? 'Función');

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'resumen' },
  { path: 'resumen', title: t('Resumen'), loadComponent: () => import('./paginas/resumen').then((m) => m.ResumenPagina) },
  { path: 'problema', title: t('El problema'), loadComponent: () => import('./paginas/problema').then((m) => m.ProblemaPagina) },
  { path: 'equipo', title: t('Equipo'), loadComponent: () => import('./paginas/equipo').then((m) => m.EquipoPagina) },
  { path: 'funcion/:clave', title: tituloFuncion, loadComponent: () => import('./paginas/funcion').then((m) => m.FuncionPagina) },
  { path: 'unificado', title: t('Diagrama unificado'), loadComponent: () => import('./paginas/unificado').then((m) => m.UnificadoPagina) },
  { path: 'modelo', title: t('Modelo de objetos'), loadComponent: () => import('./paginas/modelo').then((m) => m.ModeloPagina) },
  { path: 'simulador', title: t('Simulador'), loadComponent: () => import('./paginas/simulador').then((m) => m.SimuladorPagina) },
  { path: 'conclusion', title: t('Conclusión'), loadComponent: () => import('./paginas/conclusion').then((m) => m.ConclusionPagina) },
  { path: 'referencias', title: t('Referencias'), loadComponent: () => import('./paginas/referencias').then((m) => m.ReferenciasPagina) },
  { path: 'cumplimiento', title: t('Cumplimiento'), loadComponent: () => import('./paginas/cumplimiento').then((m) => m.CumplimientoPagina) },
  { path: 'descargas', title: t('Descargas'), loadComponent: () => import('./paginas/descargas').then((m) => m.DescargasPagina) },
  // Cualquier otra dirección: página 404 con la URL pedida y salida a Resumen (ya no se redirige en silencio)
  { path: '**', title: t('Página no encontrada'), loadComponent: () => import('./paginas/no-encontrada').then((m) => m.NoEncontradaPagina) },
];
