import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Datos } from '../core/datos';

@Component({
  selector: 'app-referencias',
  imports: [Encabezado, Estado, RouterLink],
  template: `
    <app-encabezado titulo="Referencias" icono="libro" etiqueta="Formato APA">
      <span entrada>Las {{ c.value()?.referencias?.length ?? '' }} fuentes del documento, tal como se citan en él: con cursivas y enlaces a los DOI.</span>
    </app-encabezado>
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (c.value(); as d) {
        <section class="panel max-w-4xl animate-fadeInUp">
          <ul class="grid gap-3">
            @for (r of d.referencias_apa; track $index) {
              <li class="sangria-francesa text-lectura leading-relaxed text-evergreen">@for (s of r; track $index) {@if (s.url) {<a [href]="s.url" target="_blank" rel="noopener" class="foco break-all text-forest underline underline-offset-2">{{ s.t }}</a>} @else if (s.cursiva) {<em>{{ s.t }}</em>} @else {{{ s.t }}}}</li>
            }
          </ul>
        </section>
        <nav class="mt-8 flex flex-wrap justify-between gap-3" aria-label="Navegación">
          <a routerLink="/conclusion" class="foco inline-flex items-center gap-2 rounded-lg border border-fog px-4 py-2 text-sm text-forest hover:border-forest">← Conclusión</a>
          <a routerLink="/cumplimiento" class="boton foco">Cumplimiento →</a>
        </nav>
      }
    </app-estado>
  `,
})
export class ReferenciasPagina {
  protected readonly c = inject(Datos).contenido;
}
