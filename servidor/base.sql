-- Servidor de La Pajarera (Supabase). NO se pega este archivo: se pega servidor/pajarera.sql, que
-- lleva esto más las listas de aves y lugares (herramientas/armar_pajarera.py). Se puede correr de nuevo sin perder datos.
--
-- Reglas que cuida la base, aunque alguien se salte la página:
--   · Solo sube fotos quien fue aprobado, y nada se ve hasta que un admin lo aprueba.
--   · El lugar es un parque de la lista. Si el ave es delicada, solo la región. No hay dónde poner coordenadas.
--   · La fichita lleva fecha y una nota. De las aves delicadas se muestra solo el mes y no hay nota, porque podría decir el lugar.
--   · El correo, la comuna sin aprobar y el código de cada persona solo los ven ella y los admins.

create table if not exists public.aves (id text primary key, nombre text not null, delicada boolean not null);
create table if not exists public.lugares (id text primary key, nombre text not null, region text not null);
create table if not exists public.admins (id uuid primary key references auth.users on delete cascade);

create table if not exists public.fotografos (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 60),
  instagram text not null check (instagram ~ '^[a-z0-9._]{1,30}$'),
  comuna text not null check (char_length(comuna) between 2 and 60),
  sobre text not null default '' check (char_length(sobre) <= 280),
  -- Versión de los términos que aceptó, y cuándo (la fecha la pone el servidor).
  terminos text not null check (terminos ~ '^\d{4}-\d{2}-\d{2}$'),
  acepto_en timestamptz not null default now(),
  -- Lo manda por Instagram para probar que la cuenta es suya.
  codigo text not null default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado'))
);
-- Dos personas pueden decir que tienen la misma cuenta, pero solo una queda aprobada.
create unique index if not exists fotografos_cuenta on public.fotografos (instagram) where estado = 'aprobado';

create table if not exists public.fotos (
  id uuid primary key,
  fotografo uuid not null default auth.uid() references public.fotografos on delete cascade,
  ave text not null references public.aves,
  lugar text references public.lugares,
  region text not null check (region in ('Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso',
    'Metropolitana', 'O''Higgins', 'Maule', 'Ñuble', 'Biobío', 'La Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes')),
  tomada date not null check (tomada >= '1950-01-01'),
  -- Sin enlaces ni nada que parezca una coordenada.
  nota text not null default '' check (char_length(nota) <= 280 and nota !~* 'https?:|www\.|\d[.,]\d{3}|\d\s*°'),
  ancho int not null check (ancho between 1 and 20000),
  alto int not null check (alto between 1 and 20000),
  terminos text not null check (terminos ~ '^\d{4}-\d{2}-\d{2}$'),
  subida_en timestamptz not null default now(),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  motivo text not null default '' check (char_length(motivo) <= 280),
  revisada_en timestamptz
);
create index if not exists fotos_fotografo on public.fotos (fotografo);

create table if not exists public.aleteos (
  foto uuid not null references public.fotos on delete cascade,
  -- Número al azar de cada teléfono o navegador. No es una cuenta ni dice quién es.
  quien uuid not null,
  primary key (foto, quien)
);

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where id = auth.uid())
$$;

create or replace function public.es_fotografo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fotografos where id = auth.uid() and estado = 'aprobado')
$$;

create or replace function public.revisar_lugar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.lugar is not null then
    if (select delicada from public.aves where id = new.ave) then
      raise exception 'Esta ave es delicada: solo se guarda la región';
    end if;
    select region into new.region from public.lugares where id = new.lugar;
  end if;
  if new.nota <> '' and (select delicada from public.aves where id = new.ave) then
    raise exception 'Esta ave es delicada: la foto va sin nota';
  end if;
  -- Un día de margen, porque el reloj del servidor va adelantado respecto de Chile.
  if new.tomada > current_date + 1 then raise exception 'Revisa la fecha: todavía no llega ese día'; end if;
  if tg_op = 'INSERT' and (select count(*) from public.fotos where fotografo = new.fotografo and estado = 'pendiente') >= 20 then
    raise exception 'Ya tienes 20 fotos en revisión';
  end if;
  return new;
end $$;
drop trigger if exists revisar_lugar on public.fotos;
create trigger revisar_lugar before insert or update of ave, lugar, region, tomada, nota on public.fotos
  for each row execute function public.revisar_lugar();

-- Si un ave pasa a ser delicada, sus fotos ya subidas pierden el parque y la nota.
create or replace function public.cuidar_ave() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.delicada then update public.fotos set lugar = null, nota = '' where ave = new.id and (lugar is not null or nota <> ''); end if;
  return new;
end $$;
drop trigger if exists cuidar_ave on public.aves;
create trigger cuidar_ave after update of delicada on public.aves for each row execute function public.cuidar_ave();

create or replace function public.decidir_fotografo(cual uuid, aprobar boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo admins'; end if;
  update public.fotografos set estado = case when aprobar then 'aprobado' else 'rechazado' end where id = cual;
end $$;

create or replace function public.decidir_foto(cual uuid, aprobar boolean, por_que text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo admins'; end if;
  update public.fotos set estado = case when aprobar then 'aprobada' else 'rechazada' end,
    motivo = case when aprobar then '' else por_que end, revisada_en = now() where id = cual;
end $$;

-- Lo único que ve el público.
create or replace view public.galeria as
  select f.id, f.ave, a.nombre as ave_nombre, a.delicada, f.lugar as lugar_id, l.nombre as lugar, f.region,
    case when a.delicada then date_trunc('month', f.tomada)::date else f.tomada end as tomada, f.nota, f.ancho, f.alto,
    f.revisada_en::date as publicada, p.nombre as autor, p.instagram,
    (select count(*) from public.aleteos x where x.foto = f.id)::int as aleteos
  from public.fotos f
  join public.fotografos p on p.id = f.fotografo and p.estado = 'aprobado'
  join public.aves a on a.id = f.ave
  left join public.lugares l on l.id = f.lugar
  where f.estado = 'aprobada';

create or replace view public.perfiles as
  select p.nombre, p.instagram, p.comuna, p.sobre,
    (select count(*) from public.fotos f where f.fotografo = p.id and f.estado = 'aprobada')::int as fotos
  from public.fotografos p where p.estado = 'aprobado';

create or replace function public.aletear(cual uuid, de uuid, si boolean) returns int
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.galeria where id = cual) then raise exception 'Esa foto no está publicada'; end if;
  if si then
    -- Tope por foto: nadie puede llenar la base (y botar La Pajarera) inventando números al azar.
    if (select count(*) from public.aleteos where foto = cual) < 5000 then
      insert into public.aleteos values (cual, de) on conflict do nothing;
    end if;
  else delete from public.aleteos where foto = cual and quien = de; end if;
  return (select count(*) from public.aleteos where foto = cual);
end $$;

-- Permisos: se quita todo y se da solo lo necesario.
alter table public.aves enable row level security;
alter table public.lugares enable row level security;
alter table public.admins enable row level security;
alter table public.fotografos enable row level security;
alter table public.fotos enable row level security;
alter table public.aleteos enable row level security;
revoke all on public.aves, public.lugares, public.admins, public.fotografos, public.fotos, public.aleteos,
  public.galeria, public.perfiles from anon, authenticated;
revoke execute on function public.es_admin(), public.es_fotografo(), public.revisar_lugar(), public.cuidar_ave(),
  public.decidir_fotografo(uuid, boolean), public.decidir_foto(uuid, boolean, text), public.aletear(uuid, uuid, boolean)
  from public, anon, authenticated;

grant select on public.aves, public.lugares, public.galeria, public.perfiles to anon, authenticated;
grant select, delete on public.fotos to authenticated;
grant insert (id, ave, lugar, region, tomada, nota, ancho, alto, terminos) on public.fotos to authenticated;
grant select on public.fotografos to authenticated;
grant insert (nombre, instagram, comuna, sobre, terminos) on public.fotografos to authenticated;
grant execute on function public.aletear(uuid, uuid, boolean) to anon, authenticated;
grant execute on function public.es_admin(), public.es_fotografo(), public.decidir_fotografo(uuid, boolean),
  public.decidir_foto(uuid, boolean, text) to authenticated;

drop policy if exists ver on public.aves;
create policy ver on public.aves for select using (true);
drop policy if exists ver on public.lugares;
create policy ver on public.lugares for select using (true);
drop policy if exists ver on public.fotografos;
create policy ver on public.fotografos for select to authenticated using (id = (select auth.uid()) or (select public.es_admin()));
drop policy if exists postular on public.fotografos;
create policy postular on public.fotografos for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists ver on public.fotos;
create policy ver on public.fotos for select to authenticated using (fotografo = (select auth.uid()) or (select public.es_admin()));
drop policy if exists subir on public.fotos;
create policy subir on public.fotos for insert to authenticated
  with check (fotografo = (select auth.uid()) and (select public.es_fotografo()));
drop policy if exists retirar on public.fotos;
create policy retirar on public.fotos for delete to authenticated using (fotografo = (select auth.uid()) or (select public.es_admin()));

-- Archivos. «revision» es privado: {persona}/{foto}/grande.jpg y chica.jpg. Al aprobar, el panel del admin
-- los vuelve a limpiar de metadatos y los copia a «pajarera», que es público: {foto}/grande.jpg y chica.jpg.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('revision', 'revision', false, 12582912, '{image/jpeg}'), ('pajarera', 'pajarera', true, 12582912, '{image/jpeg}')
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.es_mi_foto(archivo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fotos where id::text = split_part(archivo, '/', 1) and fotografo = auth.uid())
$$;
revoke execute on function public.es_mi_foto(text) from public, anon;
grant execute on function public.es_mi_foto(text) to authenticated;

-- Tope de archivos esperando revisión por persona: 20 fotos de 2 archivos, y un margen por subidas cortadas.
create or replace function public.cabe_otro_archivo() returns boolean
language sql volatile security definer set search_path = '' as $$
  select count(*) < 44 from storage.objects where bucket_id = 'revision' and name like auth.uid()::text || '/%'
$$;
revoke execute on function public.cabe_otro_archivo() from public, anon;
grant execute on function public.cabe_otro_archivo() to authenticated;

drop policy if exists pajarera_admin on storage.objects;
create policy pajarera_admin on storage.objects for all to authenticated
  using (bucket_id in ('revision', 'pajarera') and (select public.es_admin()))
  with check (bucket_id in ('revision', 'pajarera') and (select public.es_admin()));
drop policy if exists revision_subir on storage.objects;
create policy revision_subir on storage.objects for insert to authenticated with check (
  bucket_id = 'revision' and (select public.es_fotografo()) and public.cabe_otro_archivo()
  and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}/(grande|chica)\.jpg$'));
drop policy if exists revision_ver on storage.objects;
create policy revision_ver on storage.objects for select to authenticated
  using (bucket_id = 'revision' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists revision_borrar on storage.objects;
create policy revision_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'revision' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists pajarera_ver on storage.objects;
create policy pajarera_ver on storage.objects for select to authenticated
  using (bucket_id = 'pajarera' and public.es_mi_foto(name));
drop policy if exists pajarera_borrar on storage.objects;
create policy pajarera_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'pajarera' and public.es_mi_foto(name));
