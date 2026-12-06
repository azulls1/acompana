import { Component, computed, input } from '@angular/core';
import { Relacion } from '../core/modelos';

interface Pos { x: number; y: number }
const T = 0.4; // posición del rótulo sobre las curvas
const W = 150;
const H = 50;
const POS: Record<string, Pos> = {
  Persona: { x: 110, y: 60 },
  'Medicamento': { x: 110, y: 280 },
  Toma: { x: 440, y: 170 },
  'Situación': { x: 790, y: 60 },
  'Acción': { x: 790, y: 280 },
};

/** Punto donde la recta desde el centro del nodo hacia (hx, hy) cruza el borde del rectángulo. */
function borde(c: Pos, hx: number, hy: number): Pos {
  const dx = hx - c.x;
  const dy = hy - c.y;
  const t = Math.min(dx ? (W / 2 + 3) / Math.abs(dx) : Infinity, dy ? (H / 2 + 3) / Math.abs(dy) : Infinity);
  return { x: c.x + dx * t, y: c.y + dy * t };
}

/** Esquema SVG de los cinco objetos y sus relaciones (las curvas separan las relaciones entre un mismo par). */
@Component({
  selector: 'app-esquema-objetos',
  template: `
    <div class="overflow-x-auto rounded-xl border border-fog bg-panel">
      <svg viewBox="0 0 900 340" class="mx-auto block min-w-[760px] w-full" role="img" aria-labelledby="t-obj d-obj">
        <title id="t-obj">Esquema de los cinco objetos del modelo</title>
        <desc id="d-obj">{{ descripcion() }}</desc>
        <defs>
          <marker id="o-flecha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--color-tenue)" /></marker>
        </defs>
        @for (a of aristas(); track a.clave) {
          <path [attr.d]="a.d" fill="none" stroke="var(--color-tenue)" stroke-width="1.6" marker-end="url(#o-flecha)" />
          <rect [attr.x]="a.lx - a.ancho / 2" [attr.y]="a.ly - 10" [attr.width]="a.ancho" height="20" rx="10" fill="var(--color-panel)" stroke="var(--color-borde)" />
          <text [attr.x]="a.lx" [attr.y]="a.ly + 4" text-anchor="middle" font-size="10.5" fill="var(--color-evergreen)">{{ a.texto }}</text>
        }
        @for (n of nodos; track n.nombre) {
          <g>
            <rect [attr.x]="n.x - 75" [attr.y]="n.y - 25" width="150" height="50" rx="12" [attr.fill]="n.nombre === 'Situación' ? 'var(--color-emo-suave)' : 'var(--color-acento-suave)'" [attr.stroke]="n.nombre === 'Situación' ? 'var(--color-emo)' : 'var(--color-texto)'" stroke-width="2" />
            <text [attr.x]="n.x" [attr.y]="n.y + 5" text-anchor="middle" font-size="14" font-weight="700" font-family="Sora, sans-serif" fill="var(--color-texto)">{{ n.nombre }}</text>
          </g>
        }
      </svg>
    </div>
  `,
})
export class EsquemaObjetos {
  readonly relaciones = input.required<Relacion[]>();
  protected readonly nodos = Object.entries(POS).map(([nombre, p]) => ({ nombre, ...p }));

  protected readonly descripcion = computed(() =>
    'Relaciones: ' + this.relaciones().map((r) => `${r.de} ${r.texto} ${r.a} (${r.cardinalidad})`).join('; ') + '.');

  protected readonly aristas = computed(() => {
    const rels = this.relaciones().filter((r) => POS[r.de] && POS[r.a]);
    const total = new Map<string, number>();
    const vistas = new Map<string, number>();
    const par = (r: Relacion) => [r.de, r.a].sort().join('|');
    rels.forEach((r) => total.set(par(r), (total.get(par(r)) ?? 0) + 1));
    return rels.map((r, i) => {
      const k = par(r);
      const n = total.get(k)!;
      const idx = vistas.get(k) ?? 0;
      vistas.set(k, idx + 1);
      const a = POS[r.de];
      const b = POS[r.a];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      // Desplazamiento perpendicular: nulo con una sola relación; opuesto si hay varias entre el mismo par
      const desp = n === 1 ? 0 : (idx - (n - 1) / 2) * 76 * (r.de < r.a ? 1 : -1);
      const px = (-dy / len) * desp;
      const py = (dx / len) * desp;
      const cx = mx + 2 * px;
      const cy = my + 2 * py;
      const ini = borde(a, desp ? cx : b.x, desp ? cy : b.y);
      const fin = borde(b, desp ? cx : a.x, desp ? cy : a.y);
      const q = (p0: number, c: number, p1: number) => (1 - T) ** 2 * p0 + 2 * (1 - T) * T * c + T * T * p1;
      const texto = `${r.texto} (${r.cardinalidad})`;
      return {
        clave: `${r.de}-${r.a}-${i}`, texto, ancho: texto.length * 5.3 + 18,
        d: desp ? `M${ini.x.toFixed(1)} ${ini.y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${fin.x.toFixed(1)} ${fin.y.toFixed(1)}` : `M${ini.x.toFixed(1)} ${ini.y.toFixed(1)}L${fin.x.toFixed(1)} ${fin.y.toFixed(1)}`,
        // Las curvas llevan su rótulo hacia el origen para que los rótulos largos no choquen con el nodo de destino
        lx: desp ? q(ini.x, cx, fin.x) : mx, ly: desp ? q(ini.y, cy, fin.y) : my,
      };
    });
  });
}
