import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icono, NombreIcono } from './componentes/icono';
import { Datos } from './core/datos';

interface Enlace {
  ruta: string;
  texto: string;
  icono: NombreIcono;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono],
  templateUrl: './app.html',
})
export class App {
  protected readonly menuAbierto = signal(false);
  private readonly cumplimiento = inject(Datos).cumplimiento;
  /** Insignia del menú calculada desde la API, no escrita a mano. */
  protected readonly insignias = computed<Record<string, string>>(() => {
    const c = this.cumplimiento.value();
    const r: Record<string, string> = {};
    if (c) r['/cumplimiento'] = `${c.filter((q) => q.cumplido).length}/${c.length}`;
    return r;
  });
  protected readonly grupos: { titulo: string; enlaces: Enlace[] }[] = [
    { titulo: 'Principal', enlaces: [{ ruta: '/resumen', texto: 'Resumen', icono: 'inicio' }] },
    {
      titulo: 'La propuesta',
      enlaces: [
        { ruta: '/problema', texto: 'Problema', icono: 'alerta' },
        { ruta: '/equipo', texto: 'Equipo', icono: 'equipo' },
        { ruta: '/funcion/percepcion', texto: 'Percepción', icono: 'ojo' },
        { ruta: '/funcion/motora', texto: 'Motora', icono: 'mano' },
        { ruta: '/funcion/memoria', texto: 'Memoria', icono: 'chip' },
        { ruta: '/funcion/emocion', texto: 'Emoción', icono: 'corazon' },
        { ruta: '/unificado', texto: 'Diagrama unificado', icono: 'capas' },
        { ruta: '/modelo', texto: 'Modelo de objetos', icono: 'cubo' },
      ],
    },
    { titulo: 'En vivo', enlaces: [{ ruta: '/simulador', texto: 'Simulador', icono: 'simulacion' }] },
    {
      titulo: 'Cierre',
      enlaces: [
        { ruta: '/conclusion', texto: 'Conclusión', icono: 'bandera' },
        { ruta: '/referencias', texto: 'Referencias', icono: 'libro' },
      ],
    },
    {
      titulo: 'Entrega',
      enlaces: [
        { ruta: '/cumplimiento', texto: 'Cumplimiento', icono: 'escudo' },
        { ruta: '/descargas', texto: 'Descargas', icono: 'descarga' },
      ],
    },
  ];
}
