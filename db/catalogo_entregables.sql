-- GENERADO por scripts/preparar_entregables.py — catálogo de entregables
begin;
delete from public."Acompana_entregables";
insert into public."Acompana_entregables" (ruta, nombre, tipo, criterio, detalle, bytes, sha256, orden) values
    ('documento/Actividad2_Grupal_Equipo2073F.docx', 'Documento de la actividad (Word)', 'Documento', 'Entrega', 'Versión de entrega · 5 páginas como máximo · Calibri 12 · interlineado 1,5', 429882, 'e127946d5326ee79bd6b4b44dcfeafc34b12d9a40e8c78f062a35c640669b22f', 0),
    ('documento/Actividad2_Grupal_Equipo2073F.pdf', 'Documento de la actividad (PDF)', 'PDF', 'Entrega', 'El mismo documento en PDF, listo para leer', 490976, '623e2749fbea3ab59c2c82479349efa1d88507eeef0ac43af2a2ddfb2eae5bca', 1),
    ('documento/Actividad2_Grupal_Equipo2073F_Entrega.zip', 'Paquete de entrega', 'Paquete', 'Entrega', 'Documento .docx + .pdf y un LEEME que ubica cada paso del enunciado', 897995, '03f2dbf35ee69ac7a8d58b289864dc665ab4e22549d4306350d66ec5f4f585a1', 2),
    ('figuras/funcion_percepcion.png', 'Figura 1 · Percepción: Marr; Ellis y Young', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 61110, '01f0778b3893f5e487615238554fbabb9e7a05ca0713092c0d73270ae1eadd10', 3),
    ('figuras/funcion_motora.png', 'Figura 2 · Función motora: control jerárquico con reflejo', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 76693, '6ec0ed7d0ad2492293fc4657d5e66ef49e5d8db6247a13f4024b50629fe1b8df', 4),
    ('figuras/funcion_memoria.png', 'Figura 3 · Memoria: Atkinson y Shiffrin; Baddeley', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 65625, '196430d7df90fc5115a04ec26fb248d72e5a28e0a3c0fb8da8239f5ffa2b6a9a', 5),
    ('figuras/funcion_emocion.png', 'Figura 4 · Emoción: marcador somático de Damasio', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 64282, '74a16353c1b9fd676a10494ae032f5f9da989033477cebcba6227ed06cbd85e6', 6),
    ('figuras/prototipo_unificado.png', 'Figura 5 · Diagrama unificado del agente', 'Figura', 'Figuras', 'Las cuatro funciones alrededor de la memoria de trabajo', 130010, '6f453cccbbf7e50f985123e7675d26c23a1c279d2af580533c1c60dcf501580c', 7),
    ('figuras/arbol-comportamiento.png', 'Arbol comportamiento', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 268031, 'b40fef12d0508823e3f294d111b8a0ec6826548e5818588b76f18a5e3d4934ef', 8),
    ('figuras/arquitectura-cognitiva.png', 'Arquitectura cognitiva', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 267208, '4e4d9835c9e9fcf64df3f68bb484af292acb399d435dfd507a5d3def2c95fb29', 9),
    ('figuras/arquitectura-portal.png', 'Arquitectura portal', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 258019, '5c31fe2ac8a20965a4f4a766eae575f0d0ca3dbc427c271517c2a6bf9f67160e', 10),
    ('figuras/carriles-funcion.png', 'Carriles funcion', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 210170, '65c6a2ad6084f7ec15efe50d8f6f3476701c91c07d1bbe1d2d3b1af7f4833e79', 11),
    ('figuras/linea-tiempo-toma.png', 'Linea tiempo toma', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 176018, '1a0325c03c137b89b1f6311504cc314300af38b1b443b2bb4c8b9c15fae77453', 12),
    ('figuras/marcador-somatico.png', 'Marcador somatico', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 225278, 'aee89f4117588942996bbd2420e1a11d960f33e98a27e7bec9ce21b0d3838d36', 13),
    ('figuras/modelo-algoritmo.png', 'Modelo algoritmo', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 385367, '400be9baef489779197fb3e9972b48f95a101dd6851cab7ba2f4cd0541f60f9b', 14),
    ('figuras/modelo-objetos.png', 'Modelo objetos', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 183213, 'fbeacf4d2aa1aa0287020af39daf9536455d8aeda138f136376ab85193c190be', 15),
    ('figuras/secuencia-simulador.png', 'Secuencia simulador', 'Figura', 'Figuras', 'Diagrama · PNG 2x', 183814, '8aef07d6a343ab72a47fd42f72c8226b9cce863467dafd91be84fabd0628b0ee', 16),
    ('figuras/anatomia-marcador.png', 'El marcador somático', 'Figura', 'Figuras', 'Figura isométrica interactiva · PNG 2x', 360957, 'eda972e27dee74b8dc78c7a33134cc1a4c39bda0e713a19535f5eebba6301fd5', 17),
    ('figuras/anatomia-robot.png', 'El robot por dentro', 'Figura', 'Figuras', 'Figura isométrica interactiva · PNG 2x', 357608, '732a6ee4fe67583d6572de2a9083199d51633ad83b1255e834c17eaf5d148fbd', 18);
commit;
