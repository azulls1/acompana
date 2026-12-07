import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Encabezado } from '../componentes/encabezado';
import { EsquemaObjetos } from '../componentes/esquema-objetos';
import { Estado } from '../componentes/estado';
import { Icono } from '../componentes/icono';
import { Revelar } from '../componentes/revelar';
import { Datos } from '../core/datos';
import { dec, signo } from '../core/formato';
import { Accion, Polaridad, Resultado } from '../core/modelos';

const ACCIONES: Accion[] = ['insistir', 'esperar', 'avisar'];
const POLARIDADES: Polaridad[] = ['positiva', 'neutra', 'negativa'];
const RESULTADOS: Resultado[] = ['acepto', 'se_nego', 'se_altero'];
const NOMBRE_RESULTADO: Record<Resultado, string> = { acepto: 'La persona aceptó', se_nego: 'La persona se negó', se_altero: 'La persona se alteró' };

@Component({
  selector: 'app-modelo',
  imports: [Encabezado, EsquemaObjetos, Estado, Icono, Revelar, RouterLink],
  template: `
    <app-encabezado titulo="Modelo de alto nivel: objetos, variables y relaciones" icono="cubo" etiqueta="Suma puntos · modelo de objetos · parámetros: ampliación del portal">
      <span entrada>El documento esboza cinco objetos con sus atributos y relaciones; el portal los lleva al código. Las variables y los parámetros que se muestran aquí son los que el servidor usa de verdad: no hay nada oculto.</span>
    </app-encabezado>

    <app-estado [cargando]="m.isLoading()" [error]="m.error()" [vacio]="!m.hasValue()" (reintentar)="m.reload()">
      @if (m.value(); as d) {
        @if (doc.value(); as dc) {
          <h2 class="seccion">El esbozo del documento · sección 3</h2>
          <section class="panel max-w-4xl border-l-4 border-l-forest animate-fadeInUp">
            <p class="text-lectura leading-relaxed text-evergreen"><strong class="text-forest">Modelo de alto nivel.</strong> {{ dc.modelo_alto_nivel }}</p>
            <ul class="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Objetos y atributos del documento">
              @for (o of dc.modelo_objetos; track o.nombre) {
                <li class="rounded-lg bg-acento-suave/60 px-3 py-2 text-detalle"><strong class="text-forest">{{ o.nombre }}</strong>
                  <span class="text-tenue"> · {{ o.atributos.join(', ') }}</span></li>
              }
            </ul>
          </section>
        }

        <h2 class="seccion mt-8">Los cinco objetos en el portal</h2>
        <section class="stagger-children grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          @for (o of d.objetos; track o.nombre; let i = $index) {
            <article class="panel flex flex-col gap-2">
              <div class="flex items-center gap-2">
                <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-forest font-display text-xs font-semibold text-sobre-acento">{{ i + 1 }}</span>
                <h3 class="font-display text-base font-semibold text-forest">{{ o.nombre }}</h3>
              </div>
              <p class="text-sm text-evergreen">{{ o.descripcion }}</p>
              @if (atributos(o.nombre); as at) { <p class="text-detalle text-pine"><span class="font-medium">Atributos del documento:</span> {{ at.join(', ') }}</p> }
              <ul class="mt-1 grid gap-1 text-detalle text-tenue">
                @for (v of o.variables; track v) { <li class="flex gap-2"><span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-pine"></span><span>{{ v }}</span></li> }
              </ul>
            </article>
          }
        </section>

        <h2 class="seccion mt-8">Relaciones entre los objetos</h2>
        <section class="panel" appRevelar>
          <app-esquema-objetos [relaciones]="d.relaciones" />
          <ul class="mt-4 grid gap-1.5 md:grid-cols-2" aria-label="Lista de relaciones">
            @for (r of d.relaciones; track $index) {
              <li class="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg bg-acento-suave/60 px-3 py-2 text-detalle">
                <strong class="text-forest">{{ r.de }}</strong>
                <app-icono nombre="flecha" clase="h-3.5 w-3.5 text-pine" />
                <strong class="text-forest">{{ r.a }}</strong>
                <span class="text-tenue">{{ r.texto }}</span>
                <span class="ml-auto rounded bg-panel px-1.5 py-0.5 font-mono text-micro text-pine">{{ r.cardinalidad }}</span>
              </li>
            }
          </ul>
        </section>

        <h2 class="seccion mt-8">Parámetros del simulador</h2>
        <section class="grid gap-4 lg:grid-cols-2" appRevelar>
          <div class="panel overflow-x-auto lg:col-span-2">
            <table class="tabla">
              <caption class="sr-only">Parámetros escalares</caption>
              <thead><tr><th scope="col">Parámetro</th><th scope="col" class="!text-right">Valor</th><th scope="col">Qué controla</th></tr></thead>
              <tbody>
                <tr><th scope="row" class="text-left font-medium text-forest">α · <span class="font-mono text-xs">alfa</span></th><td class="text-right font-mono">{{ dec(d.parametros.alfa) }}</td><td class="text-tenue">Tasa de aprendizaje del refuerzo: cuánto se acerca el valor a la recompensa recibida.</td></tr>
                <tr><th scope="row" class="text-left font-medium text-forest">Umbral de malestar · <span class="font-mono text-xs">umbral_malestar</span></th><td class="text-right font-mono">{{ dec(d.parametros.umbral_malestar) }}</td><td class="text-tenue">Intensidad (con ánimo negativo) desde la que el malestar es intenso y salta la cola.</td></tr>
                <tr><th scope="row" class="text-left font-medium text-forest">Batería baja · <span class="font-mono text-xs">bateria_baja</span></th><td class="text-right font-mono">{{ d.parametros.bateria_baja }} %</td><td class="text-tenue">Nivel desde el que recargar se vuelve un motivo homeostático.</td></tr>
                <tr><th scope="row" class="text-left font-medium text-forest">Memoria de trabajo · <span class="font-mono text-xs">memoria_trabajo</span></th><td class="text-right font-mono">{{ d.parametros.memoria_trabajo }}</td><td class="text-tenue">Elementos que retiene la memoria de trabajo («unos siete», Miller, 1956, como se citó en UNIR, 2026).</td></tr>
              </tbody>
            </table>
          </div>

          <div class="panel overflow-x-auto">
            <h3 class="mb-2 text-sm font-medium text-forest">Recompensa por resultado (r)</h3>
            <table class="tabla"><caption class="sr-only">Recompensa por resultado</caption>
              <thead><tr><th scope="col">Resultado</th><th scope="col" class="!text-right">r</th></tr></thead>
              <tbody>@for (r of resultados; track r) { <tr><th scope="row" class="text-left font-normal text-evergreen">{{ nombreResultado[r] }}</th><td class="text-right font-mono">{{ signo(d.parametros.recompensa[r]) }}</td></tr> }</tbody>
            </table>
          </div>
          <div class="panel overflow-x-auto">
            <h3 class="mb-2 text-sm font-medium text-forest">Costo por acción</h3>
            <table class="tabla"><caption class="sr-only">Costo por acción</caption>
              <thead><tr><th scope="col">Acción</th><th scope="col" class="!text-right">Costo</th></tr></thead>
              <tbody>@for (a of acciones; track a) { <tr><th scope="row" class="text-left font-normal text-evergreen">{{ d.vocabulario.etiquetas[a] }}</th><td class="text-right font-mono">{{ dec(d.parametros.costo[a]) }}</td></tr> }</tbody>
            </table>
            <p class="mt-2 text-xs text-tenue">Costo de molestar, tardar o involucrar a la familia; se resta a la recompensa.</p>
          </div>
          <div class="panel overflow-x-auto">
            <h3 class="mb-2 text-sm font-medium text-forest">Valor inicial (sesgo innato) por polaridad</h3>
            <table class="tabla"><caption class="sr-only">Prior por polaridad</caption>
              <thead><tr><th scope="col">Polaridad</th>@for (a of acciones; track a) { <th scope="col" class="!text-right">{{ d.vocabulario.etiquetas[a].split(' ')[0] }}</th> }</tr></thead>
              <tbody>@for (p of polaridades; track p) { <tr><th scope="row" class="text-left font-normal capitalize text-evergreen">{{ p }}</th>@for (a of acciones; track a) { <td class="text-right font-mono">{{ signo(d.parametros.prior[p][a]) }}</td> }</tr> }</tbody>
            </table>
            <p class="mt-2 text-xs text-tenue">Lo que el marcador «sabe» antes de aprender nada.</p>
          </div>
          <div class="panel overflow-x-auto">
            <h3 class="mb-2 text-sm font-medium text-forest">Ajuste por intensidad (solo ánimo negativo)</h3>
            <table class="tabla"><caption class="sr-only">Ajuste por intensidad</caption>
              <thead><tr><th scope="col">Acción</th><th scope="col" class="!text-right">Por unidad de intensidad</th></tr></thead>
              <tbody>@for (a of acciones; track a) { <tr><th scope="row" class="text-left font-normal text-evergreen">{{ d.vocabulario.etiquetas[a] }}</th><td class="text-right font-mono">{{ signo(d.parametros.ajuste_negativa[a]) }}</td></tr> }</tbody>
            </table>
            <p class="mt-2 text-xs text-tenue">Se suma al valor inicial multiplicado por la intensidad: con malestar, insistir baja y avisar sube.</p>
          </div>
        </section>

        <section class="card-hero !p-6 !text-left sm:!p-8 mt-8" appRevelar>
          <div class="relative flex flex-wrap items-center justify-between gap-4">
            <p class="max-w-xl font-display text-lg font-semibold text-sobre-acento">Estos parámetros son los que mueven el simulador.</p>
            <a routerLink="/simulador" class="foco inline-flex items-center gap-2 rounded-lg bg-panel px-5 py-2.5 text-sm font-semibold text-forest shadow-lg transition hover:-translate-y-0.5">
              <app-icono nombre="simulacion" clase="h-4 w-4" /> Abrir el simulador</a>
          </div>
        </section>
      }
    </app-estado>
  `,
})
export class ModeloPagina {
  protected readonly m = inject(Datos).modelo;
  protected readonly doc = inject(Datos).contenido;
  protected readonly acciones = ACCIONES;
  protected readonly polaridades = POLARIDADES;
  protected readonly resultados = RESULTADOS;
  protected readonly nombreResultado = NOMBRE_RESULTADO;
  /** Atributos que el documento asigna a un objeto (de /api/contenido). */
  protected atributos(nombre: string): string[] | undefined {
    return this.doc.value()?.modelo_objetos.find((o) => o.nombre === nombre)?.atributos;
  }
  protected readonly dec = dec;
  protected readonly signo = signo;
}
