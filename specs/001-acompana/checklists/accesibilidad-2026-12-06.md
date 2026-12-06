# Registro de evidencia de accesibilidad — 6-dic-2026

Cierra la tarea T058 (FR-027, SC-009). Criterios y su evidencia por criterio: `docs/DISENO.md` §10.9 (WCAG 2.2 AA).

## Corrida

- Fecha: 6-dic-2026, sobre el commit `70633de` (el mismo que está desplegado).
- Comando: `bash scripts/verificar.sh --e2e` → los 7 pasos en OK («TODO EN VERDE»); pytest con 228 pruebas en verde.
- Recorrido `scripts/e2e.mjs` (navegador sin ventana contra `scripts/servidor_local.py` y el build de producción): **12 de 12 en OK**.

| Comprobación del recorrido | Criterio WCAG / requisito |
|---|---|
| Las 14 rutas cargan con su título, un `h1` y sin errores de consola | 2.4.2 |
| Una ruta inexistente muestra la 404 con la URL pedida y sale a Resumen | 3.3.x, 2.4.2 |
| Sin desplazamiento horizontal a 360, 640 (200 % de zoom), 768 y 1440 px en las 14 rutas | 1.4.4, 1.4.10 |
| El primer Tab llega a «Saltar al contenido» y el foco visible mide 3 px | 2.4.1, 2.4.7 |
| En las 14 rutas cada elemento enfocado muestra un anillo de 3 px y nada queda atrapado | 2.1.1, 2.4.7, 2.4.11 |
| Con movimiento reducido ninguna animación infinita corre en `/unificado` ni `/simulador` | 2.3.3, SC-009 |
| Botones y enlaces de la barra y del simulador de al menos 24 × 24 px | 2.5.8 |
| Simulador, refuerzo y entrenamiento (curva con su tabla equivalente) | 1.1.1, 4.1.3 |
| Lecturas transitorias reintentadas, error con «Reintentar» y último resultado visible | 4.1.3 |

El contraste (1.4.3 y 1.4.11) lo calcula y verifica `backend/tests/test_diseno.py` contra las fichas de `docs/DISENO.md`.

## Excepciones y límites, sin ocultar

- Las figuras isométricas incrustadas (`docs/figuras/anatomia-*`) pintan su propio foco, de 1 a 2 px: no cumplen el anillo de 3 px.
  Se corrigen en la herramienta que las genera.
- No se hizo una prueba con lector de pantalla real (NVDA, VoiceOver). Los criterios marcados «manual» en §10.9 son revisión de las
  plantillas sin herramienta que la repita.
