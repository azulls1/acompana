# Acompaña · producto

Resumen de una página. El detalle vive en `_bmad-output/planning-artifacts/product-brief.md` (brief), `prd.md`, `architecture.md` y
`epics.md`; las reglas, en `.specify/memory/constitution.md`; las instrucciones de trabajo, en `AGENTS.md`.

## Problema

El documento entregado de la Actividad 2 (diseño de un robot doméstico bioinspirado que ayuda a una persona mayor que vive sola a
tomar sus medicamentos) es breve y estático: no deja ver al agente decidir, ni cómo aprende de cada toma, ni comprobar que cumple
el enunciado.

## Para quién

- **Revisión académica:** la profesora y el equipo (2073 F) que evalúan la entrega.
- **Lectura pública:** cualquier persona con la dirección; el portal es de solo lectura y no tiene cuentas.

## Qué hace

1. Presenta el mismo texto del documento, función por función (percepción, motora, memoria, emoción) y su integración.
2. Comprueba el enunciado contra el .docx y el .pdf entregados (14 comprobaciones).
3. **Ampliación del portal:** simulador determinista del agente con rastro paso a paso, refuerzo del marcador somático y
   entrenamiento con una persona simulada.
4. Ofrece la descarga de la versión de entrega con su huella SHA-256.

## Datos

Sin datos personales: los medicamentos, los perfiles de persona y las cifras del simulador son ilustrativos. La memoria del robot
vive en el navegador de cada visitante; el servidor solo guarda entrenamientos y paquetes ZIP.

## Fuera de alcance

Cuentas de usuario, modelos de lenguaje o de visión de terceros, servicios de pago y la versión de revisión del equipo como descarga.

## Cómo sabremos que funciona

`bash scripts/verificar.sh` en verde, página *Cumplimiento* con las 14 comprobaciones en verde y `/api/health` en 200 en
https://acompana.iagentek.com.mx.
