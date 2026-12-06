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
    ('figuras/prototipo_unificado.png', 'Figura 5 · Diagrama unificado del agente', 'Figura', 'Figuras', 'Las cuatro funciones alrededor de la memoria de trabajo', 130010, '6f453cccbbf7e50f985123e7675d26c23a1c279d2af580533c1c60dcf501580c', 7);
commit;
