import { Injectable, computed } from '@angular/core';
import { HttpResourceRef, httpResource } from '@angular/common/http';
import { Contenido, Modelo, Requisito } from './modelos';

/**
 * `value()` de un recurso de Angular LANZA una excepción cuando el recurso está en error: leerlo en una plantilla o en un
 * `computed` rompía el ciclo de detección de cambios y la página se quedaba en «Cargando…» en vez de mostrar el error con su
 * botón de reintento. Este envoltorio devuelve el mismo recurso (carga, error, reintento) con un `value()` que da `undefined`
 * mientras no haya valor, que es lo que las plantillas ya esperan.
 */
export function sinLanzar<T>(r: HttpResourceRef<T | undefined>): HttpResourceRef<T | undefined> {
  const valor = computed(() => (r.hasValue() ? r.value() : undefined));
  return Object.defineProperty(Object.create(r), 'value', { value: valor }) as HttpResourceRef<T | undefined>;
}

/** Recursos de solo lectura que comparten varias páginas: se piden una sola vez. */
@Injectable({ providedIn: 'root' })
export class Datos {
  readonly contenido = sinLanzar(httpResource<Contenido>(() => '/api/contenido'));
  readonly modelo = sinLanzar(httpResource<Modelo>(() => '/api/modelo'));
  readonly cumplimiento = sinLanzar(httpResource<Requisito[]>(() => '/api/cumplimiento'));
}

/** Orden en que se presentan las cuatro funciones cognitivas. */
export const CLAVES_FUNCION = ['percepcion', 'motora', 'memoria', 'emocion'] as const;
