import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Datos } from '../core/datos';

@Component({
  selector: 'app-conclusion',
  imports: [Encabezado, Estado, RouterLink],
  template: `
    <app-encabezado titulo="Conclusión" icono="bandera" etiqueta="Cierre">
      <span entrada>Lo que muestra el prototipo Acompaña.</span>
    </app-encabezado>
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (c.value(); as d) {
        <section class="panel max-w-4xl border-l-4 border-l-forest animate-fadeInUp">
          <p class="text-base leading-relaxed text-evergreen">{{ d.conclusion }}</p>
        </section>
        <nav class="mt-8 flex flex-wrap justify-between gap-3" aria-label="Navegación">
          <a routerLink="/simulador" class="foco inline-flex items-center gap-2 rounded-lg border border-fog px-4 py-2 text-sm text-forest hover:border-forest">← Simulador</a>
          <a routerLink="/referencias" class="boton foco">Referencias →</a>
        </nav>
      }
    </app-estado>
  `,
})
export class ConclusionPagina {
  protected readonly c = inject(Datos).contenido;
}
