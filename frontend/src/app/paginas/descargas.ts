import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { Encabezado } from '../componentes/encabezado';
import { Estado } from '../componentes/estado';
import { Icono, NombreIcono } from '../componentes/icono';
import { Kpi } from '../componentes/kpi';
import { sinLanzar } from '../core/datos';
import { kb } from '../core/formato';
import { ArchivoEntregable, Entregables, Paquete } from '../core/modelos';

const ICONO_TIPO: Record<string, NombreIcono> = { Documento: 'libro', PDF: 'archivo', Paquete: 'paquete', Figura: 'imagen' };

@Component({
  selector: 'app-descargas',
  imports: [Encabezado, Estado, Icono, Kpi],
  template: `
    <app-encabezado titulo="Descargas" icono="descarga" etiqueta="Entrega">
      <span entrada>La versión de entrega de la Actividad 2 grupal: el documento en Word y PDF, el paquete con su LEEME y las figuras. Cada archivo lleva su huella SHA-256 para comprobar que no cambió.</span>
    </app-encabezado>

    <app-estado [cargando]="r.isLoading()" [error]="r.error()" [vacio]="!r.value()?.archivos?.length" (reintentar)="r.reload()">
      @if (r.value(); as d) {
        <section class="stagger-children grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Resumen de descargas">
          <app-kpi etiqueta="Archivos" [valor]="'' + d.archivos.length" detalle="en el catálogo de entrega" icono="archivo" />
          <app-kpi etiqueta="Tamaño total" [valor]="mb(d.total_bytes)" detalle="sin comprimir" icono="datos" />
          <app-kpi etiqueta="Figuras" [valor]="'' + figuras().length" detalle="una por función y la unificada" icono="imagen" />
          <app-kpi etiqueta="Paquetes generados" [valor]="'' + d.recientes.length" detalle="últimos registrados" icono="paquete" />
        </section>

        @if (d.entrega; as z) {
          <h2 class="seccion mt-8">Paquete de entrega</h2>
          <section class="card-hero !p-6 !text-left sm:!p-8 animate-fadeInUp">
            <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <div class="orbe absolute -right-20 -top-20 h-64 w-64 rounded-full bg-pine/25 blur-3xl"></div>
              <div class="orbe orbe--lento absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-moss/15 blur-3xl"></div>
            </div>
            <div class="relative grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <div>
                <span class="inline-flex items-center gap-2 rounded-full border border-sobre-acento/10 bg-sobre-acento/10 px-3 py-1 text-etiqueta text-sobre-acento/85">
                  <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-bien-claro"></span> Listo para entregar</span>
                <p class="mt-4 break-words font-display text-xl font-semibold text-sobre-acento sm:text-2xl">{{ z.ruta }}</p>
                <p class="mt-2 max-w-xl text-sm text-sobre-acento/70">El documento en .docx y .pdf, con un LEEME que ubica cada paso del enunciado en el documento y en este portal.</p>
                <div class="mt-5 flex flex-wrap gap-3">
                  <a [href]="url(z)" download class="foco inline-flex items-center gap-2 rounded-lg bg-panel px-5 py-2.5 text-sm font-semibold text-forest shadow-lg transition hover:-translate-y-0.5">
                    <app-icono nombre="descarga" clase="h-4 w-4" [grosor]="2" /> Descargar paquete ({{ kb(z.bytes) }})</a>
                  @if (z.leeme) {
                    <button type="button" (click)="verLeeme.set(!verLeeme())" [attr.aria-expanded]="verLeeme()" aria-controls="leeme"
                            class="foco inline-flex items-center gap-2 rounded-lg border border-sobre-acento/25 px-4 py-2.5 text-sm text-sobre-acento transition hover:bg-sobre-acento/10">
                      <app-icono nombre="libro" clase="h-4 w-4" /> {{ verLeeme() ? 'Ocultar' : 'Ver' }} LEEME</button>
                  }
                </div>
                <p class="mt-4 break-all font-mono text-micro text-sobre-acento/70">SHA-256 {{ z.sha256 }}</p>
              </div>
              <div class="rounded-xl border border-sobre-acento/10 bg-sobre-acento/5 p-4">
                <p class="mb-2 font-mono text-micro uppercase tracking-rotulo text-sobre-acento/70">Contenido · {{ z.contenido.length }} archivos</p>
                <ul class="grid gap-1 font-mono text-etiqueta text-sobre-acento/85">
                  @for (a of z.contenido; track a.nombre; let k = $index) {
                    <li class="flex items-center justify-between gap-2 animate-fadeInUp" [style.animation-delay.ms]="200 + k * 90">
                      <span class="flex min-w-0 items-center gap-1.5"><app-icono nombre="archivo" clase="h-3.5 w-3.5 shrink-0 text-bien-texto-claro" /><span class="truncate">{{ a.nombre }}</span></span>
                      <span class="shrink-0 text-sobre-acento/70">{{ kb(a.bytes) }}</span>
                    </li>
                  }
                </ul>
              </div>
            </div>
            @if (verLeeme()) {
              <pre id="leeme" class="relative mt-6 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-sombra/25 p-4 font-mono text-etiqueta leading-relaxed text-sobre-acento/85 animate-fadeIn">{{ z.leeme }}</pre>
            }
          </section>
        }

        <h2 class="seccion mt-8">Documento por separado</h2>
        <section class="grid gap-4 md:grid-cols-2">
          @for (a of documentos(); track a.ruta) {
            <article class="panel flex items-center gap-4">
              <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-forest text-sobre-acento"><app-icono [nombre]="icono(a.tipo)" clase="h-7 w-7" /></span>
              <div class="min-w-0 flex-1">
                <h3 class="font-display font-semibold text-forest">{{ a.nombre }}</h3>
                <p class="truncate font-mono text-etiqueta text-pine">{{ a.ruta }} · {{ kb(a.bytes) }}</p>
                <p class="mt-1 text-xs text-tenue">{{ a.detalle }}</p>
                <div class="mt-3 flex flex-wrap gap-2">
                  <a [href]="url(a)" download class="foco inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-sobre-acento transition hover:-translate-y-px">
                    <app-icono nombre="descarga" clase="h-3.5 w-3.5" /> Descargar</a>
                  @if (a.tipo === 'PDF') {
                    <a [href]="url(a, true)" target="_blank" rel="noopener" class="foco inline-flex items-center gap-1 rounded-lg border border-fog px-3 py-1.5 text-xs text-forest transition hover:border-forest">
                      <app-icono nombre="ojo" clase="h-3.5 w-3.5" /> Ver en línea</a>
                  }
                </div>
              </div>
            </article>
          }
        </section>

        <h2 class="seccion mt-8">Paquete nuevo con todo el catálogo</h2>
        <section class="card-hero !p-6 !text-left sm:!p-8">
          <div class="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sobre-acento/5 blur-2xl orbe"></div>
          <div class="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p class="font-display text-xl font-semibold text-sobre-acento">Generar un ZIP con los {{ d.archivos.length }} archivos</p>
              <p class="mt-1 max-w-xl text-sm text-sobre-acento/70">Un worker de Celery empaqueta el catálogo de entrega más un manifiesto con el SHA-256 de cada archivo y calcula la huella del ZIP. Tarda unos segundos.</p>
              <div aria-live="polite">
                @if (paquete(); as p) {
                  <div class="mt-4 rounded-lg border border-sobre-acento/15 bg-sobre-acento/5 p-3 font-mono text-etiqueta text-sobre-acento/80">
                    @if (p.estado === 'completada') {
                      <p class="break-all text-bien-texto-claro">✓ {{ p.archivo }}</p>
                      @if (reutilizado()) { <p class="text-sobre-acento/70">Ya estaba generado con los archivos vigentes; se reutiliza en lugar de crear uno idéntico.</p> }
                      <p>{{ p.n_archivos }} archivos · {{ kb(p.bytes ?? 0) }} comprimido</p>
                      <p class="break-all">SHA-256 {{ p.sha256 }}</p>
                    } @else if (p.estado === 'error') {
                      <p class="text-mal-texto-claro">✗ {{ p.error }}</p>
                    } @else {
                      <p class="flex items-center gap-2"><span class="h-3 w-3 animate-spin rounded-full border-2 border-sobre-acento/30 border-t-sobre-acento"></span> Empaquetando…</p>
                    }
                  </div>
                }
              </div>
            </div>
            <div class="flex flex-col gap-2">
              <button type="button" (click)="generar()" [disabled]="generando()"
                      class="foco inline-flex items-center justify-center gap-2 rounded-lg bg-panel px-5 py-2.5 text-sm font-medium text-forest transition hover:-translate-y-px disabled:opacity-60">
                <app-icono nombre="paquete" clase="h-4 w-4" /> {{ generando() ? 'Generando…' : 'Generar paquete' }}</button>
              @if (paquete()?.estado === 'completada') {
                <a [href]="'/api/entregables/paquete/' + paquete()!.id + '/descargar'" download
                   class="foco inline-flex items-center justify-center gap-2 rounded-lg border border-sobre-acento/25 px-5 py-2.5 text-sm font-medium text-sobre-acento transition hover:bg-sobre-acento/10">
                  <app-icono nombre="descarga" clase="h-4 w-4" /> Descargar ZIP</a>
              }
            </div>
          </div>
        </section>

        <h2 class="seccion mt-8">Figuras</h2>
        <section class="stagger-children grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (f of figuras(); track f.ruta) {
            <a [href]="url(f, true)" target="_blank" rel="noopener" class="foco panel group !p-2 transition hover:-translate-y-0.5">
              <span class="block aspect-[4/3] overflow-hidden rounded-lg bg-acento-suave">
                <img [src]="url(f, true)" [alt]="'Miniatura: ' + f.nombre" loading="lazy" class="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" />
              </span>
              <span class="mt-2 block px-1 text-xs font-medium text-forest">{{ f.nombre }}</span>
              <span class="block px-1 pb-1 text-etiqueta text-tenue">{{ f.detalle }}</span>
              <span class="block break-all px-1 pb-1 font-mono text-micro text-pine">sha256 {{ f.sha256.slice(0, 16) }}…</span>
            </a>
          }
        </section>

        <h2 class="seccion mt-8">Huellas SHA-256</h2>
        <section class="panel overflow-x-auto !p-0">
          <table class="tabla min-w-[40rem]">
            <caption class="sr-only">Huella SHA-256 de cada archivo del catálogo</caption>
            <thead><tr><th scope="col" class="!px-4">Archivo</th><th scope="col" class="!text-right">Tamaño</th><th scope="col">SHA-256</th></tr></thead>
            <tbody>
              @for (a of d.archivos; track a.ruta) {
                <tr>
                  <th scope="row" class="!px-4 text-left font-normal"><span class="block text-detalle font-medium text-forest">{{ a.nombre }}</span><span class="block font-mono text-micro text-pine">{{ a.ruta }}</span></th>
                  <td class="whitespace-nowrap text-right font-mono text-xs">{{ kb(a.bytes) }}</td>
                  <td class="break-all font-mono text-micro text-evergreen">{{ a.sha256 }}</td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      }
    </app-estado>
  `,
})
export class DescargasPagina {
  private readonly http = inject(HttpClient);
  private temporizador: ReturnType<typeof setTimeout> | undefined;
  protected readonly r = sinLanzar(httpResource<Entregables>(() => '/api/entregables'));
  protected readonly kb = kb;
  protected readonly verLeeme = signal(false);
  protected readonly generando = signal(false);
  /** El servidor devolvió el ZIP vigente en vez de construir uno idéntico. */
  protected readonly reutilizado = signal(false);
  protected readonly generado = signal<Paquete | null>(null);
  protected readonly paquete = computed(() => this.generado() ?? this.r.value()?.ultimo_paquete ?? null);
  protected readonly documentos = computed(() => (this.r.value()?.archivos ?? []).filter((a) => a.tipo === 'Documento' || a.tipo === 'PDF'));
  protected readonly figuras = computed(() => (this.r.value()?.archivos ?? []).filter((a) => a.tipo === 'Figura'));

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizador));
  }

  protected generar() {
    this.generando.set(true);
    this.reutilizado.set(false);
    this.http.post<{ paquete_id: string; reutilizado?: boolean }>('/api/entregables/generar', {}).subscribe({
      next: ({ paquete_id, reutilizado }) => { this.reutilizado.set(!!reutilizado); this.sondear(paquete_id, Date.now()); },
      error: (e) => {
        this.generando.set(false);
        const msg = e?.status === 429 ? 'Demasiadas solicitudes seguidas: espera un minuto e inténtalo de nuevo.'
          : e?.status === 503 ? 'La cola de trabajos no está disponible por ahora.' : 'No se pudo encolar la generación.';
        this.generado.set({ id: '', estado: 'error', error: msg, archivo: null, n_archivos: null, bytes: null, sha256: null });
      },
    });
  }

  private sondear(id: string, inicio: number) {
    this.http.get<Paquete>(`/api/entregables/paquete/${id}`).subscribe({
      next: (p) => {
        this.generado.set(p);
        if (p.estado === 'pendiente' && Date.now() - inicio < 60000) {
          this.temporizador = setTimeout(() => this.sondear(id, inicio), 700);
        } else {
          this.generando.set(false);
        }
      },
      error: () => {
        this.generando.set(false);
        this.generado.set({ id, estado: 'error', error: 'No se pudo consultar el paquete.', archivo: null, n_archivos: null, bytes: null, sha256: null });
      },
    });
  }

  protected mb(b: number) {
    return `${(b / 1e6).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
  }
  protected url(a: Pick<ArchivoEntregable, 'ruta'>, ver = false) {
    return `/api/entregables/archivo?${ver ? 'ver=1&' : ''}ruta=${encodeURIComponent(a.ruta)}`;
  }
  protected icono(tipo: string): NombreIcono {
    return ICONO_TIPO[tipo] ?? 'archivo';
  }
}
