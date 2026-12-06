import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Estado } from '../componentes/estado';
import { Icono } from '../componentes/icono';
import { Kpi } from '../componentes/kpi';
import { Revelar } from '../componentes/revelar';
import { CLAVES_FUNCION, Datos } from '../core/datos';
import { FUNCION_UI } from '../core/etapas';

@Component({
  selector: 'app-resumen',
  imports: [Estado, Icono, Kpi, Revelar, RouterLink],
  template: `
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (c.value(); as d) {
        <section class="card-hero !p-6 !text-left sm:!p-10 animate-fadeInUp">
          <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div class="orbe absolute -right-24 -top-24 h-72 w-72 rounded-full bg-pine/25 blur-3xl"></div>
            <div class="orbe orbe--lento absolute -bottom-28 left-16 h-64 w-64 rounded-full bg-moss/15 blur-3xl"></div>
          </div>
          <div class="relative grid gap-8 lg:grid-cols-[1fr_19rem] lg:items-end">
            <div>
              <span class="inline-flex items-center gap-2 rounded-full border border-sobre-acento/10 bg-sobre-acento/10 px-3 py-1 font-mono text-etiqueta text-sobre-acento/85">
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-bien-claro"></span> Actividad 2 grupal · {{ d.encabezado.equipo }}</span>
              <h1 class="mt-4 font-display text-3xl font-semibold leading-tight text-sobre-acento sm:text-4xl">Acompaña<span class="block text-xl font-medium text-sobre-acento/80 sm:text-2xl">Robot bioinspirado para la toma segura de medicamentos en casa</span></h1>
              <p class="mt-4 max-w-2xl text-lectura leading-relaxed text-sobre-acento/75">{{ d.problema[0] }}</p>
              <div class="mt-6 flex flex-wrap gap-3">
                <a routerLink="/simulador" class="foco inline-flex items-center gap-2 rounded-lg bg-panel px-5 py-2.5 text-sm font-semibold text-forest shadow-lg transition hover:-translate-y-0.5">
                  <app-icono nombre="simulacion" clase="h-4 w-4" /> Probar el simulador</a>
                <a routerLink="/funcion/percepcion" class="foco inline-flex items-center gap-2 rounded-lg border border-sobre-acento/25 px-5 py-2.5 text-sm text-sobre-acento transition hover:bg-sobre-acento/10">
                  <app-icono nombre="capas" clase="h-4 w-4" /> Ver las cuatro funciones</a>
              </div>
            </div>
            <div class="rounded-xl border border-sobre-acento/10 bg-sobre-acento/5 p-4">
              <p class="mb-3 font-mono text-micro uppercase tracking-rotulo text-sobre-acento/70">La actividad</p>
              <ul class="grid gap-2 text-sm text-sobre-acento/90">
                <li>{{ d.encabezado.asignatura }}</li>
                <li class="text-sobre-acento/70">{{ d.encabezado.universidad }} · {{ d.encabezado.profesora }}</li>
                <li class="font-mono text-etiqueta text-sobre-acento/70">{{ d.encabezado.fecha }}</li>
              </ul>
            </div>
          </div>
        </section>

        <section class="stagger-children mt-6 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Cifras clave">
          <app-kpi etiqueta="Funciones cognitivas" [valor]="'' + claves.length" detalle="percepción, motora, memoria y emoción" icono="capas" />
          <app-kpi etiqueta="Objetos del modelo" [valor]="'' + (objetos() ?? '—')" detalle="persona, medicamento, toma…" icono="cubo" />
          <app-kpi etiqueta="Atajos" valor="2" detalle="reflejo y malestar intenso" icono="rayo" />
          <app-kpi etiqueta="Cumplimiento" [valor]="cumplimiento()" detalle="requisitos comprobados" icono="escudo" />
        </section>

        <h2 class="seccion mt-8">Cuatro funciones, cuatro modelos</h2>
        <section class="stagger-children grid gap-4 md:grid-cols-2" appRevelar>
          @for (k of claves; track k) {
            @let f = d.funciones[k];
            @let i = integrante(k);
            <a [routerLink]="['/funcion', k]" class="panel group flex flex-col gap-3 transition hover:-translate-y-0.5">
              <div class="flex items-start gap-3">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sobre-acento transition group-hover:scale-105" [class]="ui[k].solido"><app-icono [nombre]="ui[k].icono" clase="h-5 w-5" /></span>
                <div class="min-w-0">
                  <p class="font-mono text-micro uppercase tracking-wider" [class]="ui[k].texto">{{ f.nombre }}</p>
                  <h3 class="font-display text-lectura font-semibold leading-snug text-forest">{{ f.titulo }}</h3>
                </div>
              </div>
              <p class="text-sm text-tenue"><span class="font-medium text-evergreen">Modelo:</span> {{ i?.modelo }}</p>
              <p class="mt-auto flex items-center justify-between text-xs text-pine">
                <span>{{ i?.nombre }}{{ i?.titular ? ' · titular' : '' }}</span>
                <span class="inline-flex items-center gap-1 text-forest">Ver función <app-icono nombre="flecha" clase="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span></p>
            </a>
          }
        </section>

        <section class="panel mt-6 border-l-4 border-l-forest" appRevelar>
          <h2 class="seccion">Conclusión</h2>
          <p class="text-lectura leading-relaxed text-evergreen">{{ d.conclusion }}</p>
        </section>
      }
    </app-estado>
  `,
})
export class ResumenPagina {
  private readonly datos = inject(Datos);
  protected readonly c = this.datos.contenido;
  protected readonly claves = CLAVES_FUNCION;
  protected readonly ui = FUNCION_UI;
  protected readonly objetos = computed(() => this.datos.modelo.value()?.objetos.length);
  protected readonly cumplimiento = computed(() => {
    const r = this.datos.cumplimiento.value();
    return r ? `${r.filter((q) => q.cumplido).length}/${r.length}` : '—';
  });
  protected integrante(k: string) {
    return this.c.value()?.integrantes.find((i) => i.funcion === k);
  }
}
