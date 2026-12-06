import { Component, signal } from '@angular/core';
import { Icono } from './icono';

interface Nodo {
  x: number;
  titulo: string;
  sub: string;
  hex: string;
  suave: string;
}

const NODOS: Nodo[] = [
  { x: 24, titulo: 'Percepción', sub: 've y reconoce', hex: '#0E7490', suave: '#ECFEFF' },
  { x: 172, titulo: 'Memoria', sub: 'de trabajo (pizarra)', hex: '#6D28D9', suave: '#F5F3FF' },
  { x: 320, titulo: 'Emoción', sub: 'marcador somático', hex: '#BE185D', suave: '#FDF2F8' },
  { x: 468, titulo: 'Selección', sub: 'de la acción', hex: '#3730A3', suave: '#EEF2FF' },
  { x: 616, titulo: 'Función motora', sub: 'ejecuta', hex: '#B45309', suave: '#FFFBEB' },
];

/** Esquema propio y animado del agente unificado: flujo principal, pizarra común, dos atajos y la batería. */
@Component({
  selector: 'app-esquema-unificado',
  imports: [Icono],
  template: `
    <div [class.en-pausa]="pausa()">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-tenue">El pulso recorre el camino completo; las líneas punteadas son los atajos.</p>
        <button type="button" class="foco inline-flex items-center gap-1.5 rounded-lg border border-fog px-3 py-1.5 text-xs text-forest transition hover:border-forest"
                [attr.aria-pressed]="pausa()" (click)="pausa.set(!pausa())">
          <app-icono [nombre]="pausa() ? 'reproducir' : 'pausa'" clase="h-3.5 w-3.5" /> {{ pausa() ? 'Reanudar animación' : 'Pausar animación' }}</button>
      </div>
      <div class="overflow-x-auto rounded-xl border border-fog bg-white">
        <svg viewBox="0 0 760 350" class="mx-auto block min-w-[680px] w-full" role="img" aria-labelledby="t-unif d-unif">
          <title id="t-unif">Esquema del agente unificado</title>
          <desc id="d-unif">La percepción escribe en la pizarra común de la memoria de trabajo, la emoción valora y ordena las opciones, la selección de la acción elige y la función motora ejecuta. Un reflejo va del sensor al motor y un malestar intenso va de la emoción al aviso a la familia. La batería escribe en la pizarra como motivo homeostático.</desc>
          <defs>
            <marker id="u-flecha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#04202C" /></marker>
            <marker id="u-flecha-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#B45309" /></marker>
            <marker id="u-flecha-e" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#BE185D" /></marker>
            <marker id="u-flecha-v" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#047857" /></marker>
            <marker id="u-flecha-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#7D8F84" /></marker>
          </defs>

          <!-- Atajo 1: reflejo (sensor -> motor) -->
          <path d="M84 110V58H701V108" fill="none" stroke="#B45309" stroke-width="2" stroke-linejoin="round" marker-end="url(#u-flecha-m)" class="flujo-activo" />
          <rect x="286" y="47" width="212" height="22" rx="11" fill="#FFFBEB" stroke="#B45309" />
          <text x="392" y="62" text-anchor="middle" font-size="11.5" font-weight="600" fill="#B45309">Reflejo: sensor → motor</text>
          <!-- Atajo 2: malestar intenso (emoción -> aviso a la familia) -->
          <path d="M380 110V84H651V108" fill="none" stroke="#BE185D" stroke-width="2" stroke-linejoin="round" marker-end="url(#u-flecha-e)" class="flujo-activo" />
          <rect x="404" y="73" width="226" height="22" rx="11" fill="#FDF2F8" stroke="#BE185D" />
          <text x="517" y="88" text-anchor="middle" font-size="11.5" font-weight="600" fill="#BE185D">Malestar intenso → aviso a la familia</text>

          <!-- Flujo principal -->
          @for (n of nodos; track n.titulo; let i = $index) {
            @if (i < nodos.length - 1) {
              <path [attr.d]="'M' + (n.x + 122) + ' 142H' + (n.x + 144)" fill="none" stroke="#04202C" stroke-width="2" marker-end="url(#u-flecha)" class="flujo-activo" />
            }
            <g class="nodo-pulso" [style.animation-delay.s]="i * 0.8">
              <rect [attr.x]="n.x" y="110" width="120" height="64" rx="12" [attr.fill]="n.suave" [attr.stroke]="n.hex" [attr.stroke-width]="i === 1 ? 3 : 2" />
              <text [attr.x]="n.x + 60" y="138" text-anchor="middle" font-size="12.5" font-weight="700" [attr.fill]="n.hex">{{ n.titulo }}</text>
              <text [attr.x]="n.x + 60" y="156" text-anchor="middle" font-size="10.5" fill="#5B7065">{{ n.sub }}</text>
            </g>
            <!-- vínculo con la pizarra común -->
            <path [attr.d]="'M' + (n.x + 60) + ' 176V212'" fill="none" stroke="#6D28D9" [attr.stroke-width]="i === 1 ? 2.5 : 1.5" stroke-dasharray="2 4" stroke-linecap="round" marker-start="url(#u-flecha-g)" marker-end="url(#u-flecha-g)" />
          }

          <!-- Pizarra común -->
          <rect x="24" y="214" width="712" height="34" rx="10" fill="#F5F3FF" stroke="#6D28D9" stroke-width="1.5" />
          <text x="380" y="235" text-anchor="middle" font-size="12" font-weight="700" fill="#6D28D9">PIZARRA COMÚN · memoria de trabajo (unos siete elementos)</text>

          <!-- Batería: motivo homeostático -->
          <path d="M246 282V250" fill="none" stroke="#047857" stroke-width="2" marker-end="url(#u-flecha-v)" />
          <g class="nodo-pulso" style="animation-delay: 4s">
            <rect x="172" y="282" width="148" height="50" rx="12" fill="#ECFDF5" stroke="#047857" stroke-width="2" />
            <text x="246" y="304" text-anchor="middle" font-size="12.5" font-weight="700" fill="#047857">Batería</text>
            <text x="246" y="321" text-anchor="middle" font-size="10.5" fill="#5B7065">motivo homeostático</text>
          </g>
          <text x="340" y="302" font-size="11" fill="#304040">Escribe su nivel en la pizarra. Si baja, la meta de</text>
          <text x="340" y="318" font-size="11" fill="#304040">recargar gana prioridad, salvo que haya una dosis pendiente.</text>
        </svg>
      </div>
    </div>

    <ol class="mt-4 grid gap-2 text-sm text-evergreen md:grid-cols-2" aria-label="Lectura del esquema">
      <li class="rounded-lg bg-percep-suave p-3"><strong class="text-percep">1. Percepción</strong> escribe en la pizarra a quién ve, qué envase tiene enfrente y su estado de ánimo.</li>
      <li class="rounded-lg bg-memo-suave p-3"><strong class="text-memo">2. Memoria de trabajo</strong> es la pizarra común: reúne agenda, historia y datos del medicamento.</li>
      <li class="rounded-lg bg-emo-suave p-3"><strong class="text-emo">3. Emoción</strong> valora la situación con el marcador somático y entrega las opciones ordenadas.</li>
      <li class="rounded-lg bg-selec-suave p-3"><strong class="text-selec">4. Selección de la acción</strong> elige la opción que cumple la meta del momento.</li>
      <li class="rounded-lg bg-moto-suave p-3"><strong class="text-moto">5. Función motora</strong> la ejecuta; su resultado vuelve como refuerzo a la emoción y como suceso a la memoria.</li>
      <li class="rounded-lg bg-acento-suave p-3"><strong class="text-forest">Atajos.</strong> El reflejo de paro va del sensor al motor; un malestar intenso salta la cola y avisa a la familia.</li>
    </ol>
  `,
})
export class EsquemaUnificado {
  protected readonly nodos = NODOS;
  protected readonly pausa = signal(false);
}
