import { Component, computed, input, model } from '@angular/core';
import { dec } from '../core/formato';
import { Escenario, Modelo } from '../core/modelos';
import { Segmentado } from './segmentado';

export const ESCENARIO_INICIAL: Escenario = {
  hora_dosis: true, franja: 'manana', medicamento: 'Medicamento A', polaridad: 'neutra', intensidad: 0.3,
  envase_reconocido: true, bateria: 90, contacto: 'ninguno',
};

const nivel = (x: number) => (x < 0.34 ? 'baja' : x < 0.67 ? 'media' : 'alta');
const SI_NO = [{ valor: true, texto: 'Sí' }, { valor: false, texto: 'No' }];

/** Controles del escenario: un preajuste y cada variable que lee la percepción del robot. */
@Component({
  selector: 'app-panel-escenario',
  imports: [Segmentado],
  template: `
    <div class="@container grid gap-5">
      <div>
        <label for="preajuste" class="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-pine">Preajuste</label>
        <select id="preajuste" class="campo" [value]="preajusteId()" (change)="elegirPreajuste($any($event.target).value)">
          <option value="personalizado" [selected]="preajusteId() === 'personalizado'">Personalizado</option>
          @for (p of modelo()?.escenarios ?? []; track p.id) { <option [value]="p.id" [selected]="preajusteId() === p.id">{{ p.nombre }}</option> }
        </select>
        <p class="mt-1 min-h-8 text-xs text-tenue" aria-live="polite">{{ descripcion() }}</p>
      </div>

      <div class="grid gap-x-6 gap-y-5 @md:grid-cols-2">
        <div>
          <p class="mb-1.5 text-sm font-medium text-forest" id="l-dosis">¿Es la hora de la dosis?</p>
          <app-segmentado etiqueta="Hora de la dosis" [opciones]="siNo" [valor]="e().hora_dosis" (valorChange)="cambiar('hora_dosis', $event)" />
        </div>
        <div>
          <p class="mb-1.5 text-sm font-medium text-forest">Franja del día</p>
          <app-segmentado etiqueta="Franja del día" [opciones]="franjas" [valor]="e().franja" (valorChange)="cambiar('franja', $event)" />
        </div>
        <div>
          <p class="mb-1.5 text-sm font-medium text-forest">Medicamento</p>
          <app-segmentado etiqueta="Medicamento" [opciones]="medicamentos" [valor]="e().medicamento" (valorChange)="cambiar('medicamento', $event)" />
        </div>
        <div>
          <p class="mb-1.5 text-sm font-medium text-forest">¿Reconoce el envase?</p>
          <app-segmentado etiqueta="Envase reconocido" [opciones]="siNo" [valor]="e().envase_reconocido" (valorChange)="cambiar('envase_reconocido', $event)" />
        </div>
        <div class="@md:col-span-2">
          <p class="mb-1.5 text-sm font-medium text-forest">Estado de ánimo detectado (rostro y voz)</p>
          <app-segmentado etiqueta="Polaridad del estado de ánimo" [opciones]="polaridades" [valor]="e().polaridad" (valorChange)="cambiar('polaridad', $event)" />
        </div>
        <div>
          <label for="intensidad" class="mb-1 flex items-baseline justify-between text-sm font-medium text-forest">
            <span>Intensidad</span>
            <span class="font-mono text-xs font-normal text-evergreen tabular-nums">{{ dec(e().intensidad) }} · {{ lectura() }}</span>
          </label>
          <input id="intensidad" type="range" class="deslizador" min="0" max="1" step="0.05" [value]="e().intensidad"
                 [attr.aria-valuetext]="dec(e().intensidad) + ', intensidad ' + lectura()" (input)="cambiar('intensidad', +$any($event.target).value)" />
          <p class="text-[11px] text-tenue">{{ e().polaridad === 'neutra' ? 'Con ánimo neutro la intensidad no cambia la situación.' : 'Malestar intenso desde ' + dec(umbral()) + ' con ánimo negativo.' }}</p>
        </div>
        <div>
          <label for="bateria" class="mb-1 flex items-baseline justify-between text-sm font-medium text-forest">
            <span>Batería</span>
            <span class="font-mono text-xs font-normal tabular-nums" [class]="e().bateria <= bajaUmbral() ? 'text-mal' : 'text-evergreen'">{{ e().bateria }} %{{ e().bateria <= bajaUmbral() ? ' · baja' : '' }}</span>
          </label>
          <input id="bateria" type="range" class="deslizador" min="0" max="100" step="1" [value]="e().bateria"
                 [attr.aria-valuetext]="e().bateria + ' por ciento'" (input)="cambiar('bateria', +$any($event.target).value)" />
          <span class="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-acento-suave" aria-hidden="true">
            <span class="barra-ancho-suave block h-full rounded-full" [class]="e().bateria <= bajaUmbral() ? 'bg-mal' : 'bg-bien'" [style.width.%]="e().bateria"></span>
          </span>
        </div>
        <div class="@md:col-span-2">
          <p class="mb-1.5 text-sm font-medium text-forest">Obstáculo o contacto en el camino</p>
          <app-segmentado etiqueta="Obstáculo o contacto" [opciones]="contactos" [valor]="e().contacto" (valorChange)="cambiar('contacto', $event)" />
        </div>
      </div>
    </div>
  `,
})
export class PanelEscenario {
  readonly escenario = model.required<Escenario>();
  readonly modelo = input<Modelo | null>(null);
  protected readonly dec = dec;
  protected readonly siNo = SI_NO;
  protected readonly franjas = [{ valor: 'manana', texto: 'Mañana' }, { valor: 'tarde', texto: 'Tarde' }, { valor: 'noche', texto: 'Noche' }];
  protected readonly medicamentos = [{ valor: 'Medicamento A', texto: 'A' }, { valor: 'Medicamento B', texto: 'B' }];
  protected readonly polaridades = [{ valor: 'negativa', texto: 'Negativa' }, { valor: 'neutra', texto: 'Neutra' }, { valor: 'positiva', texto: 'Positiva' }];
  protected readonly contactos = [{ valor: 'ninguno', texto: 'Ninguno' }, { valor: 'obstaculo', texto: 'Obstáculo' }, { valor: 'contacto', texto: 'Contacto' }];

  protected readonly e = computed(() => this.escenario());
  protected readonly lectura = computed(() => nivel(this.e().intensidad));
  protected readonly umbral = computed(() => this.modelo()?.parametros.umbral_malestar ?? 0.8);
  protected readonly bajaUmbral = computed(() => this.modelo()?.parametros.bateria_baja ?? 20);

  /** Preajuste que coincide con lo que hay en los controles (el medicamento no cuenta: los preajustes no lo fijan). */
  private readonly preajuste = computed(() => {
    const { medicamento: _m, ...resto } = this.e();
    return (this.modelo()?.escenarios ?? []).find((p) => {
      const { medicamento: _x, ...q } = p.escenario;
      return (Object.keys(resto) as (keyof typeof resto)[]).every((k) => resto[k] === (q as Record<string, unknown>)[k]);
    });
  });
  protected readonly preajusteId = computed(() => this.preajuste()?.id ?? 'personalizado');
  protected readonly descripcion = computed(() => this.preajuste()?.descripcion ?? 'Ajustaste las variables a mano: el robot recalcula con cada cambio.');

  protected elegirPreajuste(id: string) {
    const p = this.modelo()?.escenarios.find((x) => x.id === id);
    if (p) this.escenario.set({ ...p.escenario, medicamento: this.e().medicamento });
  }
  protected cambiar(k: keyof Escenario, v: unknown) {
    const valor = k === 'intensidad' ? Math.round((v as number) * 100) / 100 : v;
    this.escenario.update((e) => ({ ...e, [k]: valor }));
  }
}
