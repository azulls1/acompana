---
title: Acompaña · Robot bioinspirado
created: 2026-12-06
updated: 2026-12-06
status: final
inputDocuments:
  - product-brief.md
  - ../../specs/001-acompana/spec.md
  - ../../docs/DISENO.md
---

# PRD: Acompaña · Robot bioinspirado

## 0. Document Purpose

PRD del **portal** (capa B) para quien lo construye y lo revisa. Los requisitos funcionales **son los de
`specs/001-acompana/spec.md`** y se citan por su id (`FR-001…FR-029`, `SC-001…SC-011`); aquí se agrupan por funcionalidad, se
fijan el vocabulario y los recorridos, y se marcan los no-objetivos. El diseño técnico está en `architecture.md` y en
`specs/001-acompana/plan.md`.

## 1. Vision

Que la profesora y el equipo vean la propuesta de Acompaña tal como se entregó, pero con cada requisito del enunciado comprobado
contra el documento y la posibilidad de preguntar «¿y si…?» al agente: qué hace con una persona molesta, con un envase que no
reconoce, con un obstáculo o con la batería baja, y cómo cambia su criterio después de cada toma. El portal no agrega contenido
académico al documento: lo presenta, lo verifica y, aparte y rotulado, lo amplía.

## 2. Target User

### 2.1 Jobs To Be Done

- Evaluar los siete pasos y lo que suma puntos sin buscar cada uno en cinco páginas.
- Confirmar antes de la entrega que el documento dice lo mismo que el portal y respeta 5 páginas, Calibri 12 y 1,5.
- Entender cómo se pasa del modelo natural al algoritmo del robot en cada función, paso por paso.
- Ver al marcador somático ordenar «insistir, esperar o avisar» y cambiar de opinión con la experiencia.
- Descargar exactamente lo que se entrega, sin confundirlo con la versión de revisión del equipo.

### 2.2 Non-Users (v1)

Cuidadores o personas mayores reales que busquen una herramienta de adherencia: el portal es una demostración académica, no
un producto de salud, y no guarda datos de personas.

### 2.3 Key User Journeys

- **UJ-1. La profesora revisa la propuesta en diez minutos.** Abre *Resumen* (título, equipo, contador «14/14» y mapa de los
  siete pasos), recorre El problema → El equipo → las cuatro funciones → Diagrama unificado → Conclusión → Referencias y termina en
  *Cumplimiento*, donde ve cada paso comprobado, incluidas las 5 páginas y Calibri 12 / 1,5 leídos del propio PDF y .docx.
- **UJ-2. Un integrante corrige su sección antes del cierre.** Edita `../fuente/contenido.py`, regenera el documento con
  `../fuente/construir.py`, corre `scripts/generar_semilla.py` y abre *Cumplimiento* en el servidor local. **Edge case:** si el
  texto del portal deja de estar en el .docx, ese requisito aparece en rojo con la evidencia.
- **UJ-3. Un visitante prueba al agente.** En *Simulador* elige «Persona molesta» y ve que el marcador desaconseja insistir
  (esperar 0,30 > avisar 0,265 > insistir 0,0125); elige «Envase no reconocido» y ve «insistir» descartada; elige «Obstáculo»
  y ve el reflejo saltarse la memoria y la emoción.
- **UJ-4. Un visitante enseña al robot.** Con «Toma sin novedad» indica que la persona aceptó tras «insistir» y ve Q subir de
  0,30 a 0,51; repite con «se alteró» y ve insistir caer a −0,09; recarga la página y el navegador recuerda lo aprendido.
- **UJ-5. Un visitante entrena al marcador.** Elige el perfil «reacia», 200 episodios y la semilla 7, lanza el entrenamiento y
  compara la curva de aceptación y los valores aprendidos con la recompensa esperada; con la misma semilla obtiene la misma curva.
- **UJ-6. Un integrante descarga la entrega.** En *Descargas* abre el paquete de entrega (con su LEEME) o genera un ZIP y
  comprueba los SHA-256 con el manifiesto; la versión de revisión no aparece.

## 3. Glossary

- **Capa A** — la propuesta académica: problema, funciones, modelos, unificado, conclusión y referencias; fuente única `fuente/`.
- **Capa B** — el portal Acompaña.
- **Función cognitiva** — cada una de las cuatro que bioinspira el robot: percepción, motora, memoria y emoción.
- **Pizarra** — la memoria de trabajo común donde cada función escribe lo que sabe (a quién ve, qué envase, agenda, historia).
- **Marcador somático** — modelo de Damasio: un estado asociado a una situación vivida que sesga las opciones antes de razonar;
  en el simulador, un valor aprendido por situación y opción.
- **Situación** — `medicamento|franja|estado de ánimo`: lo que reconoce el marcador.
- **Opciones** — insistir con calma, esperar diez minutos o avisar a la familia.
- **Sesgo innato** — valores iniciales de las opciones según la polaridad de la emoción detectada, antes de aprender nada.
- **Refuerzo** — actualización `Q ← Q + α(r − Q)` con el resultado de la toma (aceptó, se negó, se alteró).
- **Reflejo de paro** — atajo del sensor al motor: contacto u obstáculo detiene el brazo sin consultar los niveles superiores.
- **Malestar intenso** — polaridad negativa con intensidad ≥ 0,8: salta la cola y avisa a la familia.
- **Motivo homeostático** — la batería: con ≤ 20 % la meta de recargar gana prioridad, salvo que haya una dosis pendiente.
- **Memoria del robot** — valores aprendidos, veces vividas y bitácora de sucesos; viaja en cada petición y la guarda el navegador.
- **Persona simulada** — perfil ilustrativo (receptiva, reacia o sensible) con el que se entrena el marcador.
- **Requisito de cumplimiento** — regla del enunciado evaluada contra el contenido y el documento (P1–P7, S1–S4, F1–F3).
- **Ampliación del portal** — lo que no está en el documento: simulador, refuerzo, entrenamiento y verificación.
- **Entregable** — archivo descargable con SHA-256; **paquete** — ZIP de entregables con manifiesto.

## 4. Features

### 4.1 La propuesta: problema, equipo, funciones, unificado y referencias
Cuatro páginas de función con modelo natural, algoritmo, tecnologías y figura; el diagrama unificado con los atajos y la
batería; el equipo con el aviso de que el reparto es una propuesta; conclusión y referencias APA. Realizes UJ-1.
**FR:** FR-001–FR-004, FR-006.

### 4.2 Resumen y cumplimiento
Título, equipo, contador y mapa de los siete pasos; 14 comprobaciones con evidencia medida contra el documento. Realizes UJ-1,
UJ-2. **FR:** FR-008–FR-010.

### 4.3 Modelo de alto nivel
Los cinco objetos, sus variables, sus relaciones y los parámetros del simulador, tomados del servidor. Realizes UJ-3.
**FR:** FR-005, FR-018.

### 4.4 Simulador del agente (ampliación)
Escenario editable o de ejemplo, recorrido paso a paso con pizarra, opciones, metas y acción; refuerzo con la fórmula
desarrollada; memoria en el navegador. Realizes UJ-3, UJ-4. **FR:** FR-007, FR-011–FR-017.

### 4.5 Entrenamiento con persona simulada (ampliación)
Entrenamiento en segundo plano con perfil, episodios, ε y semilla; curva, valores, opción preferida y comparación con lo
esperado. Realizes UJ-5. **FR:** FR-019–FR-021. **NFR:** < 3 s de punta a punta para 200 episodios (SC-006).

### 4.6 Descargas
Catálogo con SHA-256, paquete de entrega, ZIP con manifiesto; solo la versión de entrega. Realizes UJ-6. **FR:** FR-022, FR-023.

## 5. Non-Goals (Explicit)

- No sustituye al documento: el simulador no es la propuesta, es una ilustración de ella.
- No ejecuta modelos de visión, voz ni lenguaje: la percepción es un campo del escenario.
- No modela una casa, medicamentos reales, dosis ni interacciones; «Medicamento A» y «B» son ejemplos.
- No guarda datos de personas ni cuentas; el simulador no guarda nada en el servidor.
- No publica la versión de revisión del equipo ni entrega la actividad en la plataforma.
- El despliegue se hizo el 6-dic-2026 con `deploy/deploy.sh` (principio IX).

## 6. MVP Scope

### 6.1 In Scope
Épicas 1–3 de `epics.md` (plataforma y datos, la propuesta, resumen y cumplimiento).

### 6.2 Out of Scope for MVP
Modelo de alto nivel, simulador, entrenamiento y descargas (épicas 4–7): se agregan como incrementos. El despliegue y la calidad
transversal (épica 8) acompañan cada incremento; el despliegue en el VPS se hizo el 6-dic-2026.

## 7. Success Metrics

**Primary**
- **SM-1**: el contenido servido es el de `fuente/contenido.py` y F3 está en verde. Validates FR-001 (SC-001).
- **SM-2**: cumplimiento 14/14. Validates FR-008, FR-009 (SC-002).
- **SM-3**: las cifras del simulador coinciden con el cálculo manual (0,30 · 0,20 · 0,05; Q = 0,51; Q = −0,09) y el resultado es
  idéntico con la misma entrada. Validates FR-012–FR-016 (SC-003, SC-004).

**Secondary**
- **SM-4**: entrenamiento de 200 episodios < 3 s (SC-006); páginas < 2 s en 4G (SC-010).

**Counter-metrics (do not optimize)**
- **SM-C1**: la tasa de aprendizaje de los perfiles. No se ajustan α, ε ni las probabilidades de los perfiles para que el marcador
  «aprenda bien» en todas las semillas; el resultado informa si aprendió, no lo garantiza. Counterbalances SM-4.

## 8. Cross-Cutting NFRs

- Seguridad: RLS forzado, secreto Swarm `acompana_db_dsn_v1`, cabeceras, límite por IP, cabecera `X-Requested-With:
  portal-acompana` (FR-025, SC-007).
- Accesibilidad: WCAG 2.1 AA, 360 px, movimiento reducido (FR-027, SC-009).
- Idioma: español de México (FR-024).
- Sin llaves ni servicios de pago (FR-029).
- Despliegue reproducible por sha de commit (SC-008, cumplido el 6-dic-2026).

## 9. Aesthetic and Tone

Forest DS en modo claro (fondo `#F7F8F7`, forest `#04202C`, pine `#5B7065`, sage `#9EADA3`); Sora / DM Sans / JetBrains Mono. Las
cinco figuras del documento se muestran tal cual, sin recolorear. Tono sobrio y académico; los rótulos dicen «ampliación del portal» y «ejemplo» donde corresponde.

## 10. Open Questions

- **DNS y despliegue**: resuelto el 6-dic-2026; `acompana.iagentek.com.mx` está en vivo (principio IX). Abierto: la consulta REST con la llave `anon` (SC-007).
- **Reparto de funciones**: es una propuesta; si el equipo cambia a los responsables, se edita `contenido.py` y se regenera todo.
- **Cuerpo de la API**: el límite de Traefik se subió a 65 536 bytes para que quepa la memoria del simulador (research R10, tarea T061, resuelto).
- **Sin documento**: `cumplimiento.py` no falla en un clon sin `../entregable/` (research R11, tarea T062, resuelto).

## 11. Assumptions Index

- El reparto de funciones es provisional (README de la actividad; `aviso_reparto`).
- Medicamentos A y B como ejemplos; el documento no fija medicamentos.
- Perfiles de persona ilustrativos; la convergencia se informa, no se asume (research R6).
- Un ciclo del simulador es determinista; la variación solo viene de la semilla del entrenamiento (research R2).
- Memoria del robot en el navegador (research R5).
