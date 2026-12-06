import { Injectable } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Contenido, Modelo, Requisito } from './modelos';

/** Recursos de solo lectura que comparten varias páginas: se piden una sola vez. */
@Injectable({ providedIn: 'root' })
export class Datos {
  readonly contenido = httpResource<Contenido>(() => '/api/contenido');
  readonly modelo = httpResource<Modelo>(() => '/api/modelo');
  readonly cumplimiento = httpResource<Requisito[]>(() => '/api/cumplimiento');
}

/** Orden en que se presentan las cuatro funciones cognitivas. */
export const CLAVES_FUNCION = ['percepcion', 'motora', 'memoria', 'emocion'] as const;
