import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { dec, signo, situacionLegible } from '../core/formato';
import { Accion, Entrenamiento, Modelo, Perfil } from '../core/modelos';
import { GraficaEntrenamiento } from './grafica-entrenamiento';
import { Icono } from './icono';

const MAX_INTENTOS = 40;
const ESPERA_MS = 800;
const PERFILES: Perfil[] = ['receptiva', 'reacia', 'sensible'];
const ACCIONES: Accion[] = ['insistir', 'esperar', 'avisar'];

/** Entrenamiento del marcador somático con una persona simulada (tarea de Celery) y sus curvas. */
@Component({
  selector: 'app-entrenamiento',
  imports: [GraficaEntrenamiento, Icono],
  template: `
    <p class="mb-4 flex items-start gap-2 rounded-lg bg-aviso-suave p-3 text-detalle text-evergreen">
      <app-icono nombre="alerta" clase="mt-0.5 h-4 w-4 shrink-0 text-aviso" />
      <span>El perfil de la persona es un <strong>parámetro ilustrativo del simulador</strong>: no proviene de datos de personas reales. Sirve para ver cómo el robot descubre, por ensayo y error, qué trato funciona con cada perfil.</span>
    </p>

    <form class="grid gap-5 lg:grid-cols-[1fr_17rem]" (submit)="$event.preventDefault(); entrenar()">
      <fieldset class="min-w-0">
        <legend class="mb-2 font-mono text-micro uppercase tracking-rotulo text-pine">Perfil de la persona simulada</legend>
        <div class="grid gap-2 sm:grid-cols-3">
          @for (k of perfiles; track k) {
            @let p = modelo()?.perfiles?.[k];
            <label class="flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest"
                   [class]="perfil() === k ? 'border-forest bg-acento-suave' : 'border-fog bg-panel hover:border-forest'">
              <input type="radio" name="perfil" class="sr-only" [value]="k" [checked]="perfil() === k" (change)="perfil.set(k)" />
              <span class="font-display text-sm font-semibold text-forest">{{ p?.nombre ?? k }}</span>
              <span class="text-xs leading-snug text-tenue">{{ p?.descripcion }}</span>
              @if (p) { <span class="mt-1 text-etiqueta text-evergreen">Opción óptima: <strong>{{ etiqueta(p.accion_optima) }}</strong></span> }
            </label>
          }
        </div>
      </fieldset>

      <div class="grid content-start gap-4">
        <div>
          <label for="episodios" class="mb-1 flex items-baseline justify-between text-sm font-medium text-forest"><span>Episodios</span><span class="font-mono text-xs font-normal tabular-nums">{{ episodios() }}</span></label>
          <input id="episodios" type="range" class="deslizador" min="20" max="500" step="10" [value]="episodios()" (input)="episodios.set(+$any($event.target).value)" />
        </div>
        <div>
          <label for="epsilon" class="mb-1 flex items-baseline justify-between text-sm font-medium text-forest"><span>Exploración (ε)</span><span class="font-mono text-xs font-normal tabular-nums">{{ dec(epsilon()) }}</span></label>
          <input id="epsilon" type="range" class="deslizador" min="0" max="0.5" step="0.05" [value]="epsilon()" (input)="epsilon.set(+$any($event.target).value)" />
          <p class="text-etiqueta text-tenue">Fracción de veces que prueba una opción al azar.</p>
        </div>
        <div>
          <label for="semilla" class="mb-1 block text-sm font-medium text-forest">Semilla</label>
          <input id="semilla" type="number" class="campo" min="0" max="2147483647" step="1" [value]="semilla()" (change)="fijarSemilla($any($event.target).value)" />
          <p class="text-etiqueta text-tenue">La misma semilla da la misma curva.</p>
        </div>
        <button type="submit" class="boton" [disabled]="trabajando()">
          <app-icono nombre="simulacion" clase="h-4 w-4" /> {{ trabajando() ? 'Entrenando…' : 'Entrenar al robot' }}</button>
      </div>
    </form>

    <div aria-live="polite" class="mt-5">
      @if (trabajando()) {
        <p class="flex items-center gap-2 rounded-lg bg-acento-suave p-3 text-sm text-evergreen"><span class="h-4 w-4 animate-spin rounded-full border-2 border-fog border-t-forest"></span> Un worker de Celery está entrenando al robot…</p>
      }
      @if (error()) { <p class="rounded-lg bg-mal-suave p-3 text-sm text-mal" role="alert">{{ error() }}</p> }
      @if (resultado(); as r) {
        <div class="animate-fadeInUp">
          <div class="grid gap-3 md:grid-cols-4">
            <div class="rounded-xl border p-3" [class]="r.aprendio ? 'border-bien/40 bg-bien-suave' : 'border-aviso/40 bg-aviso-suave'">
              <p class="font-mono text-micro uppercase tracking-wider text-pine">¿Aprendió?</p>
              <p class="mt-1 font-display text-lg font-semibold" [class]="r.aprendio ? 'text-bien' : 'text-aviso'">{{ r.aprendio ? 'Sí, aprendió' : 'Todavía no' }}</p>
              <p class="text-etiqueta text-tenue">{{ r.aprendio ? 'Lo que más elige en el último tercio es la opción óptima.' : 'Al final prefiere «' + etiqueta(r.preferida) + '»; prueba con más episodios.' }}</p>
            </div>
            <div class="rounded-xl border border-fog p-3">
              <p class="font-mono text-micro uppercase tracking-wider text-pine">Opción óptima del perfil</p>
              <p class="mt-1 font-display text-lg font-semibold text-forest">{{ etiqueta(r.accion_optima) }}</p>
              <p class="text-etiqueta text-tenue">Recompensa esperada {{ signo(r.esperado[r.accion_optima]) }}</p>
            </div>
            <div class="rounded-xl border border-fog p-3 md:col-span-2">
              <p class="font-mono text-micro uppercase tracking-wider text-pine">Orden final del marcador</p>
              <ol class="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-forest">
                @for (a of r.orden_final; track a; let i = $index) {
                  <li class="flex items-center gap-1.5">
                    @if (i) { <app-icono nombre="flecha" clase="h-3.5 w-3.5 text-pine" /> }
                    <span class="rounded-md px-2 py-0.5" [class]="i === 0 ? 'bg-forest text-sobre-acento' : 'bg-acento-suave'">{{ etiqueta(a) }} <span class="font-mono text-etiqueta">{{ signo(r.valores_finales[a]) }}</span></span>
                  </li>
                }
              </ol>
              <p class="mt-1 text-etiqueta text-tenue">Elegidas: {{ elegidas() }}</p>
            </div>
          </div>
          <p class="mb-2 mt-4 font-mono text-micro text-pine">{{ situacion() }} · perfil {{ nombrePerfil(r.perfil) }} · {{ r.episodios }} episodios · ε {{ dec(r.epsilon) }} · semilla {{ r.semilla }}</p>
          <app-grafica-entrenamiento [resultado]="r" />
        </div>
      }
    </div>
  `,
})
export class Entrenar {
  readonly modelo = input<Modelo | null>(null);
  private readonly http = inject(HttpClient);
  private temporizador: ReturnType<typeof setTimeout> | undefined;
  protected readonly perfiles = PERFILES;
  protected readonly perfil = signal<Perfil>('reacia');
  protected readonly episodios = signal(200);
  protected readonly epsilon = signal(0.1);
  protected readonly semilla = signal(7);
  protected readonly trabajando = signal(false);
  protected readonly error = signal('');
  protected readonly datos = signal<Entrenamiento | null>(null);
  protected readonly resultado = computed(() => this.datos()?.resultado ?? null);
  protected readonly dec = dec;
  protected readonly signo = signo;
  protected readonly situacion = computed(() => situacionLegible(this.resultado()?.situacion.clave ?? ''));
  protected readonly elegidas = computed(() => {
    const e = this.resultado()?.elegidas;
    return e ? ACCIONES.map((a) => `${this.etiqueta(a)} ${e[a]}`).join(' · ') : '';
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizador));
  }

  protected etiqueta(a: string) {
    return this.modelo()?.vocabulario.etiquetas[a] ?? a;
  }
  protected nombrePerfil(p: string) {
    return this.modelo()?.perfiles[p as Perfil]?.nombre.toLowerCase() ?? p;
  }
  protected fijarSemilla(v: string) {
    const n = Math.round(Number(v));
    this.semilla.set(Number.isFinite(n) ? Math.min(2147483647, Math.max(0, n)) : 7);
  }

  protected entrenar() {
    if (this.trabajando()) return;
    this.trabajando.set(true);
    this.error.set('');
    this.datos.set(null);
    clearTimeout(this.temporizador);
    this.http.post<{ id: string; estado: string }>('/api/simulador/entrenamiento', {
      perfil: this.perfil(), episodios: this.episodios(), epsilon: Math.round(this.epsilon() * 100) / 100, semilla: this.semilla(),
    }).subscribe({
      next: ({ id }) => this.sondear(id, 1),
      error: (e) => this.fallar(e?.status === 429 ? 'Demasiadas solicitudes seguidas: espera un minuto e inténtalo de nuevo.'
        : e?.status === 503 ? 'La cola de trabajos no está disponible por ahora.' : 'No se pudo iniciar el entrenamiento.'),
    });
  }

  private sondear(id: string, intento: number) {
    this.http.get<Entrenamiento>(`/api/simulador/entrenamiento/${id}`).subscribe({
      next: (d) => {
        if (d.estado === 'completada' && d.resultado) {
          this.datos.set(d);
          this.trabajando.set(false);
        } else if (d.estado === 'error') {
          this.fallar(d.error || 'El entrenamiento terminó con error.');
        } else if (intento >= MAX_INTENTOS) {
          this.fallar('El entrenamiento tardó demasiado. Inténtalo de nuevo.');
        } else {
          this.temporizador = setTimeout(() => this.sondear(id, intento + 1), ESPERA_MS);
        }
      },
      error: () => this.fallar('No se pudo consultar el entrenamiento.'),
    });
  }

  private fallar(msg: string) {
    this.error.set(msg);
    this.trabajando.set(false);
  }
}
