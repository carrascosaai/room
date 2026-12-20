-- Taimo: borrar los grupos compartidos que nadie usa.
--
-- Un grupo «se usa» cada vez que un móvil lo sincroniza (taimo_sync pone
-- updated_at = now()). Si nadie lo ha tocado en p_months meses, se borra con
-- todos sus miembros, gastos y pagos (on delete cascade).
--
-- El plazo lo decide Taimo y tiene que coincidir con la política de privacidad
-- (launch/privacy-policy-*.md, «Grupos compartidos»). Por defecto: 24 meses.
--
-- Solo lo puede ejecutar el servidor (no anon ni authenticated). Se programa una
-- vez al día con pg_cron si la extensión está activada en el proyecto de Supabase
-- (Database → Extensions → pg_cron). Si no lo está, la migración funciona igual
-- y se puede programar luego con el bloque del final.

create or replace function public.taimo_purge_inactive_groups(p_months integer default 24)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  -- Nunca menos de 6 meses: un error de configuración no puede borrar grupos en uso.
  if p_months is null or p_months < 6 then
    raise exception 'plazo demasiado corto: %', p_months using errcode = '22023';
  end if;

  with gone as (
    delete from taimo_groups
    where updated_at < now() - make_interval(months => p_months)
    returning 1
  )
  select count(*) into v_deleted from gone;

  return v_deleted;
end;
$$;

revoke all on function public.taimo_purge_inactive_groups(integer) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.taimo_purge_inactive_groups(integer) from anon, authenticated;
  end if;
end $$;

-- Índice para que el borrado no recorra toda la tabla.
create index if not exists taimo_groups_updated_at_idx on public.taimo_groups (updated_at);

-- Programarlo cada día a las 04:17 (hora del servidor, UTC), si hay pg_cron.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'taimo-purge-inactive-groups';
    perform cron.schedule('taimo-purge-inactive-groups', '17 4 * * *', 'select public.taimo_purge_inactive_groups(24)');
  end if;
end $$;
