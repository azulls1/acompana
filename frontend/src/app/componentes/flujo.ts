import { Component, input } from '@angular/core';

/**
 * Diagrama de flujo de una función cognitiva en dos filas: los pasos del modelo natural (arriba) y su
 * transferencia al algoritmo (abajo), en correspondencia uno a uno. El reflejo se dibuja como atajo punteado.
 */
@Component({
  selector: 'app-flujo',
  template: `
    <!-- Escritorio: dos filas alineadas -->
    <div class="hidden lg:block">
      <div class="grid grid-cols-[6rem_repeat(5,minmax(0,1fr))]">
        <p class="self-center pr-2 font-mono text-micro uppercase leading-tight tracking-wider text-pine">Modelo<br />natural</p>
        @for (t of natural(); track $index; let i = $index) {
          <div class="relative px-2.5 stagger-item" [style.animation-delay.ms]="i * 80">
            <div class="flex h-full min-h-[4.25rem] items-center gap-2 rounded-xl border border-fog bg-acento-suave p-2.5">
              <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-panel font-mono text-etiqueta text-pine">{{ i + 1 }}</span>
              <span class="whitespace-pre-line text-nota leading-snug text-forest">{{ t }}</span>
            </div>
            @if (i < natural().length - 1) { <svg viewBox="0 0 20 12" class="absolute -right-2.5 top-1/2 h-3 w-5 -translate-y-1/2" aria-hidden="true"><path d="M0 6H15M14 2l5 4-5 4" fill="none" stroke="var(--color-apagado)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg> }
          </div>
        }
        <span></span>
        @for (t of natural(); track $index) {
          <div class="flex h-9 items-center justify-center" aria-hidden="true"><svg viewBox="0 0 12 28" class="h-7 w-3"><path d="M6 0V22M2 18l4 6 4-6" fill="none" [attr.stroke]="tinta()" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 3" class="flujo-activo" /></svg></div>
        }
        <p class="self-center pr-2 font-mono text-micro uppercase leading-tight tracking-wider" [class]="texto()">Transferencia<br />al algoritmo</p>
        @for (t of artificial(); track $index; let i = $index) {
          <div class="relative px-2.5 stagger-item" [style.animation-delay.ms]="400 + i * 80">
            <div class="flex h-full min-h-[4.25rem] items-center gap-2 rounded-xl border-2 bg-panel p-2.5 shadow-sm" [class]="borde()">
              <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-etiqueta text-sobre-acento" [class]="solido()">{{ i + 1 }}</span>
              <span class="whitespace-pre-line text-nota font-medium leading-snug text-forest">{{ t }}</span>
            </div>
            @if (i < artificial().length - 1) { <svg viewBox="0 0 20 12" class="absolute -right-2.5 top-1/2 h-3 w-5 -translate-y-1/2" aria-hidden="true"><path d="M0 6H15M14 2l5 4-5 4" fill="none" [attr.stroke]="tinta()" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg> }
          </div>
        }
      </div>
      @if (reflejo()) {
        <div class="grid grid-cols-[6rem_1fr]" aria-hidden="true">
          <span></span>
          <div class="relative h-12">
            <svg class="absolute inset-0 h-full w-full" viewBox="0 0 100 48" preserveAspectRatio="none">
              <path d="M10 0V28H90V6" fill="none" stroke="var(--color-moto)" stroke-width="2" stroke-linejoin="round" stroke-dasharray="6 5" vector-effect="non-scaling-stroke" class="flujo-activo" />
            </svg>
            <span class="absolute h-0 w-0 border-x-5 border-b-8 border-x-transparent border-b-moto" style="left: calc(90% - 5px); top: 0"></span>
            <span class="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-moto bg-moto-suave px-3 py-1 text-xs font-medium text-moto" style="left: 50%; top: 28px">{{ reflejo() }}</span>
          </div>
        </div>
      }
    </div>

    <!-- Móvil: cada paso natural con su paso del algoritmo -->
    <ol class="grid gap-1 lg:hidden">
      @for (t of natural(); track $index; let i = $index) {
        <li>
          <div class="rounded-xl border border-fog bg-acento-suave p-3">
            <p class="font-mono text-micro uppercase tracking-wider text-pine">Modelo natural · paso {{ i + 1 }}</p>
            <p class="mt-0.5 whitespace-pre-line text-sm text-forest">{{ t }}</p>
          </div>
          <div class="flex justify-center py-1" aria-hidden="true"><svg viewBox="0 0 12 22" class="h-5 w-3"><path d="M6 0V16M2 12l4 6 4-6" fill="none" [attr.stroke]="tinta()" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></div>
          <div class="rounded-xl border-2 bg-panel p-3" [class]="borde()">
            <p class="font-mono text-micro uppercase tracking-wider" [class]="texto()">Algoritmo · paso {{ i + 1 }}</p>
            <p class="mt-0.5 whitespace-pre-line text-sm font-medium text-forest">{{ artificial()[i] }}</p>
          </div>
          @if (i < natural().length - 1) { <div class="flex justify-center py-1" aria-hidden="true"><svg viewBox="0 0 12 22" class="h-5 w-3"><path d="M6 0V16M2 12l4 6 4-6" fill="none" stroke="var(--color-fog)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></div> }
        </li>
      }
    </ol>
    @if (reflejo()) {
      <p class="mt-4 rounded-xl border-2 border-dashed border-moto bg-moto-suave p-3 text-sm font-medium text-moto lg:hidden">{{ reflejo() }}</p>
    }
  `,
})
export class Flujo {
  readonly natural = input.required<string[]>();
  readonly artificial = input.required<string[]>();
  readonly reflejo = input('');
  readonly solido = input('bg-forest');
  readonly texto = input('text-forest');
  readonly borde = input('border-forest');
  readonly tinta = input('var(--color-texto)');
}
