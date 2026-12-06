import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Icono } from '../componentes/icono';
import { Datos } from '../core/datos';
import { FUNCION_UI } from '../core/etapas';

@Component({
  selector: 'app-equipo',
  imports: [Encabezado, Estado, Icono, RouterLink],
  template: `
    <app-encabezado titulo="El equipo" icono="equipo" [etiqueta]="c.value()?.encabezado?.equipo ?? 'Equipo'">
      <span entrada>Cuatro integrantes, cada uno con una función cognitiva de naturaleza distinta y un modelo de la neurociencia o la psicología.</span>
    </app-encabezado>
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (c.value(); as d) {
        <div class="mb-6 flex items-start gap-3 rounded-xl border border-aviso/40 bg-aviso-suave p-4 animate-fadeInUp" role="note">
          <app-icono nombre="alerta" clase="mt-0.5 h-5 w-5 shrink-0 text-aviso" />
          <div class="text-sm leading-relaxed text-evergreen"><p class="font-semibold text-forest">Reparto en revisión</p><p>{{ d.aviso_reparto }}</p></div>
        </div>
        <section class="stagger-children grid gap-4 md:grid-cols-2">
          @for (i of d.integrantes; track i.nombre) {
            <article class="panel flex flex-col gap-3" [class.border-forest]="i.titular" [class.border-2]="i.titular">
              <div class="flex items-start gap-3">
                <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sobre-acento" [class]="ui[i.funcion].solido"><app-icono [nombre]="ui[i.funcion].icono" clase="h-6 w-6" /></span>
                <div class="min-w-0">
                  <h2 class="font-display text-base font-semibold leading-snug text-forest">{{ i.nombre }}</h2>
                  <p class="text-xs" [class]="ui[i.funcion].texto"><span class="font-mono uppercase tracking-wider">{{ i.funcion_nombre }}</span></p>
                  @if (i.titular) { <span class="mt-1 inline-block rounded-full bg-forest px-2 py-0.5 font-mono text-micro uppercase tracking-wider text-sobre-acento">Titular del portal</span> }
                </div>
              </div>
              <p class="text-sm text-evergreen">{{ i.titulo }}</p>
              <p class="text-sm text-tenue"><span class="font-medium text-evergreen">Modelo:</span> {{ i.modelo }}</p>
              <a [routerLink]="['/funcion', i.funcion]" class="foco mt-auto inline-flex w-fit items-center gap-1 rounded-lg border border-fog px-3 py-1.5 text-xs text-forest transition hover:border-forest">
                Ver su función <app-icono nombre="flecha" clase="h-3.5 w-3.5" /></a>
            </article>
          }
        </section>
        <p class="mt-6 text-sm text-tenue">{{ d.encabezado.asignatura }} · {{ d.encabezado.universidad }} · Profesora: {{ d.encabezado.profesora }}</p>
      }
    </app-estado>
  `,
})
export class EquipoPagina {
  protected readonly c = inject(Datos).contenido;
  protected readonly ui = FUNCION_UI;
}
