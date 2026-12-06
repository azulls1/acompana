import { Component, computed, inject, input, signal } from '@angular/core';
import { NOMBRE_RESULTADO, signo, situacionLegible } from '../core/formato';
import { MemoriaDelRobot } from '../core/memoria';
import { Accion } from '../core/modelos';
import { Icono } from './icono';

const ACCIONES: Accion[] = ['insistir', 'esperar', 'avisar'];
const ETIQUETA: Record<string, string> = { insistir: 'Insistir', esperar: 'Esperar', avisar: 'Avisar' };

/** Lo que el robot recuerda en este navegador: valores aprendidos por situación y los últimos sucesos. */
@Component({
  selector: 'app-memoria-robot',
  imports: [Icono],
  template: `
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <p class="max-w-2xl text-xs text-tenue">Esta memoria vive solo en tu navegador (no se guarda en el servidor) y se envía con cada cálculo.
        La memoria de trabajo muestra unos {{ ventana() }} sucesos; la bitácora episódica conserva hasta 50.</p>
      <button type="button" class="foco inline-flex items-center gap-1.5 rounded-lg border border-fog px-3 py-1.5 text-xs text-forest transition hover:border-mal hover:text-mal disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="vacia()" (click)="olvidar()">
        <app-icono nombre="reiniciar" clase="h-3.5 w-3.5" /> Olvidar lo aprendido</button>
    </div>
    <p class="sr-only" aria-live="polite">{{ aviso() }}</p>

    @if (vacia()) {
      <p class="rounded-xl border border-dashed border-fog p-6 text-center text-sm text-tenue">El robot todavía no ha aprendido nada. Registra cómo respondió la persona en el apartado de refuerzo y aquí aparecerán sus valores.</p>
    } @else {
      <div class="overflow-x-auto">
        <table class="tabla">
          <caption class="sr-only">Situaciones aprendidas</caption>
          <thead><tr><th scope="col">Situación</th>
            @for (a of acciones; track a) { <th scope="col" class="!text-right">{{ etiqueta(a) }}</th> }
            <th scope="col" class="!text-right">Veces</th></tr></thead>
          <tbody>
            @for (f of filas(); track f.clave) {
              <tr>
                <th scope="row" class="whitespace-nowrap text-left text-detalle font-medium text-forest">{{ f.legible }}</th>
                @for (a of acciones; track a) {
                  <td class="text-right font-mono text-xs tabular-nums" [class]="f.mejor === a ? 'font-semibold text-forest' : 'text-tenue'">{{ signo(f.valores[a]) }}{{ f.mejor === a ? ' ★' : '' }}</td>
                }
                <td class="text-right font-mono text-xs tabular-nums text-forest">{{ f.visitas }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="mt-1 text-etiqueta text-tenue">★ opción que hoy ordena primero el marcador en esa situación.</p>

      <h3 class="mb-2 mt-5 font-mono text-micro uppercase tracking-rotulo text-pine">Últimos sucesos</h3>
      <ol class="grid gap-1.5">
        @for (e of sucesos(); track e.n) {
          <li class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg bg-acento-suave/60 px-3 py-2 text-detalle animate-fadeIn">
            <span class="font-mono text-etiqueta text-pine">#{{ e.n }}</span>
            <span class="text-forest">{{ etiqueta(e.accion) }} · la persona {{ resultado(e.resultado) }}</span>
            <span class="text-xs text-tenue">{{ legible(e.situacion) }}</span>
            <span class="ml-auto font-mono text-etiqueta tabular-nums text-evergreen">r {{ signo(e.recompensa) }} · Q {{ signo(e.antes) }} → {{ signo(e.despues) }}</span>
          </li>
        }
      </ol>
    }
  `,
})
export class TablaMemoria {
  readonly ventana = input(7);
  private readonly almacen = inject(MemoriaDelRobot);
  protected readonly aviso = signal('');
  protected readonly acciones = ACCIONES;
  protected readonly signo = signo;
  private readonly m = this.almacen.memoria;
  protected readonly vacia = computed(() => Object.keys(this.m().valores).length === 0 && this.m().episodios.length === 0);
  protected readonly filas = computed(() =>
    Object.entries(this.m().valores)
      .map(([clave, valores]) => ({
        clave, legible: situacionLegible(clave), valores, visitas: this.m().visitas[clave] ?? 0,
        mejor: ACCIONES.reduce((a, b) => (valores[b] > valores[a] ? b : a), ACCIONES[0]),
      }))
      .sort((a, b) => b.visitas - a.visitas));
  protected readonly sucesos = computed(() => this.m().episodios.slice(-this.ventana()).reverse());

  protected etiqueta(a: string) {
    return ETIQUETA[a] ?? a;
  }
  protected resultado(r: string) {
    return NOMBRE_RESULTADO[r] ?? r;
  }
  protected legible(c: string) {
    return situacionLegible(c);
  }
  protected olvidar() {
    this.almacen.olvidar();
    this.aviso.set('El robot olvidó lo aprendido.');
  }
}
