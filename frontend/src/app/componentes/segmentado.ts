import { Component, input, model } from '@angular/core';

export interface OpcionSegmento<T> {
  valor: T;
  texto: string;
}

/** Selector de una opción entre pocas (botones tipo interruptor), accesible con teclado y lector de pantalla. */
@Component({
  selector: 'app-segmentado',
  template: `
    <div class="inline-flex flex-wrap gap-1 rounded-lg bg-acento-suave p-1" role="group" [attr.aria-label]="etiqueta()">
      @for (o of opciones(); track o.texto) {
        <button type="button" (click)="valor.set(o.valor)" [attr.aria-pressed]="valor() === o.valor"
                class="foco rounded-md px-3 py-1.5 text-xs font-medium transition"
                [class]="valor() === o.valor ? 'bg-forest text-sobre-acento shadow-sm' : 'text-evergreen hover:bg-panel'">{{ o.texto }}</button>
      }
    </div>
  `,
})
export class Segmentado<T> {
  readonly opciones = input.required<OpcionSegmento<T>[]>();
  readonly etiqueta = input.required<string>();
  readonly valor = model.required<T>();
}
