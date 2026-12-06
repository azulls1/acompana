import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { limpiar } from '../core/formato';
import { ETAPAS, InfoEtapa } from '../core/etapas';
import { Etapa, PasoSimulador } from '../core/modelos';
import { Icono } from './icono';

/**
 * Canal cognitivo del simulador: las cinco etapas como tarjetas conectadas, los dos atajos como conectores
 * visibles y, debajo, el detalle de lo que hizo cada etapa en este recorrido (o por qué se saltó).
 */
@Component({
  selector: 'app-etapas',
  imports: [Icono],
  template: `
    <div aria-live="polite">
      @if (paso().atajo; as a) {
        <div class="mb-4 flex items-start gap-3 rounded-xl border-l-4 p-4 animate-fadeInUp"
             [class]="a === 'reflejo' ? 'border-l-moto bg-moto-suave' : 'border-l-emo bg-emo-suave'">
          <app-icono [nombre]="a === 'reflejo' ? 'rayo' : 'alerta'" [clase]="'mt-0.5 h-5 w-5 shrink-0 ' + (a === 'reflejo' ? 'text-moto' : 'text-emo')" />
          <div class="text-sm leading-relaxed text-evergreen">
            <p class="font-semibold text-forest">{{ a === 'reflejo' ? 'Atajo del reflejo: del sensor directo al motor' : 'Atajo de malestar intenso: la emoción salta la cola' }}</p>
            <p>{{ a === 'reflejo'
              ? 'El paro no pasa por la memoria, la emoción ni la selección de la acción, como el reflejo medular.'
              : 'El marcador somático no compara opciones: manda avisar a la familia sin esperar al planificador.' }}</p>
            @if (paso().nota) { <p class="mt-1 text-tenue">{{ paso().nota }}</p> }
          </div>
        </div>
      } @else if (paso().nota) {
        <p class="mb-4 rounded-xl bg-acento-suave p-3 text-sm text-evergreen">{{ paso().nota }}</p>
      }
    </div>

    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs text-tenue">Las etapas encendidas se ejecutan en este recorrido; las atenuadas se saltan.</p>
      <button type="button" class="inline-flex items-center gap-1.5 rounded-lg border border-fog px-3 py-1.5 text-xs text-forest transition hover:border-forest foco"
              (click)="reproducir()" [disabled]="reproduciendo()">
        <app-icono [nombre]="reproduciendo() ? 'pausa' : 'reproducir'" clase="h-3.5 w-3.5" /> {{ reproduciendo() ? 'Reproduciendo…' : 'Reproducir recorrido' }}
      </button>
    </div>

    <!-- Las cinco etapas, conectadas -->
    <ol class="grid grid-cols-1 gap-1 lg:grid-cols-5 lg:gap-0" aria-label="Etapas del canal cognitivo">
      @for (e of etapas; track e.clave + encendida(e.clave); let i = $index) {
        <li class="relative lg:px-3">
          <div class="h-full rounded-xl border p-3 transition-colors" [class]="encendida(e.clave) ? e.suave + ' ' + e.borde + ' nodo-enciende nodo-pulso' : 'border-dashed border-fog bg-panel'"
               [style.animation-delay.ms]="i * 110" [attr.aria-current]="actual() === i ? 'step' : null">
            <div class="flex items-center gap-2">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" [class]="encendida(e.clave) ? e.solido + ' text-sobre-acento' : 'bg-acento-suave text-pine'">
                <app-icono [nombre]="e.icono" clase="h-4 w-4" />
              </span>
              <span class="font-mono text-micro text-pine">{{ i + 1 }}</span>
            </div>
            <p class="mt-2 font-display text-sm font-semibold leading-tight" [class]="encendida(e.clave) ? 'text-forest' : 'text-pine'">{{ e.nombre }}</p>
            <p class="mt-0.5 text-etiqueta" [class]="encendida(e.clave) ? e.texto + ' font-medium' : 'text-pine'">{{ esActiva(e.clave) ? 'Se ejecuta' : 'Se salta' }}</p>
          </div>
          @if (i < etapas.length - 1) {
            <svg viewBox="0 0 24 12" class="absolute -right-3 top-1/2 hidden h-3 w-6 -translate-y-1/2 lg:block" aria-hidden="true">
              <path d="M0 6H19M18 2l5 4-5 4" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    [attr.stroke]="conectorActivo(i) ? 'var(--color-texto)' : 'var(--color-fog)'" [class]="conectorActivo(i) ? 'flujo-activo' : ''" />
            </svg>
            <span class="mx-auto block h-3 w-0.5 lg:hidden" [class]="conectorActivo(i) ? 'bg-forest' : 'bg-fog'" aria-hidden="true"></span>
          }
        </li>
      }
    </ol>

    <!-- Los dos atajos (escritorio): rutas que puentean las etapas del medio -->
    <div class="relative mt-1 hidden h-[76px] lg:block" aria-hidden="true">
      <svg class="absolute inset-0 h-full w-full" viewBox="0 0 100 76" preserveAspectRatio="none">
        <path d="M10 0V60H94V6" fill="none" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"
              [attr.stroke]="paso().atajo === 'reflejo' ? 'var(--color-moto)' : 'var(--color-fog)'" [class]="paso().atajo === 'reflejo' ? 'flujo-activo' : 'flujo-inactivo'" />
        <path d="M50 0V28H86V6" fill="none" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"
              [attr.stroke]="paso().atajo === 'malestar' ? 'var(--color-emo)' : 'var(--color-fog)'" [class]="paso().atajo === 'malestar' ? 'flujo-activo' : 'flujo-inactivo'" />
      </svg>
      <span class="absolute top-0 h-0 w-0 border-x-5 border-b-8 border-x-transparent" style="left: calc(94% - 5px)"
            [class]="paso().atajo === 'reflejo' ? 'border-b-moto' : 'border-b-fog'"></span>
      <span class="absolute top-0 h-0 w-0 border-x-5 border-b-8 border-x-transparent" style="left: calc(86% - 5px)"
            [class]="paso().atajo === 'malestar' ? 'border-b-emo' : 'border-b-fog'"></span>
      <span class="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-3 py-0.5 text-etiqueta" style="left: 30%; top: 60px"
            [class]="paso().atajo === 'reflejo' ? 'border-moto bg-moto font-medium text-sobre-acento' : 'border-fog bg-panel text-pine'">Atajo del reflejo · sensor → motor</span>
      <span class="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-3 py-0.5 text-etiqueta" style="left: 68%; top: 28px"
            [class]="paso().atajo === 'malestar' ? 'border-emo bg-emo font-medium text-sobre-acento' : 'border-fog bg-panel text-pine'">Malestar intenso · emoción → aviso</span>
    </div>
    <ul class="mt-3 flex flex-wrap gap-2 lg:hidden" aria-label="Atajos del canal">
      <li class="rounded-full border px-3 py-1 text-etiqueta" [class]="paso().atajo === 'reflejo' ? 'border-moto bg-moto font-medium text-sobre-acento' : 'border-fog bg-panel text-pine'">Atajo del reflejo · percepción → motora</li>
      <li class="rounded-full border px-3 py-1 text-etiqueta" [class]="paso().atajo === 'malestar' ? 'border-emo bg-emo font-medium text-sobre-acento' : 'border-fog bg-panel text-pine'">Malestar intenso · emoción → aviso a la familia</li>
    </ul>

    <!-- Detalle por etapa -->
    <ol class="mt-5 grid gap-2" aria-label="Detalle de cada etapa en este recorrido">
      @for (e of etapas; track e.clave + encendida(e.clave); let i = $index) {
        @let p = detalle(e.clave);
        <li class="rounded-xl border p-3 sm:p-4 transition-colors" [class]="encendida(e.clave) && p ? 'bg-panel border-fog nodo-enciende' : 'border-dashed border-fog bg-acento-suave/50'"
            [style.animation-delay.ms]="i * 110">
          <div class="flex items-start gap-3">
            <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-etiqueta"
                  [class]="encendida(e.clave) && p ? e.solido + ' text-sobre-acento' : 'bg-fog/60 text-pine'">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              @if (p) {
                <p class="text-sm font-semibold" [class]="encendida(e.clave) ? 'text-forest' : 'text-pine'">{{ limpiar(p.titulo) }}</p>
                @if (encendida(e.clave)) {
                  <ul class="mt-1 grid gap-0.5 text-detalle leading-relaxed text-evergreen">
                    @for (d of p.detalle; track $index) { <li class="flex gap-2"><span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-pine"></span><span>{{ limpiar(d) }}</span></li> }
                  </ul>
                }
              } @else {
                <p class="text-sm font-medium text-pine">{{ e.nombre }} <span class="ml-1 rounded bg-panel px-1.5 py-0.5 font-mono text-micro uppercase tracking-wider">se salta</span></p>
                <p class="text-detalle text-tenue">{{ motivoOmitida(e.clave) }}</p>
              }
            </div>
          </div>
        </li>
      }
    </ol>
  `,
})
export class Etapas {
  readonly paso = input.required<PasoSimulador>();
  protected readonly etapas: InfoEtapa[] = ETAPAS;
  protected readonly limpiar = limpiar;
  /** Índice de la última etapa encendida durante la reproducción; -1 = sin reproducción (todo encendido). */
  protected readonly actual = signal(-1);
  protected readonly reproduciendo = signal(false);
  private temporizador: ReturnType<typeof setInterval> | undefined;
  private readonly rutaSet = computed(() => new Set<string>(this.paso().ruta));

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.temporizador));
  }

  protected esActiva(c: Etapa) {
    return this.rutaSet().has(c);
  }
  /** Activa en la ruta y ya alcanzada por la reproducción. */
  protected encendida(c: Etapa) {
    const i = ETAPAS.findIndex((e) => e.clave === c);
    return this.esActiva(c) && (this.actual() === -1 || i <= this.actual());
  }
  protected conectorActivo(i: number) {
    return this.encendida(ETAPAS[i].clave) && this.encendida(ETAPAS[i + 1].clave);
  }
  protected detalle(c: Etapa) {
    return this.paso().pasos.find((p) => p.etapa === c);
  }
  protected motivoOmitida(c: Etapa) {
    const a = this.paso().atajo;
    if (a === 'reflejo') return 'El reflejo va directo del sensor al motor y no pasa por esta etapa.';
    if (a === 'malestar' && c === 'seleccion') return 'El malestar intenso salta la cola de opciones: no hay nada que seleccionar.';
    return 'En este recorrido no interviene.';
  }

  protected reproducir() {
    if (this.reproduciendo()) return;
    this.reproduciendo.set(true);
    this.actual.set(-2); // -2: nada encendido todavía (se distingue de -1, que es «todo»)
    let i = -1;
    clearInterval(this.temporizador);
    this.temporizador = setInterval(() => {
      i++;
      if (i >= ETAPAS.length) {
        clearInterval(this.temporizador);
        this.actual.set(-1);
        this.reproduciendo.set(false);
        return;
      }
      this.actual.set(i);
    }, 650);
  }
}
