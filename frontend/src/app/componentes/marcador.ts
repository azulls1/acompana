import { Component, computed, input } from '@angular/core';
import { signo, situacionLegible } from '../core/formato';
import { PasoSimulador } from '../core/modelos';
import { Icono } from './icono';

/**
 * Marcador somático: las tres opciones ordenadas por su valor aprendido (de −1 a +1, eje en cero).
 * Las descartadas por seguridad van tachadas con su motivo.
 */
@Component({
  selector: 'app-marcador',
  imports: [Icono],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <span class="rounded-md bg-acento-suave px-2 py-1 text-xs text-forest">{{ situacion() }}</span>
      <span class="font-mono text-[10px] text-pine" [title]="paso().situacion.clave">{{ paso().situacion.clave }}</span>
      <span class="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
            [class]="paso().valores_aprendidos ? 'bg-bien-suave text-bien' : 'bg-aviso-suave text-aviso'">
        <app-icono [nombre]="paso().valores_aprendidos ? 'checkCirculo' : 'etiqueta'" clase="h-3.5 w-3.5" />
        {{ paso().valores_aprendidos ? 'Valores aprendidos' : 'Valor inicial (sesgo innato)' }}
      </span>
    </div>

    @if (nota(); as n) {
      <p class="mt-3 flex items-start gap-2 rounded-lg bg-emo-suave p-3 text-[13px] text-evergreen"><app-icono nombre="alerta" clase="mt-0.5 h-4 w-4 shrink-0 text-emo" /> {{ n }}</p>
    }

    <ol class="mt-4 grid gap-3" [class.opacity-60]="uso() !== 'normal'" aria-label="Opciones ordenadas por el marcador somático">
      @for (o of opciones(); track o.accion) {
        <li class="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[2rem_11.5rem_1fr_3.5rem]">
          <span class="hidden h-7 w-7 items-center justify-center rounded-full font-display text-xs font-semibold sm:flex"
                [class]="o.descartada ? 'bg-fog/60 text-pine' : o.rango === 1 ? 'bg-forest text-white' : 'bg-acento-suave text-forest'">{{ o.rango }}</span>
          <span class="min-w-0">
            <span class="block text-sm font-medium" [class]="o.descartada ? 'text-pine line-through' : 'text-forest'">
              <span class="font-mono text-[11px] sm:hidden">{{ o.rango }}. </span>{{ o.etiqueta }}</span>
            @if (esElegida(o.accion)) { <span class="inline-block rounded bg-forest px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">elegida</span> }
          </span>
          @if (o.descartada) {
            <span class="rayado flex h-4 items-center rounded-full border border-dashed border-fog" aria-hidden="true"></span>
            <span class="font-mono text-xs text-pine sm:text-right">descartada</span>
            <span class="text-[12px] text-mal sm:col-span-3 sm:col-start-2">{{ o.motivo }}</span>
          } @else {
            <span class="relative block h-4 rounded-full bg-acento-suave" role="img" [attr.aria-label]="o.etiqueta + ': valor ' + texto(o.valor)">
              <span class="absolute inset-y-[-3px] left-1/2 z-10 w-px bg-forest/60"></span>
              <span class="barra-valor absolute inset-y-0 rounded-full" [class]="o.valor >= 0 ? 'bg-bien' : 'bg-mal'"
                    [class.ring-2]="esElegida(o.accion)" [class.ring-forest]="esElegida(o.accion)"
                    [style.left.%]="izq(o.valor)" [style.width.%]="ancho(o.valor)"></span>
            </span>
            <span class="font-mono text-sm tabular-nums sm:text-right" [class]="o.valor >= 0 ? 'text-bien' : 'text-mal'">{{ texto(o.valor) }}</span>
          }
        </li>
      }
    </ol>
    <div class="mt-3 hidden grid-cols-[2rem_11.5rem_1fr_3.5rem] gap-x-3 font-mono text-[10px] text-pine sm:grid" aria-hidden="true">
      <span></span><span></span>
      <span class="flex justify-between"><span>−1 · evitar</span><span>0</span><span>+1 · favorecer</span></span><span></span>
    </div>
  `,
})
export class Marcador {
  readonly paso = input.required<PasoSimulador>();
  protected readonly situacion = computed(() => situacionLegible(this.paso().situacion.clave));
  protected readonly opciones = computed(() => [...this.paso().opciones].sort((a, b) => a.rango - b.rango));
  /** Cómo se usó el marcador en este recorrido. */
  protected readonly uso = computed<'normal' | 'malestar' | 'reflejo' | 'sin_toma'>(() => {
    const p = this.paso();
    if (p.atajo === 'reflejo') return 'reflejo';
    if (p.atajo === 'malestar') return 'malestar';
    return p.meta === 'entregar_dosis' ? 'normal' : 'sin_toma';
  });
  protected readonly nota = computed(() => {
    switch (this.uso()) {
      case 'malestar': return 'Malestar intenso: la cola de opciones se omitió y se avisó a la familia. Estos valores son de referencia, no decidieron la acción.';
      case 'reflejo': return 'El reflejo de paro no consulta al marcador somático. Estos valores son de referencia.';
      case 'sin_toma': return 'Sin dosis pendiente no hay toma que ordenar: el marcador no se usó. Estos valores son de referencia.';
      default: return '';
    }
  });

  protected esElegida(a: string) {
    const p = this.paso();
    return this.uso() !== 'reflejo' && this.uso() !== 'sin_toma' && p.accion.clave === a;
  }
  protected texto(v: number) {
    return signo(v);
  }
  private acotar(v: number) {
    return Math.max(-1, Math.min(1, v));
  }
  protected izq(v: number) {
    const x = this.acotar(v);
    return x >= 0 ? 50 : 50 + x * 50;
  }
  protected ancho(v: number) {
    return Math.abs(this.acotar(v)) * 50;
  }
}
