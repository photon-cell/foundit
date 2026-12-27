alter table public.items
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'items_latitude_bounds_check'
      and conrelid = 'public.items'::regclass
  ) then
    alter table public.items
      add constraint items_latitude_bounds_check
      check (latitude is null or latitude between -90 and 90);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'items_longitude_bounds_check'
      and conrelid = 'public.items'::regclass
  ) then
    alter table public.items
      add constraint items_longitude_bounds_check
      check (longitude is null or longitude between -180 and 180);
  end if;
end;
$$;
