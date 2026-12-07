import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Icono } from '../componentes/icono';
import { Kpi } from '../componentes/kpi';
import { Datos } from '../core/datos';

@Component({
  selector: 'app-cumplimiento',
  imports: [Encabezado, Estado, Icono, Kpi, RouterLink],
  template: `
    <app-encabezado titulo="Cumplimiento del enunciado" icono="escudo" etiqueta="Ampliación del portal · los 7 pasos · suma puntos · formato">
      <span entrada>Cada requisito del enunciado se comprueba en el servidor contra el contenido del portal y el documento entregado: nada se marca a mano.</span>
    </app-encabezado>

    <app-estado [cargando]="r.isLoading()" [error]="r.error()" [vacio]="!r.value()?.length" (reintentar)="r.reload()">
      @if (r.value(); as rs) {
        <section class="panel mb-6 flex flex-wrap items-center gap-6">
          <svg viewBox="0 0 120 120" class="h-28 w-28 -rotate-90" role="img" [attr.aria-label]="cumplidos() + ' de ' + rs.length + ' requisitos cumplen'">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-borde)" stroke-width="10" />
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-bien)" stroke-width="10" stroke-linecap="round" pathLength="100"
                    [attr.stroke-dasharray]="(cumplidos() / rs.length) * 100 + ' 100'" class="anillo-llena" />
          </svg>
          <div class="min-w-0 flex-1">
            <p class="font-display text-3xl font-semibold tabular-nums text-forest">{{ cumplidos() }} <span class="text-lg text-pine">de {{ rs.length }}</span></p>
            <p class="text-sm text-tenue">requisitos cumplidos{{ cumplidos() === rs.length ? ': nada bloquea la entrega' : ' · ' + (rs.length - cumplidos()) + ' pendientes' }}</p>
            <div class="mt-3 h-2 max-w-md overflow-hidden rounded-full bg-acento-suave" aria-hidden="true">
              <div class="barra-ancho h-full rounded-full bg-bien" [style.width.%]="(cumplidos() / rs.length) * 100"></div>
            </div>
          </div>
        </section>

        <section class="stagger-children grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Resumen por grupo">
          <app-kpi etiqueta="Requisitos" [valor]="'' + rs.length" detalle="comprobados automáticamente" icono="escudo" />
          <app-kpi etiqueta="Cumplen" [valor]="'' + cumplidos()" detalle="con evidencia" icono="checkCirculo" />
          <app-kpi etiqueta="Pendientes" [valor]="'' + (rs.length - cumplidos())" detalle="por resolver" icono="alerta" />
          <app-kpi etiqueta="Grupos" [valor]="'' + grupos().length" detalle="pasos, suma puntos y formato" icono="lista" />
        </section>

        @for (g of grupos(); track g.nombre) {
          <h2 class="seccion mt-8 flex items-center justify-between">{{ g.nombre }} <span class="font-mono normal-case tracking-normal text-pine">{{ g.cumplidos }}/{{ g.items.length }}</span></h2>
          <section class="panel !p-0 overflow-hidden">
            <ul class="divide-y divide-fog/60">
              @for (q of g.items; track q.id) {
                <li class="flex flex-wrap items-start gap-3 px-4 py-3">
                  <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full" [class]="q.aviso ? 'bg-aviso-suave text-aviso' : q.cumplido ? 'bg-bien-suave text-bien' : 'bg-mal-suave text-mal'">
                    <app-icono [nombre]="q.aviso ? 'alerta' : q.cumplido ? 'check' : 'x'" clase="h-4 w-4" [grosor]="2.25" /></span>
                  <span class="min-w-0 flex-1">
                    <span class="flex flex-wrap items-baseline gap-2">
                      <span class="font-mono text-etiqueta text-pine">{{ q.id }}</span>
                      <span class="font-medium text-forest">{{ q.texto }}</span>
                      <span class="text-xs font-medium" [class]="q.aviso ? 'text-aviso' : q.cumplido ? 'text-bien' : 'text-mal'">{{ q.aviso ? 'Aviso informativo' : q.cumplido ? 'Cumple' : 'No cumple' }}</span>
                    </span>
                    <span class="mt-0.5 block text-sm text-tenue">{{ q.evidencia }}</span>
                  </span>
                  @if (q.ruta) {
                    <a [routerLink]="q.ruta" class="foco inline-flex items-center gap-1 rounded-lg border border-fog px-3 py-1.5 text-xs text-forest transition hover:border-forest">
                      Ver evidencia <app-icono nombre="flecha" clase="h-3.5 w-3.5" /></a>
                  }
                </li>
              }
            </ul>
          </section>
        }
      }
    </app-estado>
  `,
})
export class CumplimientoPagina {
  protected readonly r = inject(Datos).cumplimiento;
  protected readonly cumplidos = computed(() => (this.r.value() ?? []).filter((q) => q.cumplido).length);
  protected readonly grupos = computed(() => {
    const rs = this.r.value() ?? [];
    return [...new Set(rs.map((q) => q.grupo))].map((nombre) => {
      const items = rs.filter((q) => q.grupo === nombre);
      return { nombre, items, cumplidos: items.filter((q) => q.cumplido).length };
    });
  });
}
