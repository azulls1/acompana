import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { limpiar } from '../core/formato';
import { Datos } from '../core/datos';
import { MemoriaDelRobot } from '../core/memoria';
import { Escenario, MemoriaRobot, PasoSimulador } from '../core/modelos';
import { Encabezado } from '../componentes/encabezado';
import { Entrenar } from '../componentes/entrenamiento';
import { Estado } from '../componentes/estado';
import { Etapas } from '../componentes/etapas';
import { Icono } from '../componentes/icono';
import { Marcador } from '../componentes/marcador';
import { TablaMemoria } from '../componentes/memoria-robot';
import { Metas } from '../componentes/metas';
import { ESCENARIO_INICIAL, PanelEscenario } from '../componentes/panel-escenario';
import { Pizarra } from '../componentes/pizarra';
import { Refuerzo } from '../componentes/refuerzo';
import { Revelar } from '../componentes/revelar';

// Espera tras el último cambio antes de pedir el paso: arrastrar un control no dispara una petición por cada valor
const ANTIRREBOTE_MS = 350;

/** La página central: el robot completo en vivo, con su canal cognitivo, el marcador somático y el aprendizaje. */
@Component({
  selector: 'app-simulador',
  imports: [Encabezado, Entrenar, Estado, Etapas, Icono, Marcador, Metas, PanelEscenario, Pizarra, Refuerzo, Revelar, TablaMemoria],
  template: `
    <app-encabezado titulo="Simulador del agente" icono="simulacion" etiqueta="Ampliación del portal · en vivo · el marcador somático decide">
      <span entrada>Cambia lo que el robot percibe y mira cómo atraviesa el canal cognitivo: percepción, pizarra de memoria de trabajo,
        emoción, selección de la acción y función motora. Cada cambio se calcula en el servidor, sin azar; lo que el robot aprende se
        queda en tu navegador.</span>
    </app-encabezado>
    <p class="sr-only" aria-live="polite">{{ resumenVoz() }}</p>

    <div class="lg:grid lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      <!-- 1. Escenario -->
      <aside class="panel mb-6 lg:sticky lg:top-4 lg:mb-0 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto" aria-labelledby="h-escenario">
        <h2 id="h-escenario" class="seccion flex items-center justify-between">Escenario
          @if (calculando()) { <span class="flex items-center gap-1.5 normal-case tracking-normal text-pine"><span class="h-3 w-3 animate-spin rounded-full border-2 border-fog border-t-forest"></span> calculando</span> }</h2>
        <app-panel-escenario [(escenario)]="escenario" [modelo]="datos.modelo.value() ?? null" />
        @if (actualizando()) { <p class="mt-3 text-xs text-tenue" role="status">Actualizando el resultado…</p> }
        @if (errorDeActualizacion()) {
          <!-- El error se ve junto a los controles (siempre a la vista) aunque ya haya un resultado en pantalla -->
          <div class="mt-3 rounded-lg border border-mal/40 bg-mal-suave p-3 text-sm text-mal" role="alert">
            <p>{{ error()!.message }}</p>
            <p class="mt-1 text-xs">Lo que se ve abajo es el resultado anterior; el refuerzo queda en pausa hasta recalcular.</p>
            <button type="button" class="boton mt-2" (click)="calcular()">Reintentar</button>
          </div>
        }
        @if (datos.modelo.error()) { <p class="mt-3 text-xs text-aviso">No se cargaron los preajustes; los controles funcionan igual.</p> }
      </aside>

      <div class="min-w-0">
        <!-- Carga inicial y error inicial: solo mientras NO hay un resultado. Después, cada recálculo es una «actualización»
             (indicador junto a los controles) y su error se ve junto al último resultado, sin taparlo. -->
        <app-estado [cargando]="cargaInicial()" [error]="errorInicial()" [vacio]="false" (reintentar)="calcular()">
          @if (paso(); as p) {
            @if (errorDeActualizacion()) { <p class="panel mb-4 border-mal/40 bg-mal-suave text-sm text-mal" role="alert">{{ error()!.message }} Se muestra el último resultado, que ya no corresponde al escenario actual.</p> }

            <!-- 2. Canal cognitivo -->
            <section class="panel" aria-labelledby="h-canal">
              <h2 id="h-canal" class="seccion">Canal cognitivo</h2>
              <app-etapas [paso]="p" />
            </section>

            <!-- 4. Marcador somático (la parte central) -->
            <section class="mt-6 overflow-hidden rounded-xl border-2 border-emo bg-panel shadow-marcador" appRevelar aria-labelledby="h-marcador">
              <div class="flex flex-wrap items-center gap-3 bg-emo px-5 py-3 text-sobre-acento">
                <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-sobre-acento/15"><app-icono nombre="corazon" clase="h-4.5 w-4.5" /></span>
                <div class="min-w-0 flex-1">
                  <h2 id="h-marcador" class="font-display text-base font-semibold leading-tight">Marcador somático</h2>
                  <p class="text-xs text-sobre-acento/80">Damasio (1994): la emoción sesga las opciones antes de razonar</p>
                </div>
              </div>
              <div class="p-5"><app-marcador [paso]="p" /></div>
            </section>

            <!-- 3. Pizarra común -->
            <section class="panel mt-6" appRevelar aria-labelledby="h-pizarra">
              <h2 id="h-pizarra" class="seccion">Pizarra común · memoria de trabajo</h2>
              <app-pizarra [campos]="p.pizarra" />
            </section>

            <!-- 5. Metas y batería -->
            <section class="panel mt-6" appRevelar aria-labelledby="h-metas">
              <h2 id="h-metas" class="seccion">Metas y batería</h2>
              <app-metas [paso]="p" [bateria]="escenario().bateria" [umbral]="datos.modelo.value()?.parametros?.bateria_baja ?? 20" />
            </section>

            <!-- 6. Acción elegida -->
            <section class="card-hero !p-6 !text-left sm:!p-8 mt-6" appRevelar aria-labelledby="h-accion">
              <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div class="orbe absolute -right-20 -top-20 h-64 w-64 rounded-full bg-pine/25 blur-3xl"></div>
              </div>
              <div class="relative grid gap-5 md:grid-cols-[1fr_1fr]">
                <div>
                  <h2 id="h-accion" class="font-mono text-etiqueta uppercase tracking-rotulo text-sobre-acento/70">Acción elegida</h2>
                  <p class="mt-2 font-display text-3xl font-semibold leading-tight text-sobre-acento sm:text-4xl">{{ p.accion.etiqueta }}</p>
                  <p class="mt-3 inline-flex items-center gap-2 rounded-full border border-sobre-acento/20 bg-sobre-acento/10 px-3 py-1 text-xs text-sobre-acento">
                    <span class="h-2 w-2 rounded-full" [class]="p.accion.via === 'planificada' ? 'bg-bien-claro' : p.accion.via === 'reflejo' ? 'bg-aviso-claro' : 'bg-emo-claro'"></span>
                    Vía: {{ via(p.accion.via) }}</p>
                  @if (p.meta) { <p class="mt-3 text-sm text-sobre-acento/70">Meta activa: {{ metaEtiqueta(p) }}</p> }
                </div>
                <div class="rounded-xl border border-sobre-acento/10 bg-sobre-acento/5 p-4">
                  <p class="mb-2 font-mono text-micro uppercase tracking-rotulo text-sobre-acento/70">Pasos de la función motora</p>
                  <ol class="grid gap-1.5 text-detalle text-sobre-acento/90">
                    @for (d of pasosMotores(p); track $index) {
                      <li class="flex gap-2"><span class="font-mono text-etiqueta text-sobre-acento/70">{{ $index + 1 }}.</span><span>{{ limpiar(d) }}</span></li>
                    }
                  </ol>
                </div>
              </div>
            </section>

            <!-- 7. Refuerzo -->
            <section class="panel mt-6" appRevelar aria-labelledby="h-refuerzo">
              <h2 id="h-refuerzo" class="seccion">Refuerzo · el resultado vuelve al marcador</h2>
              <app-refuerzo [paso]="p" [escenario]="escenarioDelPaso() ?? escenario()" [bloqueado]="desactualizado()" />
            </section>
          }
        </app-estado>

        <!-- 8. Memoria del robot -->
        <section class="panel mt-6" appRevelar aria-labelledby="h-memoria">
          <h2 id="h-memoria" class="seccion">Memoria del robot</h2>
          <app-memoria-robot [ventana]="datos.modelo.value()?.parametros?.memoria_trabajo ?? 7" />
        </section>
      </div>
    </div>

    <!-- 9. Entrenamiento -->
    <section class="panel mt-6" appRevelar aria-labelledby="h-entrenar">
      <h2 id="h-entrenar" class="seccion">Entrenar con una persona simulada</h2>
      <p class="mb-4 max-w-3xl text-sm text-tenue">En lugar de registrar cada toma a mano, una persona simulada responde cientos de veces y el robot ajusta su marcador con la misma
        regla de refuerzo. El trabajo corre en un worker de Celery y aquí se dibuja su curva.</p>
      <app-entrenamiento [modelo]="datos.modelo.value() ?? null" />
    </section>
  `,
})
export class SimuladorPagina {
  protected readonly datos = inject(Datos);
  private readonly http = inject(HttpClient);
  private readonly almacen = inject(MemoriaDelRobot);
  private temporizador: ReturnType<typeof setTimeout> | undefined;
  private sub?: Subscription;

  protected readonly limpiar = limpiar;
  protected readonly escenario = signal<Escenario>({ ...ESCENARIO_INICIAL });
  protected readonly paso = signal<PasoSimulador | null>(null);
  /** El escenario con el que el servidor calculó el paso que se muestra: el refuerzo se liga a ese, no al que se está editando. */
  protected readonly escenarioDelPaso = signal<Escenario | null>(null);
  /** El paso en pantalla ya no corresponde al escenario o a la memoria actuales (hay cambios por calcular): el refuerzo espera. */
  protected readonly desactualizado = signal(false);
  protected readonly calculando = signal(false);
  protected readonly error = signal<{ message: string } | null>(null);
  /** Aún no hay ningún resultado y se está pidiendo el primero (esqueleto de carga a pantalla completa). */
  protected readonly cargaInicial = computed(() => !this.paso() && !this.error());
  /** Falló el primer cálculo: no hay resultado que mostrar, así que el error ocupa el lugar del contenido. */
  protected readonly errorInicial = computed(() => (this.paso() ? null : this.error()));
  /** Ya hay un resultado en pantalla y se está recalculando: se avisa junto a los controles, sin quitarlo. */
  protected readonly actualizando = computed(() => this.calculando() && !!this.paso());
  /** Falló un recálculo: se muestra junto al último resultado, que sigue visible aunque ya no corresponda al escenario. */
  protected readonly errorDeActualizacion = computed(() => (this.paso() ? this.error() : null));

  constructor() {
    // Cada cambio de escenario o de memoria recalcula, con un pequeño antirrebote
    effect(() => {
      const e = this.escenario();
      const m = this.almacen.memoria();
      clearTimeout(this.temporizador);
      untracked(() => this.desactualizado.set(true));
      this.temporizador = setTimeout(() => untracked(() => this.pedir(e, m)), ANTIRREBOTE_MS);
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.temporizador);
      this.sub?.unsubscribe();
    });
  }

  protected calcular() {
    this.pedir(this.escenario(), this.almacen.memoria());
  }

  private pedir(escenario: Escenario, memoria: MemoriaRobot) {
    this.sub?.unsubscribe();
    this.calculando.set(true);
    this.sub = this.http.post<PasoSimulador>('/api/simulador/paso', { escenario, memoria }).subscribe({
      next: (p) => {
        this.paso.set(p);
        this.escenarioDelPaso.set(escenario);
        // Si mientras tanto cambió algo, esta respuesta ya es vieja: el refuerzo sigue en pausa hasta la siguiente
        this.desactualizado.set(escenario !== this.escenario() || memoria !== this.almacen.memoria());
        this.error.set(null);
        this.calculando.set(false);
      },
      error: (e) => {
        this.calculando.set(false);
        this.error.set({ message: e?.status === 429 ? 'Demasiados cálculos seguidos: espera un momento.'
          : e?.status === 413 ? 'La memoria del robot ya es demasiado grande para enviarla: usa «Olvidar lo aprendido».'
          : e?.status === 0 ? 'El servidor no responde. Revisa tu conexión.' : (e?.error?.detail && typeof e.error.detail === 'string' ? e.error.detail : 'No se pudo calcular el escenario.') });
      },
    });
  }

  protected via(v: string) {
    return v === 'planificada' ? 'planificada (la elige el planificador con la meta del momento)' : v === 'reflejo' ? 'reflejo de paro (sensor → motor)' : 'atajo de malestar (emoción → aviso)';
  }
  protected metaEtiqueta(p: PasoSimulador) {
    return p.metas.find((m) => m.meta === p.meta)?.etiqueta ?? p.meta;
  }
  protected pasosMotores(p: PasoSimulador) {
    return p.pasos.find((x) => x.etapa === 'motora')?.detalle ?? [];
  }
  protected resumenVoz() {
    const p = this.paso();
    return p ? `Acción elegida: ${p.accion.etiqueta}. Vía ${p.accion.via.replace('_', ' ')}.` : '';
  }
}
