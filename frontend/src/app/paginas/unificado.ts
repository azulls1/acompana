import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EsquemaUnificado } from '../componentes/esquema-unificado';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Figura } from '../componentes/figura';
import { Icono } from '../componentes/icono';
import { Revelar } from '../componentes/revelar';
import { Datos } from '../core/datos';

@Component({
  selector: 'app-unificado',
  imports: [Encabezado, EsquemaUnificado, Estado, Figura, Icono, Revelar, RouterLink],
  template: `
    <app-encabezado titulo="Diagrama unificado del agente" icono="capas" etiqueta="Paso 7 · integración">
      <span entrada>Las cuatro funciones se integran alrededor de una memoria de trabajo común que hace de pizarra compartida.</span>
    </app-encabezado>
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (c.value(); as d) {
        <section class="panel grid max-w-4xl gap-4 border-l-4 border-l-forest animate-fadeInUp">
          @for (p of d.unificado; track $index) { <p class="text-lectura leading-relaxed text-evergreen">{{ p }}</p> }
        </section>

        <section class="panel mt-6" appRevelar aria-labelledby="h-esquema">
          <h2 id="h-esquema" class="seccion">Esquema animado del flujo</h2>
          <app-esquema-unificado />
        </section>

        <section class="mt-6" appRevelar aria-labelledby="h-robot">
          <h2 id="h-robot" class="seccion">El robot por dentro</h2>
          <p class="mb-3 max-w-3xl text-detalle leading-relaxed text-tenue">Las cuatro funciones como piezas de un gabinete abierto: recorre las etapas, elige la toma normal, el reflejo de paro o el malestar intenso, y mira por qué carril viaja cada señal.</p>
          <app-figura carpeta="anatomia-robot" titulo="El robot por dentro: percepción, memoria, emoción, selección y función motora" alto="66rem" pie="Figura isométrica interactiva · El robot por dentro" />
        </section>

        <figure class="panel mt-6" appRevelar>
          <img [src]="d.figura_unificada" alt="Diagrama unificado del prototipo Acompaña: el entorno con su cámara, micrófono y sensor de fuerza o de proximidad; percepción, memoria de trabajo como pizarra común, memoria a largo plazo, emoción, selección de la acción (árbol de comportamiento), metas, función motora y expresión y aviso. Atajos: el reflejo de paro va del sensor al motor y el malestar intenso va al aviso a la familia. El resultado de la toma vuelve como refuerzo del valor Q a la emoción y la percepción lee la memoria a largo plazo."
               loading="lazy" class="mx-auto h-auto max-h-[46rem] w-full rounded-lg border border-fog/60 bg-panel object-contain" />
          <figcaption class="mt-3 text-center text-xs text-tenue"><span class="font-medium text-forest">Figura {{ d.pie_unificado.numero }}.</span> <em>{{ d.pie_unificado.titulo }}</em> {{ d.pie_unificado.nota }}</figcaption>
        </figure>

        <section class="card-hero !p-6 !text-left sm:!p-8 mt-6" appRevelar>
          <div class="relative flex flex-wrap items-center justify-between gap-4">
            <div class="max-w-xl">
              <p class="font-display text-xl font-semibold text-sobre-acento">Recorre el canal con tus propios escenarios</p>
              <p class="mt-1 text-sm text-sobre-acento/70">En el simulador puedes disparar el reflejo, provocar un malestar intenso o bajar la batería y ver qué etapas se encienden.</p>
            </div>
            <a routerLink="/simulador" class="foco inline-flex items-center gap-2 rounded-lg bg-panel px-5 py-2.5 text-sm font-semibold text-forest shadow-lg transition hover:-translate-y-0.5">
              <app-icono nombre="simulacion" clase="h-4 w-4" /> Abrir el simulador</a>
          </div>
        </section>

        <nav class="mt-8 flex flex-wrap justify-between gap-3" aria-label="Navegación">
          <a routerLink="/funcion/emocion" class="foco inline-flex items-center gap-2 rounded-lg border border-fog px-4 py-2 text-sm text-forest hover:border-forest">← Emoción</a>
          <a routerLink="/modelo" class="boton foco">Modelo de objetos →</a>
        </nav>
      }
    </app-estado>
  `,
})
export class UnificadoPagina {
  protected readonly c = inject(Datos).contenido;
}
