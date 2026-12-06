-- ════════════════════════════════════════════════════════════════════════════
-- Acompana · seguridad. Idempotente; toda migración que cree tablas debe terminar reaplicando este archivo
-- (los privilegios por defecto del esquema public de Supabase abren las tablas nuevas a anon/authenticated).
-- 1) Rol propio de la aplicación (la contraseña se pasa con -v app_password=…)
-- 2) anon/authenticated no leen nada: se revocan tablas y secuencias, RLS forzado en todas.
-- 3) Una sola política, para acompana_app.
-- 4) Sin privilegios para PUBLIC, service_role (si existe) ni ningún otro rol que no sea el dueño, un superusuario o
--    acompana_app: se revocan los que haya en cada tabla y secuencia `Acompana_*` (no se asumen, se leen del catálogo).
-- 5) Límites del rol de la aplicación: conexiones, tiempo por sentencia, tiempo ocioso dentro de una transacción y espera
--    de bloqueos. Un descontrol de la app no puede agotar la base compartida con otros proyectos.
-- Uso: psql -v app_password="'…'" -f 002_seguridad.sql
-- ════════════════════════════════════════════════════════════════════════════
begin;

do $$
begin
    if not exists (select 1 from pg_roles where rolname = 'acompana_app') then
        create role acompana_app login;
    end if;
end $$;
alter role acompana_app with login password :app_password;
alter role acompana_app set search_path = public;
-- 2 procesos de la API + 2 del worker, con pool de hasta 5 conexiones cada uno = 20 como máximo, más holgura
alter role acompana_app connection limit 25;
alter role acompana_app set statement_timeout = '15s';
alter role acompana_app set idle_in_transaction_session_timeout = '30s';
alter role acompana_app set lock_timeout = '5s';
-- el rol no es superusuario ni salta la RLS ni crea nada
alter role acompana_app nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
revoke create on schema public from acompana_app;
grant usage on schema public to acompana_app;

do $$
declare
    t text;
    s text;
    r text;
begin
    for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'Acompana\_%' loop
        execute format('revoke all on public.%I from public', t);
        execute format('revoke all on public.%I from anon, authenticated', t);
        if exists (select 1 from pg_roles where rolname = 'service_role') then
            execute format('revoke all on public.%I from service_role', t);
        end if;
        -- cualquier otro rol con privilegios que no sea el dueño, un superusuario o la propia app
        for r in
            select distinct pg_get_userbyid(a.grantee)
              from pg_class c cross join lateral aclexplode(c.relacl) a
             where c.relnamespace = 'public'::regnamespace and c.relname = t and a.grantee <> 0
               and a.grantee <> c.relowner
               and pg_get_userbyid(a.grantee) <> 'acompana_app'
               and not exists (select 1 from pg_roles x where x.oid = a.grantee and x.rolsuper)
        loop
            execute format('revoke all on public.%I from %I', t, r);
        end loop;
        execute format('alter table public.%I enable row level security', t);
        execute format('alter table public.%I force row level security', t);
        execute format('grant select, insert, update, delete on public.%I to acompana_app', t);
        execute format('drop policy if exists "Acompana_app_todo" on public.%I', t);
        execute format('create policy "Acompana_app_todo" on public.%I for all to acompana_app using (true) with check (true)', t);
    end loop;
    for s in select sequencename from pg_sequences where schemaname = 'public' and sequencename like 'Acompana\_%' loop
        execute format('revoke all on sequence public.%I from public', s);
        execute format('revoke all on sequence public.%I from anon, authenticated', s);
        if exists (select 1 from pg_roles where rolname = 'service_role') then
            execute format('revoke all on sequence public.%I from service_role', s);
        end if;
        execute format('grant usage, select on sequence public.%I to acompana_app', s);
    end loop;
end $$;

commit;
