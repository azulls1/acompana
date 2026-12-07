-- GENERADO por scripts/preparar_entregables.py — catálogo de entregables
begin;
delete from public."Acompana_entregables";
insert into public."Acompana_entregables" (ruta, nombre, tipo, criterio, detalle, bytes, sha256, orden) values
    ('documento/Actividad2_Grupal_Equipo2073F.docx', 'Documento de la actividad (Word)', 'Documento', 'Entrega', 'Versión de entrega · 5 páginas como máximo · Calibri 12 · interlineado 1,5', 897018, '74e18f5737cf31a807726b8f5d29846c7256cbf79237f1680ab979ca787b03e1', 0),
    ('documento/Actividad2_Grupal_Equipo2073F.pdf', 'Documento de la actividad (PDF)', 'PDF', 'Entrega', 'El mismo documento en PDF, listo para leer', 932530, 'b498c0ca920f5c76fe2e9f500ed6ce6bc7b2654ae1299d6f4174aa12bff00c69', 1),
    ('documento/Actividad2_Grupal_Equipo2073F_Entrega.zip', 'Paquete de entrega', 'Paquete', 'Entrega', 'Documento .docx + .pdf y un LEEME que ubica cada paso del enunciado', 1781454, '490af163ae0ab625d2bc4a4bce6bb91d1dd04fd5105fc43f2164086dbcd7bab3', 2),
    ('figuras/funcion_percepcion.png', 'Figura 1 · Percepción: Marr; Ellis y Young', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 141021, '58508087d26335a85d7754acdd02d43eca40287295ee4a1fe279b01c349b25e3', 3),
    ('figuras/funcion_motora.png', 'Figura 2 · Función motora: control jerárquico con reflejo', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 158887, '978634ab05f97d8124d4fb4a1031cfd6edc900c2ddaee33ba889fd1412a941ac', 4),
    ('figuras/funcion_memoria.png', 'Figura 3 · Memoria: Atkinson y Shiffrin; Baddeley', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 149221, 'd16e3f5f56ce79c028b9facea9971280ebd8c45413819e980d6f85dccda531b6', 5),
    ('figuras/funcion_emocion.png', 'Figura 4 · Emoción: marcador somático de Damasio', 'Figura', 'Figuras', 'Modelo natural arriba y algoritmo del robot abajo', 162255, 'e0d905da77d49783f828efab02ed317dc99b43ffce3d507b718acb63298136b5', 6),
    ('figuras/prototipo_unificado.png', 'Figura 5 · Diagrama unificado del agente', 'Figura', 'Figuras', 'Las cuatro funciones alrededor de la memoria de trabajo', 262423, 'c7f33835ef4483c2c0efbee3c41e985b653bbd5e812ae48fc8245754357bf129', 7),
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
