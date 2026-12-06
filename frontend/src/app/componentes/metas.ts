import { Component, computed, input } from '@angular/core';
import { pct } from '../core/formato';
import { PasoSimulador } from '../core/modelos';
import { Icono } from './icono';

/** Metas del momento con su prioridad y la batería como motivo primario homeostático. */
@Component({
  selector: 'app-metas',
  imports: [Icono],
  template: `
    <div class="grid gap-5 md:grid-cols-[1fr_15rem]">
      <div>
        <h3 class="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-pine">Metas ordenadas por prioridad</h3>
        <ul class="grid gap-3">
          @for (m of paso().metas; track m.meta) {
            <li>
              <div class="flex items-baseline justify-between gap-2">
                <span class="text-sm font-medium text-forest">{{ m.etiqueta }}
                  @if (m.meta === paso().meta) { <span class="ml-1 rounded bg-forest px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">activa</span> }</span>
                <span class="font-mono text-xs tabular-nums text-evergreen">{{ pct(m.prioridad) }}</span>
              </div>
              <div class="mt-1 h-2 overflow-hidden rounded-full bg-acento-suave" role="img" [attr.aria-label]="m.etiqueta + ': prioridad ' + pct(m.prioridad)">
                <div class="barra-ancho-suave h-full rounded-full" [class]="m.meta === paso().meta ? 'bg-forest' : 'bg-moss'" [style.width.%]="m.prioridad * 100"></div>
              </div>
              <p class="mt-1 text-xs text-tenue">{{ m.motivo }}</p>
            </li>
          }
        </ul>
      </div>
      <div class="rounded-xl border border-fog p-4" [class.border-mal]="baja()" [class.bg-mal-suave]="baja()">
        <h3 class="mb-3 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine"><app-icono nombre="bateria" clase="h-3.5 w-3.5" /> Batería · motivo homeostático</h3>
        <div class="flex items-center gap-1" role="img" [attr.aria-label]="'Batería al ' + bateria() + ' por ciento'">
          <span class="relative block h-9 flex-1 overflow-hidden rounded-md border-2 border-forest bg-white">
            <span class="barra-ancho-suave absolute inset-y-0 left-0" [class]="color()" [style.width.%]="bateria()"></span>
          </span>
          <span class="h-4 w-1.5 rounded-r bg-forest"></span>
        </div>
        <p class="mt-2 font-display text-2xl font-semibold tabular-nums text-forest">{{ bateria() }} %</p>
        <p class="text-xs" [class]="baja() ? 'font-medium text-mal' : 'text-tenue'" aria-live="polite">
          {{ baja() ? 'Batería baja: la recarga se vuelve un motivo' + (paso().meta === 'entregar_dosis' ? ', pero la dosis pendiente va primero.' : ' y gana prioridad.') : 'Nivel suficiente: no compite con las demás metas.' }}</p>
        <p class="mt-1 font-mono text-[10px] text-pine">Umbral de batería baja: {{ umbral() }} %</p>
      </div>
    </div>
  `,
})
export class Metas {
  readonly paso = input.required<PasoSimulador>();
  readonly bateria = input.required<number>();
  readonly umbral = input(20);
  protected readonly pct = pct;
  protected readonly baja = computed(() => this.bateria() <= this.umbral());
  protected readonly color = computed(() => (this.baja() ? 'bg-mal' : this.bateria() <= this.umbral() * 2 ? 'bg-aviso' : 'bg-bien'));
}
