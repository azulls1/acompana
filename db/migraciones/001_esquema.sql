-- ════════════════════════════════════════════════════════════════════════════
-- Acompaña — esquema (Supabase maestría, esquema public)
-- Nomenclatura: "Acompana_<tabla>" (identificadores entre comillas dobles).
-- Idempotente: se puede volver a correr sin perder datos.
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- Contenido académico (una fila): todos los textos de fuente/contenido.py, tal como se entregaron.
create table if not exists public."Acompana_contenido" (
    id              text primary key check (id = 'actividad2grupal'),
    datos           jsonb not null,
    actualizado_en  timestamptz not null default now()
);

-- Entrenamientos del marcador somático pedidos desde el portal (los ejecuta el worker de Celery).
-- El simulador interactivo NO guarda nada: la memoria del robot vive en el navegador.
create table if not exists public."Acompana_entrenamientos" (
    id             uuid primary key default gen_random_uuid(),
    task_id        text,
    estado         text not null default 'pendiente' check (estado in ('pendiente', 'completada', 'error')),
    parametros     jsonb not null,
    resultado      jsonb,
    error          text,
    duracion_ms    int,
    creado_en      timestamptz not null default now(),
    completado_en  timestamptz
);
create index if not exists "Acompana_entrenamientos_creado" on public."Acompana_entrenamientos" (creado_en desc);

-- Catálogo de archivos entregables (lo llena scripts/preparar_entregables.py en cada despliegue)
create table if not exists public."Acompana_entregables" (
    ruta      text primary key,
    nombre    text not null,
    tipo      text not null,
    criterio  text not null,
    detalle   text not null default '',
    bytes     bigint not null,
    sha256    text not null check (length(sha256) = 64),
    orden     smallint not null default 0
);

create table if not exists public."Acompana_paquetes" (
    id             uuid primary key default gen_random_uuid(),
    task_id        text,
    estado         text not null default 'pendiente' check (estado in ('pendiente', 'completada', 'error')),
    archivo        text,
    n_archivos     int,
    bytes          bigint,
    sha256         text,
    error          text,
    creado_en      timestamptz not null default now(),
    completado_en  timestamptz
);

-- Un solo paquete pendiente a la vez: la reserva es atómica (INSERT ... ON CONFLICT DO NOTHING) y no depende de
-- consultar y luego insertar. Si una instalación vieja tiene varios pendientes, se cierran todos menos el más reciente.
update public."Acompana_paquetes" set estado = 'error', error = 'Reemplazado: solo puede haber un paquete pendiente', completado_en = now()
 where estado = 'pendiente'
   and id <> (select id from public."Acompana_paquetes" where estado = 'pendiente' order by creado_en desc limit 1);
create unique index if not exists "Acompana_paquetes_un_pendiente" on public."Acompana_paquetes" ((true)) where estado = 'pendiente';

-- Seguridad en la MISMA transacción que crea las tablas: Supabase abre las tablas nuevas de public a anon y
-- authenticated, así que no puede haber un instante (ni una falla posterior) en que queden con esos privilegios.
-- Sin políticas ni permisos para acompana_app aquí: lo concede 002_seguridad.sql (que reaplica todo esto).
alter table public."Acompana_contenido"     enable row level security;
alter table public."Acompana_contenido"     force row level security;
revoke all on public."Acompana_contenido"     from anon, authenticated;
alter table public."Acompana_entrenamientos" enable row level security;
alter table public."Acompana_entrenamientos" force row level security;
revoke all on public."Acompana_entrenamientos" from anon, authenticated;
alter table public."Acompana_entregables"   enable row level security;
alter table public."Acompana_entregables"   force row level security;
revoke all on public."Acompana_entregables"   from anon, authenticated;
alter table public."Acompana_paquetes"      enable row level security;
alter table public."Acompana_paquetes"      force row level security;
revoke all on public."Acompana_paquetes"      from anon, authenticated;

commit;
