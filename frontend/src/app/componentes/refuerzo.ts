import { Component, computed, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NOMBRE_RESULTADO, dec, signo, situacionLegible } from '../core/formato';
import { DetalleRefuerzo, Escenario, OpcionMarcador, PasoSimulador, RespuestaRefuerzo, Resultado } from '../core/modelos';
import { MemoriaDelRobot } from '../core/memoria';
import { Icono } from './icono';

interface Registro {
  detalle: DetalleRefuerzo;
  antes: string[];
  despues: string[];
}

const orden = (ops: OpcionMarcador[]) => [...ops].filter((o) => !o.descartada).sort((a, b) => a.rango - b.rango).map((o) => o.etiqueta);

/** El resultado de la toma vuelve como refuerzo al marcador: Q ← Q + α·(r − Q). */
@Component({
  selector: 'app-refuerzo',
  imports: [Icono],
  template: `
    @if (paso().refuerzo_aplicable) {
      <p class="text-sm text-evergreen">¿Cómo respondió la persona a «<strong class="text-forest">{{ paso().accion.etiqueta }}</strong>»? El robot aprende de lo que pasó.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-3" role="group" aria-label="Resultado de la toma">
        @for (b of botones; track b.valor) {
          <button type="button" class="foco flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                  [class]="b.clase" [disabled]="enviando() || bloqueado()" (click)="reforzar(b.valor)">
            <app-icono [nombre]="b.icono" clase="h-4 w-4" /> {{ b.texto }}</button>
        }
      </div>
      @if (bloqueado()) {
        <p class="mt-2 text-xs text-tenue" aria-live="polite">El escenario cambió: el refuerzo se habilita cuando el robot termine de recalcular.</p>
      }
    } @else {
      <p class="flex items-start gap-2 rounded-lg bg-acento-suave p-3 text-sm text-evergreen">
        <app-icono nombre="escudo" clase="mt-0.5 h-4 w-4 shrink-0 text-pine" />
        <span>{{ paso().accion.via === 'reflejo'
          ? 'El paro por reflejo no es una opción del marcador somático: no hay un valor que reforzar.'
          : '«' + paso().accion.etiqueta + '» es una meta del robot, no una opción del marcador: solo se refuerzan insistir, esperar y avisar.' }}</span>
      </p>
    }

    <div aria-live="polite" class="mt-4">
      @if (error()) { <p class="rounded-lg bg-mal-suave p-3 text-sm text-mal" role="alert">{{ error() }}</p> }
      @if (ultimo(); as u) {
        <div class="rounded-xl border border-fog bg-panel p-4 animate-fadeInUp">
          <p class="font-mono text-micro uppercase tracking-rotulo text-pine">Último refuerzo · {{ situacion() }}</p>
          <p class="mt-2 font-display text-lg font-semibold text-forest">Q ← Q + α·(r − Q)</p>
          <p class="mt-1 break-words font-mono text-etiqueta leading-relaxed text-tenue">{{ formula(u.detalle.formula) }}</p>
          <div class="mt-3 grid gap-3 sm:grid-cols-3">
            <div class="rounded-lg bg-acento-suave p-3">
              <p class="text-etiqueta text-tenue">Valor de «{{ etiquetaAccion(u.detalle.accion) }}»</p>
              <p class="mt-0.5 flex items-center gap-2 font-mono text-base tabular-nums text-forest">{{ signo(u.detalle.antes) }}
                <app-icono nombre="flecha" clase="h-4 w-4 text-pine" /> <strong>{{ signo(u.detalle.despues) }}</strong></p>
              <p class="text-etiqueta" [class]="u.detalle.delta >= 0 ? 'text-bien' : 'text-mal'">{{ u.detalle.delta >= 0 ? 'sube ' : 'baja ' }}{{ dec(abs(u.detalle.delta), 3) }}</p>
            </div>
            <div class="rounded-lg bg-acento-suave p-3">
              <p class="text-etiqueta text-tenue">Recompensa (r)</p>
              <p class="mt-0.5 font-mono text-base tabular-nums" [class]="u.detalle.recompensa >= 0 ? 'text-bien' : 'text-mal'">{{ signo(u.detalle.recompensa) }}</p>
              <p class="text-etiqueta text-tenue">La persona {{ nombreResultado(u.detalle.resultado) }}</p>
            </div>
            <div class="rounded-lg bg-acento-suave p-3">
              <p class="text-etiqueta text-tenue">Veces vivida</p>
              <p class="mt-0.5 font-mono text-base tabular-nums text-forest">{{ u.detalle.visitas }}</p>
              <p class="text-etiqueta text-tenue">esta situación</p>
            </div>
          </div>
          <p class="mt-3 text-detalle text-evergreen"><span class="text-tenue">Orden antes:</span> {{ u.antes.join(' › ') }}<br />
            <span class="text-tenue">Orden ahora:</span>&ngsp;<strong>{{ u.despues.join(' › ') }}</strong>
            @if (cambioOrden()) { <span class="ml-1 rounded bg-aviso-suave px-1.5 py-0.5 text-etiqueta font-medium text-aviso">el orden cambió</span> }
            @else { <span class="ml-1 text-etiqueta text-tenue">(el orden se mantiene)</span> }</p>
        </div>
      }
    </div>
  `,
})
export class Refuerzo {
  readonly paso = input.required<PasoSimulador>();
  /** El escenario con el que se calculó `paso` (no el que se esté editando ahora). */
  readonly escenario = input.required<Escenario>();
  /** Hay cambios sin recalcular: `paso` no corresponde a lo que ve la persona, así que no se puede reforzar. */
  readonly bloqueado = input(false);
  private readonly http = inject(HttpClient);
  private readonly almacen = inject(MemoriaDelRobot);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly ultimo = signal<Registro | null>(null);
  protected readonly dec = dec;
  protected readonly signo = signo;
  protected readonly abs = Math.abs;
  protected readonly situacion = computed(() => situacionLegible(this.ultimo()?.detalle.situacion ?? ''));
  protected readonly cambioOrden = computed(() => {
    const u = this.ultimo();
    return !!u && u.antes.join() !== u.despues.join();
  });
  protected readonly botones: { valor: Resultado; texto: string; icono: 'check' | 'alerta' | 'x'; clase: string }[] = [
    { valor: 'acepto', texto: 'La persona aceptó', icono: 'check', clase: 'border-bien/40 bg-bien-suave text-bien hover:border-bien' },
    { valor: 'se_nego', texto: 'La persona se negó', icono: 'x', clase: 'border-aviso/40 bg-aviso-suave text-aviso hover:border-aviso' },
    { valor: 'se_altero', texto: 'La persona se alteró', icono: 'alerta', clase: 'border-mal/40 bg-mal-suave text-mal hover:border-mal' },
  ];

  protected formula(f: string) {
    return f.replaceAll('.', ',').replace(/-(?=\d)/g, '−');
  }
  protected nombreResultado(r: string) {
    return NOMBRE_RESULTADO[r] ?? r;
  }
  protected etiquetaAccion(a: string) {
    return this.paso().opciones.find((o) => o.accion === a)?.etiqueta.toLowerCase() ?? a;
  }

  protected reforzar(resultado: Resultado) {
    if (this.bloqueado() || this.enviando()) return;
    const p = this.paso();
    const antes = orden(p.opciones);
    this.enviando.set(true);
    this.error.set('');
    this.http.post<RespuestaRefuerzo>('/api/simulador/refuerzo', {
      escenario: this.escenario(), memoria: this.almacen.memoria(), accion: p.accion.clave, resultado,
    }).subscribe({
      next: (r) => {
        this.almacen.actualizar(r.memoria);
        this.ultimo.set({ detalle: r.refuerzo, antes, despues: orden(r.opciones) });
        this.enviando.set(false);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(e?.status === 429 ? 'Demasiadas solicitudes seguidas: espera un momento.' : 'No se pudo aplicar el refuerzo. Inténtalo de nuevo.');
      },
    });
  }
}
