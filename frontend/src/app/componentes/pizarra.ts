import { Component, input } from '@angular/core';
import { limpiar } from '../core/formato';
import { ROL_PIZARRA } from '../core/etapas';
import { CampoPizarra } from '../core/modelos';

/** Pizarra común (memoria de trabajo): cada dato con el color de quien lo escribe. */
@Component({
  selector: 'app-pizarra',
  template: `
    <ul class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-etiqueta text-tenue" aria-label="Quién escribe en la pizarra">
      @for (r of roles; track r[0]) {
        <li class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full" [class]="r[1].punto"></span>{{ r[1].nombre }}</li>
      }
    </ul>
    <ul class="stagger-children grid gap-2 sm:grid-cols-2">
      @for (c of campos(); track c.campo + c.escribe) {
        <li class="flex min-w-0 items-start gap-2 rounded-lg border px-3 py-2" [class]="rol(c.escribe).chip">
          <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" [class]="rol(c.escribe).punto"></span>
          <span class="min-w-0">
            <span class="block font-mono text-micro uppercase tracking-wider text-pine">{{ c.campo }}</span>
            <span class="block text-detalle leading-snug text-forest">{{ limpiar(c.valor) }}</span>
          </span>
        </li>
      } @empty {
        <li class="text-sm text-tenue sm:col-span-2">Todavía no hay datos en la pizarra.</li>
      }
    </ul>
  `,
})
export class Pizarra {
  readonly campos = input.required<CampoPizarra[]>();
  protected readonly limpiar = limpiar;
  protected readonly roles = Object.entries(ROL_PIZARRA);
  protected rol(r: string) {
    return ROL_PIZARRA[r] ?? ROL_PIZARRA['memoria'];
  }
}
