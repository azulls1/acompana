import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Figura } from '../componentes/figura';
import { Flujo } from '../componentes/flujo';
import { Icono } from '../componentes/icono';
import { Revelar } from '../componentes/revelar';
import { CLAVES_FUNCION, Datos } from '../core/datos';
import { FUNCION_UI } from '../core/etapas';
import { ClaveFuncion } from '../core/modelos';

const quitarSaltos = (t: string) => t.replace(/\s*\n\s*/g, ' ');

/** Una de las cuatro funciones cognitivas: modelo natural, transferencia al algoritmo, diagrama y figura. */
@Component({
  selector: 'app-funcion',
  imports: [Encabezado, Estado, Figura, Flujo, Icono, Revelar, RouterLink],
  template: `
    <app-estado [cargando]="c.isLoading()" [error]="c.error()" [vacio]="!c.hasValue()" (reintentar)="c.reload()">
      @if (vista(); as v) {
        <app-encabezado [titulo]="v.f.titulo" [icono]="v.ui.icono" [etiqueta]="'Función ' + (v.n + 1) + ' de 4 · ' + v.f.nombre">
          <span entrada>{{ v.integrante?.modelo }}</span>
        </app-encabezado>

        <section class="panel mb-6 flex flex-wrap items-center gap-4 animate-fadeInUp">
          <span class="flex h-11 w-11 items-center justify-center rounded-xl text-sobre-acento" [class]="v.ui.solido"><app-icono nombre="persona" clase="h-5 w-5" /></span>
          <div class="min-w-0 flex-1">
            <p class="font-mono text-micro uppercase tracking-wider text-pine">Integrante responsable</p>
            <p class="font-display font-semibold text-forest">{{ v.integrante?.nombre }}
              @if (v.integrante?.titular) { <span class="ml-1 rounded-full bg-forest px-2 py-0.5 font-mono text-micro uppercase tracking-wider text-sobre-acento">titular</span> }</p>
          </div>
          <a routerLink="/equipo" class="foco text-xs text-pine underline-offset-2 hover:text-forest hover:underline">El reparto es una propuesta en revisión</a>
        </section>

        <div class="grid gap-4 lg:grid-cols-2">
          <section class="panel border-t-4" [class]="v.ui.arriba" appRevelar>
            <h2 class="seccion">Modelo natural</h2>
            <p class="text-lectura leading-relaxed text-evergreen">{{ v.f.modelo }}</p>
          </section>
          <section class="panel border-t-4 border-t-forest" appRevelar>
            <h2 class="seccion">Transferencia al algoritmo</h2>
            <p class="text-lectura leading-relaxed text-evergreen">{{ v.f.algoritmo }}</p>
          </section>
        </div>

        <section class="panel mt-4" appRevelar>
          <h2 class="seccion">Tecnologías de IA</h2>
          <p class="text-lectura leading-relaxed text-evergreen">{{ v.f.tecnologias }}</p>
        </section>

        <section class="panel mt-6" appRevelar aria-labelledby="h-flujo">
          <h2 id="h-flujo" class="seccion">Diagrama de flujo · del modelo natural al algoritmo</h2>
          <app-flujo [natural]="v.f.natural" [artificial]="v.f.artificial" [reflejo]="v.f.reflejo ?? ''"
                     [solido]="v.ui.solido" [texto]="v.ui.texto" [borde]="v.ui.borde" [tinta]="v.ui.tinta" />
        </section>

        <figure class="panel mt-6" appRevelar>
          <img [src]="v.f.figura" [alt]="v.alt" loading="lazy" class="mx-auto h-auto max-h-[44rem] w-full rounded-lg border border-fog/60 bg-panel object-contain" />
          <figcaption class="mt-3 text-center text-xs text-tenue"><span class="font-medium text-forest">Figura {{ v.f.pie.numero }}.</span> <em>{{ v.f.pie.titulo }}</em> {{ v.f.pie.nota }}</figcaption>
        </figure>

        @if (v.clave === 'emocion') {
          <section class="mt-6" appRevelar aria-labelledby="h-marcador">
            <h2 id="h-marcador" class="seccion">El marcador somático, pieza por pieza</h2>
            <p class="mb-3 max-w-3xl text-detalle leading-relaxed text-tenue">Cada opción tiene un valor aprendido por situación. Registra cómo respondió la persona (aceptó, se negó, se alteró) y mira cómo se mueve el carro con Q ← Q + α(r − Q).</p>
            <app-figura carpeta="anatomia-marcador" titulo="El marcador somático: valores aprendidos de insistir, esperar y avisar" alto="62rem" pie="Figura isométrica interactiva · El marcador somático" />
          </section>

          <section class="card-hero !p-6 !text-left sm:!p-8 mt-6" appRevelar>
            <div class="relative flex flex-wrap items-center justify-between gap-4">
              <div class="max-w-xl">
                <p class="font-display text-xl font-semibold text-sobre-acento">Mira el marcador somático en acción</p>
                <p class="mt-1 text-sm text-sobre-acento/70">Cambia el estado de ánimo, la hora o el envase y observa cómo se reordenan las opciones; registra cómo respondió la persona y el robot aprende.</p>
              </div>
              <a routerLink="/simulador" class="foco inline-flex items-center gap-2 rounded-lg bg-panel px-5 py-2.5 text-sm font-semibold text-forest shadow-lg transition hover:-translate-y-0.5">
                <app-icono nombre="simulacion" clase="h-4 w-4" /> Abrir el simulador</a>
            </div>
          </section>
        }

        <nav class="mt-8 flex flex-wrap justify-between gap-3" aria-label="Funciones">
          @if (v.anterior; as a) {
            <a [routerLink]="['/funcion', a]" class="foco inline-flex items-center gap-2 rounded-lg border border-fog px-4 py-2 text-sm text-forest hover:border-forest">← {{ nombre(a) }}</a>
          } @else {
            <a routerLink="/problema" class="foco inline-flex items-center gap-2 rounded-lg border border-fog px-4 py-2 text-sm text-forest hover:border-forest">← Problema</a>
          }
          @if (v.siguiente; as s) {
            <a [routerLink]="['/funcion', s]" class="boton foco">{{ nombre(s) }} →</a>
          } @else {
            <a routerLink="/unificado" class="boton foco">Diagrama unificado →</a>
          }
        </nav>
      }
    </app-estado>
  `,
})
export class FuncionPagina {
  /** Viene de la ruta (:clave) gracias a withComponentInputBinding. */
  readonly clave = input<string>();
  protected readonly c = inject(Datos).contenido;
  private readonly router = inject(Router);

  constructor() {
    // Una clave desconocida vuelve al resumen
    effect(() => {
      const k = this.clave();
      if (k !== undefined && !(CLAVES_FUNCION as readonly string[]).includes(k)) this.router.navigateByUrl('/resumen', { replaceUrl: true });
    });
  }

  protected readonly vista = computed(() => {
    const d = this.c.value();
    const k = this.clave() as ClaveFuncion | undefined;
    if (!d || !k || !(CLAVES_FUNCION as readonly string[]).includes(k)) return null;
    const n = CLAVES_FUNCION.indexOf(k);
    const f = d.funciones[k];
    const alt = `Diagrama de flujo de la función ${f.nombre.toLowerCase()}. Modelo natural: ${f.natural.map(quitarSaltos).join(', luego ')}. ` +
      `Algoritmo: ${f.artificial.map(quitarSaltos).join(', luego ')}.` + (f.reflejo ? ` ${f.reflejo}.` : '');
    return {
      clave: k, n, f, alt, ui: FUNCION_UI[k], integrante: d.integrantes.find((i) => i.funcion === k),
      anterior: CLAVES_FUNCION[n - 1] as ClaveFuncion | undefined, siguiente: CLAVES_FUNCION[n + 1] as ClaveFuncion | undefined,
    };
  });

  protected nombre(k: ClaveFuncion) {
    return this.c.value()?.funciones[k].nombre ?? k;
  }
}
