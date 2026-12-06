import { Component, inject } from '@angular/core';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Revelar } from '../componentes/revelar';
import { Datos } from '../core/datos';

@Component({
  selector: 'app-problema',
  imports: [Encabezado, Estado, Revelar],
  template: `
    <app-encabezado titulo="El problema y las funciones del agente" icono="alerta" etiqueta="Pasos 1 y 2 · problema y funciones">
      <span entrada>Un problema real, la adherencia a los medicamentos de personas mayores que viven solas, y las funciones computacionales que necesita el agente para ayudar.</span>
    </app-encabezado>
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (c.value(); as d) {
        <section class="panel grid max-w-4xl gap-4 border-l-4 border-l-forest animate-fadeInUp">
          @for (p of d.problema; track $index) { <p class="text-lectura leading-relaxed text-evergreen">{{ p }}</p> }
        </section>

        <h2 class="seccion mt-8">Tabla 1 · funciones, bioinspiración, modelo y responsable</h2>
        <section class="panel overflow-x-auto !p-0" appRevelar>
          <table class="tabla min-w-[40rem]">
            <caption class="sr-only">Tabla 1. Funciones del agente, su bioinspiración, el modelo cognitivo y el responsable</caption>
            <thead><tr><th scope="col" class="!px-4">Función</th><th scope="col">Bioinspiración</th><th scope="col">Modelo</th><th scope="col">Responsable</th></tr></thead>
            <tbody class="stagger-children">
              @for (f of d.tabla_funciones; track f.funcion) {
                <tr class="transition hover:bg-acento-suave/60">
                  <th scope="row" class="!px-4 text-left font-medium text-forest">{{ f.funcion }}</th>
                  <td class="text-evergreen">{{ f.bioinspiracion }}</td>
                  <td class="text-evergreen">{{ f.modelo }}</td>
                  <td class="text-evergreen">{{ f.responsable }}</td>
                </tr>
              }
            </tbody>
          </table>
        </section>
        <p class="mt-2 text-xs text-tenue">El reparto de responsables es una propuesta del equipo; consulta la página Equipo.</p>
      }
    </app-estado>
  `,
})
export class ProblemaPagina {
  protected readonly c = inject(Datos).contenido;
}
