# Requisitos Checklist: Portal Acompaña · Robot bioinspirado

**Purpose**: validar la calidad de los requisitos de `spec.md` (completos, claros, medibles y coherentes con la constitución) antes de planear e implementar.
**Created**: 2026-12-06
**Feature**: [spec.md](../spec.md)

**Note**: `[x]` significa que el criterio de calidad del requisito se revisó y se cumple; no significa que la implementación esté terminada.

## Calidad del contenido

- [x] CHK001 La spec se centra en el valor para la profesora, el integrante del equipo y el visitante, no en la tecnología
- [x] CHK002 Todas las secciones obligatorias de la plantilla están completas
- [x] CHK003 La separación capa A (la propuesta académica) / capa B (el portal) es explícita [spec §Input, FR-007]
- [x] CHK004 Simulador, refuerzo, entrenamiento y verificación están marcados como ampliación y no sustituyen al documento [US4, US5, FR-007]
- [x] CHK005 El stack queda fuera de la spec y vive en `plan.md` (excepciones: dominio previsto, fuente de contenido y lectura del .pdf, que son requisitos del encargo)

## Completitud de requisitos

- [x] CHK006 Los siete pasos del enunciado tienen página y comprobación [FR-001–FR-004, FR-008, US1]
- [x] CHK007 Lo que suma puntos (tecnologías de IA, modelo de alto nivel, emoción, APA) está cubierto y se comprueba [FR-005, FR-006, S1–S4]
- [x] CHK008 El formato (5 páginas, Calibri 12, interlineado 1,5) se comprueba contra el documento entregado [FR-008, FR-009, F1–F3]
- [x] CHK009 El origen único del contenido está definido (`fuente/contenido.py`) [FR-001]
- [x] CHK010 El reparto de funciones entre los integrantes se presenta como propuesta en revisión [FR-002, Assumptions]
- [x] CHK011 El vocabulario y los rangos del escenario y del entrenamiento están cerrados y su error definido [FR-011, FR-019]
- [x] CHK012 Las reglas del modelo (sesgo innato, veto, atajos, batería, refuerzo, memoria sin estado en el servidor) están escritas con sus valores [FR-012–FR-018, research R3–R5]
- [x] CHK013 Requisitos de seguridad (cabecera anti-CSRF, límite por IP) y salud presentes [FR-025, FR-028]
- [x] CHK014 Accesibilidad, movimiento reducido e idioma con norma medible (WCAG 2.1 AA, 360 px, español MX) [FR-024, FR-027]
- [x] CHK015 La restricción de no usar llaves ni servicios de pago es un requisito verificable [FR-029, principio III]

## Claridad y medibilidad

- [x] CHK016 Cada historia tiene prioridad, justificación y prueba independiente
- [x] CHK017 Los escenarios de aceptación citan cifras verificables (insistir 0,30 · esperar 0,20 · avisar 0,05; molesta 0,0125 · 0,30 · 0,265; Q = 0,51; Q = −0,09; prioridad de recarga 0,88)
- [x] CHK018 Los criterios de éxito son medibles y no dependen de la implementación [SC-001–SC-011]
- [x] CHK019 No quedan marcadores de aclaración pendientes

## Casos límite

- [x] CHK020 Fallo de base, de Redis y del worker cubiertos con comportamiento definido
- [x] CHK021 Valores fuera del vocabulario (422), acciones no reforzables y memoria fuera de límites definidos
- [x] CHK022 Ráfagas (429), escrituras sin cabecera (403), rutas fuera del catálogo (404) y paquetes expirados (404/410) definidos
- [x] CHK023 Contacto con malestar intenso, polaridad neutra con intensidad y documento ausente definidos
- [x] CHK024 La memoria que supera el límite de cuerpo de Traefik está identificada como riesgo abierto con opciones [Edge Cases, research R10]

## Coherencia con la constitución

- [x] CHK025 Regla de las dos capas: ningún requisito presenta el simulador como parte del documento
- [x] CHK026 Principio I: ningún requisito pide escribir texto académico en el código
- [x] CHK027 Principio II: el simulador es determinista y publica sus parámetros; el servidor no guarda el estado del robot [FR-012–FR-018]
- [x] CHK028 Principio IV: RLS y secretos verificables por un criterio de éxito [SC-007]
- [x] CHK029 Principio IX: el despliegue se hizo por `deploy.sh` el 6-dic-2026 [SC-008, Assumptions]
- [x] CHK030 Solo se publica la versión de entrega del documento, nunca la de revisión del equipo [FR-022]

## Notes

- Iteración 1: todos los puntos pasan. El enunciado (`../enunciado/`), su desglose (`../README.md`), `docs/DISENO.md` y la fuente resuelven alcance, datos y destino.
- Operación al 6-dic-2026: el portal está en vivo en `acompana.iagentek.com.mx`; queda pendiente la consulta REST con la llave `anon` (SC-007). La decisión sobre el tamaño de la memoria frente al límite de cuerpo (R10) y la guarda de S2 sin documento (R11).
