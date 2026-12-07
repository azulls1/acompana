import { Component, computed, input, signal } from '@angular/core';
import { COLOR_ACCION, FONDO_ACCION } from '../core/etapas';
import { dec, pct, signo } from '../core/formato';
import { Accion, ResultadoEntrenamiento } from '../core/modelos';

const ACCIONES: Accion[] = ['insistir', 'esperar', 'avisar'];
const NOMBRE: Record<Accion, string> = { insistir: 'Insistir con calma', esperar: 'Esperar diez minutos', avisar: 'Avisar a la familia' };
const W = 640;
/** Alto de la gráfica de valores; el pie (marcas y rótulo «episodios») suma `PIE` para que no se rocen. */
const PIE = 14;
const H = 270 + PIE;
const M = { l: 46, r: 16, t: 14, b: 34 };

/** Curvas del entrenamiento dibujadas con SVG propio: valor de cada opción por episodio y tasa de aceptación. */
@Component({
  selector: 'app-grafica-entrenamiento',
  template: `
    <div class="min-h-[2.75rem] rounded-lg bg-acento-suave px-3 py-2 text-xs text-evergreen" aria-live="off">
      @if (punto(); as p) {
        <span class="font-mono text-forest">Episodio {{ p.episodio }}</span>
        @for (a of acciones; track a) { <span class="ml-3"><span class="inline-block h-2 w-2 rounded-full" [class]="fondo(a)"></span> {{ corto(a) }} <strong class="font-mono">{{ signo(p.valores[a]) }}</strong></span> }
        <span class="ml-3">Aceptación <strong class="font-mono">{{ pct(p.tasa_aceptacion) }}</strong></span>
      } @else {
        Pasa el puntero (o toca) sobre las gráficas para leer cada punto. Cada punto resume un bloque de 10 episodios.
      }
    </div>

    <figure class="mt-4">
      <figcaption class="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-tenue">
        <span class="font-medium text-forest">Valor aprendido de cada opción (Q)</span>
        @for (a of acciones; track a) { <span class="flex items-center gap-1.5"><span class="h-0.5 w-5 rounded" [class]="fondo(a)"></span>{{ corto(a) }}</span> }
        <span class="flex items-center gap-1.5"><span class="w-5 border-t-2 border-dashed border-pine"></span>valor esperado de ese perfil</span>
      </figcaption>
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" class="w-full touch-pan-y select-none" role="img" [attr.aria-label]="descripcionValores()"
           (pointermove)="mover($event)" (pointerleave)="indice.set(null)">
        @for (t of ticksY; track t) {
          <line [attr.x1]="M.l" [attr.x2]="W - M.r" [attr.y1]="yv(t)" [attr.y2]="yv(t)" [attr.stroke]="t === 0 ? 'var(--color-texto)' : 'var(--color-borde)'" [attr.stroke-width]="t === 0 ? 1.2 : 1" />
          <text [attr.x]="M.l - 8" [attr.y]="yv(t) + 4" text-anchor="end" font-size="11" fill="var(--color-tenue)" class="font-mono">{{ signo(t, 1) }}</text>
        }
        @for (t of ticksX(); track t) {
          <text [attr.x]="x(t)" [attr.y]="H - PIE - 12" text-anchor="middle" font-size="11" fill="var(--color-tenue)" class="font-mono">{{ t }}</text>
        }
        <text [attr.x]="(M.l + W - M.r) / 2" [attr.y]="H - 3" text-anchor="middle" font-size="10" fill="var(--color-tenue)">episodios</text>
        @for (a of acciones; track a) {
          <line [attr.x1]="M.l" [attr.x2]="W - M.r" [attr.y1]="yv(r().esperado[a])" [attr.y2]="yv(r().esperado[a])" [attr.stroke]="color(a)" stroke-width="1.2" stroke-dasharray="5 4" opacity=".55" />
          <path [attr.d]="rutaValores(a)" fill="none" [attr.stroke]="color(a)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="trazo" />
        }
        @if (punto(); as p) {
          <line [attr.x1]="x(p.episodio)" [attr.x2]="x(p.episodio)" [attr.y1]="M.t" [attr.y2]="H - PIE - M.b" stroke="var(--color-texto)" stroke-width="1" stroke-dasharray="2 3" />
          @for (a of acciones; track a) { <circle [attr.cx]="x(p.episodio)" [attr.cy]="yv(p.valores[a])" r="4" [attr.fill]="color(a)" stroke="var(--color-panel)" stroke-width="1.5" /> }
        }
      </svg>
    </figure>

    <figure class="mt-4">
      <figcaption class="mb-1 text-xs"><span class="font-medium text-forest">Tasa de aceptación por bloque de 10 episodios</span>
        <span class="text-tenue"> · la persona simulada acepta la dosis</span></figcaption>
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H2" class="w-full touch-pan-y select-none" role="img" [attr.aria-label]="descripcionTasa()"
           (pointermove)="mover($event)" (pointerleave)="indice.set(null)">
        @for (t of ticksTasa; track t) {
          <line [attr.x1]="M.l" [attr.x2]="W - M.r" [attr.y1]="yt(t)" [attr.y2]="yt(t)" stroke="var(--color-borde)" />
          <text [attr.x]="M.l - 8" [attr.y]="yt(t) + 4" text-anchor="end" font-size="11" fill="var(--color-tenue)" class="font-mono">{{ pct(t) }}</text>
        }
        @for (t of ticksX(); track t) {
          <text [attr.x]="x(t)" [attr.y]="H2 - 8" text-anchor="middle" font-size="11" fill="var(--color-tenue)" class="font-mono">{{ t }}</text>
        }
        <path [attr.d]="areaTasa()" fill="var(--color-texto)" opacity=".07" />
        <path [attr.d]="rutaTasa()" fill="none" stroke="var(--color-texto)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="trazo" />
        @for (p of r().curva; track p.episodio) { <circle [attr.cx]="x(p.episodio)" [attr.cy]="yt(p.tasa_aceptacion)" r="2.5" fill="var(--color-texto)" /> }
        @if (punto(); as p) {
          <line [attr.x1]="x(p.episodio)" [attr.x2]="x(p.episodio)" [attr.y1]="M.t" [attr.y2]="H2 - M.b" stroke="var(--color-texto)" stroke-width="1" stroke-dasharray="2 3" />
          <circle [attr.cx]="x(p.episodio)" [attr.cy]="yt(p.tasa_aceptacion)" r="5" fill="var(--color-texto)" stroke="var(--color-panel)" stroke-width="1.5" />
        }
      </svg>
    </figure>

    <details class="mt-3 text-xs text-tenue">
      <summary class="foco cursor-pointer rounded text-forest">Ver los datos de la curva en una tabla</summary>
      <div class="mt-2 max-h-64 overflow-auto">
        <table class="tabla">
          <thead><tr><th scope="col">Episodio</th><th scope="col" class="!text-right">Insistir</th><th scope="col" class="!text-right">Esperar</th><th scope="col" class="!text-right">Avisar</th><th scope="col" class="!text-right">Aceptación</th><th scope="col" class="!text-right">Recompensa media</th></tr></thead>
          <tbody>
            @for (p of r().curva; track p.episodio) {
              <tr><td class="font-mono">{{ p.episodio }}</td>
                @for (a of acciones; track a) { <td class="text-right font-mono">{{ signo(p.valores[a]) }}</td> }
                <td class="text-right font-mono">{{ pct(p.tasa_aceptacion) }}</td><td class="text-right font-mono">{{ signo(p.recompensa_media) }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </details>
  `,
})
export class GraficaEntrenamiento {
  readonly resultado = input.required<ResultadoEntrenamiento>();
  protected readonly r = computed(() => this.resultado());
  protected readonly W = W;
  protected readonly H = H;
  protected readonly PIE = PIE;
  protected readonly H2 = 190;
  protected readonly M = M;
  protected readonly acciones = ACCIONES;
  protected readonly ticksY = [-1, -0.5, 0, 0.5, 1];
  protected readonly ticksTasa = [0, 0.25, 0.5, 0.75, 1];
  protected readonly signo = signo;
  protected readonly pct = pct;
  protected readonly dec = dec;
  protected readonly indice = signal<number | null>(null);
  protected readonly punto = computed(() => {
    const i = this.indice();
    return i == null ? null : (this.r().curva[i] ?? null);
  });

  private readonly maxEp = computed(() => Math.max(1, ...this.r().curva.map((p) => p.episodio)));
  protected readonly ticksX = computed(() => {
    const max = this.maxEp();
    const paso = max <= 60 ? 10 : max <= 150 ? 25 : max <= 300 ? 50 : 100;
    const t: number[] = [];
    for (let v = paso; v <= max; v += paso) t.push(v);
    return t;
  });

  protected color(a: string) {
    return COLOR_ACCION[a];
  }
  protected fondo(a: string) {
    return FONDO_ACCION[a];
  }
  protected corto(a: Accion) {
    return NOMBRE[a].split(' ')[0];
  }
  protected x(ep: number) {
    return M.l + (ep / this.maxEp()) * (W - M.l - M.r);
  }
  protected yv(v: number) {
    return M.t + ((1 - v) / 2) * (H - PIE - M.t - M.b);
  }
  protected yt(v: number) {
    return M.t + (1 - v) * (this.H2 - M.t - M.b);
  }
  protected rutaValores(a: Accion) {
    return this.r().curva.map((p, i) => `${i ? 'L' : 'M'}${this.x(p.episodio).toFixed(1)} ${this.yv(p.valores[a]).toFixed(1)}`).join('');
  }
  protected rutaTasa() {
    return this.r().curva.map((p, i) => `${i ? 'L' : 'M'}${this.x(p.episodio).toFixed(1)} ${this.yt(p.tasa_aceptacion).toFixed(1)}`).join('');
  }
  protected areaTasa() {
    const c = this.r().curva;
    if (!c.length) return '';
    return `${this.rutaTasa()}L${this.x(c[c.length - 1].episodio).toFixed(1)} ${this.yt(0)}L${this.x(c[0].episodio).toFixed(1)} ${this.yt(0)}Z`;
  }
  protected descripcionValores() {
    const r = this.r();
    return `Curvas del valor aprendido de insistir, esperar y avisar a lo largo de ${r.episodios} episodios. Valores finales: ` +
      ACCIONES.map((a) => `${NOMBRE[a]} ${signo(r.valores_finales[a])}`).join(', ') + '.';
  }
  protected descripcionTasa() {
    const c = this.r().curva;
    const u = c[c.length - 1];
    return `Tasa de aceptación por bloque de 10 episodios; en el último bloque fue de ${u ? pct(u.tasa_aceptacion) : 'no disponible'}.`;
  }

  protected mover(ev: PointerEvent) {
    const svg = ev.currentTarget as SVGSVGElement;
    const caja = svg.getBoundingClientRect();
    const px = ((ev.clientX - caja.left) / caja.width) * W;
    const c = this.r().curva;
    let mejor = 0;
    let dist = Infinity;
    c.forEach((p, i) => {
      const d = Math.abs(this.x(p.episodio) - px);
      if (d < dist) { dist = d; mejor = i; }
    });
    this.indice.set(c.length ? mejor : null);
  }
}
