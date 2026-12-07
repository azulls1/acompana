---
title: Acompaña · Robot bioinspirado
type: product-brief
created: 2026-12-06
updated: 2026-12-06
status: final
inputDocuments:
  - ../../docs/DISENO.md
  - ../../../fuente/contenido.py
  - ../../../README.md
---

# Product Brief: Acompaña · Robot bioinspirado

## Executive Summary

Acompaña es un portal web, previsto en `acompana.iagentek.com.mx`, que presenta de forma navegable y verificable la
Actividad 2 grupal de *Inteligencia Artificial y Computación Cognitiva* (UNIR México; Equipo 2073 F: Mauricio Alberto Álvarez
Aspeitia, César Iván Martínez Pérez, Diego Alfonso Nájera Ortiz y Adonai Samael Hernández Mata; profesora Adriana Cervantes
Castillo): el diseño de un prototipo de IA bioinspirado, un robot doméstico que ayuda a una persona mayor que vive sola a tomar
sus medicamentos.

El documento entregado (5 páginas como máximo, Calibri 12, interlineado 1,5) describe cuatro funciones cognitivas, cada una con
su modelo de la neurociencia o la psicología y su algoritmo: Percepción (Marr; Ellis y Young), Motora (control motor jerárquico
con reflejo), Memoria (Atkinson y Shiffrin; Baddeley) y Emoción (marcador somático de Damasio), unidas por una memoria de
trabajo que hace de pizarra común. Pero es estático y breve: no deja ver al agente decidir, ni cómo aprende de cada toma, ni
comprobar que cumple el enunciado. El portal toma **exactamente** el mismo texto, lo presenta función por función, comprueba el
enunciado contra el .docx y el .pdf, y agrega, rotulado como ampliación, un simulador determinista del agente y un
entrenamiento del marcador somático con una persona simulada.

## Dos capas: la propuesta y el portal

| | Capa A · La propuesta académica | Capa B · Portal Acompaña |
|---|---|---|
| Qué es | Problema, tabla de funciones, cuatro funciones con modelo, algoritmo, tecnologías y figura, diagrama unificado, conclusión y referencias | Este software |
| Estado | Entregada en el .docx/.pdf; el reparto de funciones entre los integrantes es una propuesta en revisión del equipo | En vivo en `acompana.iagentek.com.mx` desde el 6-dic-2026 |
| Método | Los 7 pasos del enunciado; modelos de Marr, Atkinson y Shiffrin, Baddeley, Kandel y Damasio | Desarrollo guiado por especificaciones (Spec Kit) + método BMad de planeación ágil |
| Dónde vive | `fuente/contenido.py` → `Acompana_contenido` | `specs/`, `_bmad-output/`, código |

Lo que el portal agrega (simulador del agente, refuerzo del marcador somático, entrenamiento con una persona simulada y
verificación de cumplimiento) se rotula como **ampliación** y nunca sustituye al documento. Este brief, el PRD, la arquitectura
y las épicas son de la **capa B**.

## The Problem

- La profesora evalúa siete pasos y cuatro criterios que suman puntos (tecnologías concretas, modelo de alto nivel, una función
  creativa como la emoción, citas APA) en un documento de cinco páginas: para saber si cada paso está resuelto tiene que
  buscarlo.
- El documento describe el marcador somático y el aprendizaje por refuerzo con palabras; «no hace falta código», así que no hay
  forma de ver que el modelo funciona ni qué haría el robot con una persona molesta, un envase desconocido o un obstáculo.
- Cuatro personas editan la misma propuesta y el reparto de funciones es provisional: cada cambio en `contenido.py` puede
  desalinear el documento y cualquier otra presentación del mismo texto.
- El formato (5 páginas como máximo, Calibri 12, interlineado 1,5) se rompe al editar, y se descubre tarde.
- Solo uno de los integrantes sube la entrega final; necesita saber que la versión de entrega y la de revisión no se confunden.

## The Solution

Un portal de lectura con 11 rutas: Resumen, El problema, El equipo, cuatro páginas de función (percepción, motora, memoria y
emoción), Diagrama unificado, Modelo de alto nivel, Simulador, Conclusión, Referencias, Cumplimiento y Descargas. Cada página
muestra el texto del documento sin reescribirlo; el cumplimiento se comprueba solo (14 comprobaciones, incluidas las páginas y la
fuente leídas del propio PDF y .docx); el simulador recorre percepción → memoria → emoción → selección → motora con el rastro
paso a paso; y el entrenamiento enseña, con tres perfiles de persona, que el marcador converge hacia lo que conviene a cada una.

## What Makes This Different

- **Una sola fuente**: `contenido.py` genera el .docx, el .pdf y el portal; no hay dos versiones de un texto.
- **Verificable**: el cumplimiento se mide contra el documento entregado; el simulador es determinista y sus parámetros están a
  la vista; los entregables llevan SHA-256.
- **Transparente sobre el alcance**: todo lo que el portal añade se rotula como ampliación; los medicamentos «A» y «B» y los
  perfiles de persona son ejemplos, no datos reales.
- **Sin llaves ni servicios de pago**: el «reconocimiento» es un campo del escenario, no un modelo de visión; todo corre con la
  biblioteca estándar de Python.
- **Privado por diseño**: el servidor no guarda la memoria del robot; cada navegador tiene su propio robot.

## Who This Serves

- **Profesora evaluadora** (Adriana Cervantes Castillo): revisa los siete pasos, lo que suma puntos y el formato, con cada
  requisito comprobado, en minutos.
- **Integrantes del equipo**: detectan inconsistencias antes de la entrega (cierra el lunes 11 de enero de 2027, 23:59) y
  verifican que su sección coincide con el documento.
- **Visitante**: entiende cómo decide un robot con emoción artificial jugando con el escenario.

## Success Criteria

- El contenido servido coincide con `fuente/contenido.py` y con el .docx entregado.
- Cumplimiento: 17 de 17 comprobaciones en verde (P1–P7, S1–S4, F1–F6; F6 es un aviso informativo).
- Simulador determinista: «Toma sin novedad» da insistir 0,30 > esperar 0,20 > avisar 0,05; «insistir → aceptó» da Q = 0,51.
- Todas las pruebas del backend en verde, `ng build` sin errores y accesibilidad AA; `anon` de Supabase sin acceso a las tablas.
- Despliegue con `deploy/deploy.sh` en `acompana.iagentek.com.mx`: hecho el 6-dic-2026 (en vivo, con TLS).

## Scope

**Dentro**: las 11 rutas, API de contenido y cumplimiento, simulador con refuerzo y memoria en el navegador, entrenamiento en
cola de trabajos, catálogo y ZIP de entregables con manifiesto, servidor local sin base y scripts de despliegue.

**Fuera**: cuentas y edición en línea del contenido; modelos de visión, voz o lenguaje reales; publicar la versión de revisión
del equipo; entregar desde el portal; el contenido del documento de la profesora.

## Vision

Nueva aplicación del mismo molde de portales de actividades anteriores: contenido académico en una fuente única, un portal que lo
presenta, lo comprueba y lo hace explorable, y la metodología (Spec Kit + BMad) documentada como parte del trabajo.
