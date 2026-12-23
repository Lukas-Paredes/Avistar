-- La Pajarera de Avistar. Generado por herramientas/armar_pajarera.py: no se edita a mano.
-- Se pega completo en Supabase > SQL Editor y se aprieta Run. Pasos: docs/PAJARERA.md.
begin;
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

insert into public.aves values
('accipiter-chilensis', 'Peuquito', false),
('actitis-macularius', 'Playero manchado', false),
('aeronautes-andecolus', 'Vencejo chico', false),
('agelasticus-thilius', 'Trile', false),
('agriornis-andicola', 'Mero de la puna', true),
('agriornis-lividus', 'Mero grande', false),
('agriornis-micropterus', 'Mero de Tarapacá', false),
('agriornis-montanus', 'Mero gaucho', false),
('anairetes-fernandezianus', 'Cachudito de Juan Fernández', true),
('anairetes-flavirostris', 'Cachudito del norte', false),
('anairetes-parulus', 'Cachudito común', false),
('anairetes-reguloides', 'Cachudito de cresta blanca', true),
('anas-bahamensis', 'Pato gargantillo', false),
('anas-flavirostris', 'Pato jergón chico', false),
('anas-georgica', 'Pato jergón grande', false),
('anous-albivitta', 'Gaviotín de San Ambrosio', false),
('anous-stolidus', 'Gaviotín de San Félix', true),
('anthus-correndera', 'Bailarín chico común', false),
('anthus-hellmayri', 'Bailarín chico pálido', false),
('anthus-peruvianus', 'Bailarín chico peruano', false),
('aphrastura-masafuerae', 'Rayadito de Más Afuera', true),
('aphrastura-spinicauda', 'Rayadito', false),
('aptenodytes-forsteri', 'Pingüino emperador', true),
('aptenodytes-patagonicus', 'Pingüino rey', true),
('ardea-alba', 'Garza grande', false),
('ardea-cocoi', 'Garza cuca', false),
('arenaria-interpres', 'Playero vuelvepiedras', false),
('asio-flammeus', 'Nuco', false),
('asthenes-anthoides', 'Canastero del sur', false),
('asthenes-dorbignyi', 'Canastero del norte', false),
('asthenes-humicola', 'Canastero chileno', false),
('asthenes-modesta', 'Canastero chico', false),
('asthenes-pudibunda', 'Canastero de las quebradas', false),
('asthenes-pyrrholeuca', 'Canastero de cola larga', false),
('athene-cunicularia', 'Pequén', false),
('attagis-gayi', 'Perdicita cordillerana', false),
('attagis-malouinus', 'Perdicita austral', false),
('bartramia-longicauda', 'Batitú', false),
('bubo-magellanicus', 'Tucúquere', false),
('bubulcus-ibis', 'Garza bueyera', false),
('burhinus-superciliaris', 'Chorlo cabezón', true),
('buteo-albigula', 'Aguilucho chico', false),
('buteo-polyosoma', 'Aguilucho común', true),
('buteo-ventralis', 'Aguilucho de cola rojiza', true),
('butorides-striata', 'Garcita azulada', false),
('calidris-alba', 'Playero blanco', false),
('calidris-bairdii', 'Playero de Baird', false),
('calidris-canutus', 'Playero ártico', true),
('calidris-fuscicollis', 'Playero de lomo blanco', true),
('calidris-himantopus', 'Playero de patas largas', false),
('calidris-mauri', 'Playero occidental', false),
('calidris-melanotos', 'Playero pectoral', false),
('calidris-minutilla', 'Playero enano', false),
('calidris-pusilla', 'Playero semipalmado', false),
('calidris-subruficollis', 'Playero canela', true),
('calidris-virgata', 'Playero de las rompientes', false),
('callipepla-californica', 'Codorniz', false),
('campephilus-magellanicus', 'Carpintero negro', false),
('caracara-plancus', 'Traro', false),
('catamenia-analis', 'Semillero', false),
('cathartes-aura', 'Jote de cabeza colorada', false),
('chaetura-pelagica', 'Vencejo de chimenea', true),
('charadrius-alticola', 'Chorlo de la puna', false),
('charadrius-collaris', 'Chorlo de collar', false),
('charadrius-falklandicus', 'Chorlo de doble collar', true),
('charadrius-modestus', 'Chorlo chileno', false),
('charadrius-nivosus', 'Chorlo nevado', true),
('charadrius-semipalmatus', 'Chorlo semipalmado', false),
('charadrius-vociferus', 'Chorlo gritón', false),
('chilia-melanura', 'Chiricoca', false),
('chionis-albus', 'Paloma antártica', false),
('chlidonias-niger', 'Gaviotín negro', false),
('chloephaga-hybrida', 'Caranca', true),
('chloephaga-melanoptera', 'Piuquén', true),
('chloephaga-picta', 'Caiquén', true),
('chloephaga-poliocephala', 'Canquén común', false),
('chloephaga-rubidiceps', 'Canquén colorado', true),
('chroicocephalus-cirrocephalus', 'Gaviota de capucho gris', false),
('chroicocephalus-maculipennis', 'Gaviota cáhuil', false),
('chroicocephalus-serranus', 'Gaviota andina', false),
('cinclodes-antarcticus', 'Churrete austral', false),
('cinclodes-atacamensis', 'Churrete de alas blancas', false),
('cinclodes-fuscus', 'Churrete acanelado', false),
('cinclodes-nigrofumosus', 'Churrete costero', false),
('cinclodes-oustaleti', 'Churrete chico', true),
('cinclodes-patagonicus', 'Churrete patagónico', false),
('circus-buffoni', 'Vari huevetero', false),
('circus-cinereus', 'Vari ceniciento', false),
('cistothorus-platensis', 'Chercán de las vegas', false),
('colaptes-pitius', 'Pitío austral', false),
('colaptes-rupicola', 'Pitío del norte', false),
('colibri-coruscans', 'Picaflor azul', false),
('colorhamphus-parvirostris', 'Viudita', false),
('columba-livia', 'Paloma doméstica', false),
('columbina-cruziana', 'Tortolita quiguagua', false),
('columbina-picui', 'Tortolita cuyana', false),
('conirostrum-binghami', 'Comesebo gigante', false),
('conirostrum-cinereum', 'Comesebo chico', false),
('conirostrum-tamarugense', 'Comesebo de los tamarugales', true),
('coragyps-atratus', 'Jote de cabeza negra', false),
('coscoroba-coscoroba', 'Cisne coscoroba', false),
('creagrus-furcatus', 'Gaviota de las Galápagos', false),
('crotophaga-sulcirostris', 'Matacaballos', false),
('curaeus-curaeus', 'Tordo', false),
('cyanoliseus-patagonus', 'Tricahue', true),
('cygnus-melancoryphus', 'Cisne de cuello negro', false),
('daption-capense', 'Petrel damero', false),
('dendrocygna-autumnalis', 'Pato silbón de ala blanca', false),
('dendrocygna-bicolor', 'Pato silbón colorado', false),
('dendrocygna-viduata', 'Pato silbón pampa', false),
('diglossa-brunneiventris', 'Comesebo negro', false),
('diomedea-antipodensis', 'Albatros de las antípodas', true),
('diomedea-epomophora', 'Albatros real del sur', true),
('diomedea-exulans', 'Albatros errante', true),
('diomedea-sanfordi', 'Albatros real del norte', true),
('diuca-diuca', 'Diuca común', false),
('egretta-caerulea', 'Garza azul', false),
('egretta-thula', 'Garza chica', false),
('egretta-tricolor', 'Garza tricolor', false),
('elaenia-albiceps', 'Fío-fío', false),
('elanus-leucurus', 'Bailarín', false),
('enicognathus-ferrugineus', 'Cachaña', false),
('enicognathus-leptorhynchus', 'Choroy', false),
('eremobius-phoenicurus', 'Patagón', false),
('eudromia-elegans', 'Perdiz copetona o Martineta', true),
('eudyptes-chrysocome', 'Pingüino penacho amarillo del sur', true),
('eudyptes-chrysolophus', 'Pingüino macaroni', true),
('eudyptula-minor', 'Pingüino azul', false),
('eugralla-paradoxa', 'Churrín de la Mocha', false),
('eulidia-yarrellii', 'Picaflor de Arica', true),
('falco-femoralis', 'Halcón perdiguero', false),
('falco-peregrinus', 'Halcón peregrino', false),
('falco-sparverius', 'Cernícalo', false),
('fregata-magnificens', 'Ave fragata magnífica', false),
('fregata-minor', 'Ave fragata grande', true),
('fregetta-grallaria', 'Golondrina de mar de vientre blanco', true),
('fregetta-tropica', 'Golondrina de mar de vientre negro', false),
('fulica-ardesiaca', 'Tagua andina', false),
('fulica-armillata', 'Tagua común', false),
('fulica-cornuta', 'Tagua cornuda', false),
('fulica-gigantea', 'Tagua gigante', false),
('fulica-leucoptera', 'Tagua chica', false),
('fulica-rufifrons', 'Tagua de frente roja', false),
('fulmarus-glacialoides', 'Petrel plateado', false),
('gallinago-andina', 'Becacina de la puna', false),
('gallinago-magellanica', 'Becacina', false),
('gallinago-stricklandii', 'Becacina grande', false),
('gallinula-chloropus', 'Tagüita del norte', false),
('gallinula-melanops', 'Tagüita común', false),
('gelochelidon-nilotica', 'Gaviotín de pico negro', false),
('geositta-antarctica', 'Minero austral', false),
('geositta-cunicularia', 'Minero común', false),
('geositta-isabellina', 'Minero grande', false),
('geositta-maritima', 'Minero chico', false),
('geositta-punensis', 'Minero de la puna', false),
('geositta-rufipennis', 'Minero cordillerano', false),
('geospizopsis-plebejus', 'Plebeyo', false),
('geospizopsis-unicolor', 'Pájaro plomo', false),
('geranoaetus-melanoleucus', 'Águila', false),
('glaucidium-nana', 'Chuncho austral', false),
('glaucidium-peruanum', 'Chuncho del norte', false),
('guira-guira', 'Pirincho', false),
('haematopus-ater', 'Pilpilén negro', false),
('haematopus-leucopodus', 'Pilpilén austral', false),
('haematopus-palliatus', 'Pilpilén', false),
('halobaena-caerulea', 'Petrel azulado', false),
('haplochelidon-andecola', 'Golondrina de los riscos', false),
('heteronetta-atricapilla', 'Pato rinconero', false),
('himantopus-melanurus', 'Perrito', false),
('hirundinea-ferruginea', 'Birro', false),
('hirundo-rustica', 'Golondrina bermeja', false),
('hymenops-perspicillatus', 'Run-run', false),
('idiopsar-dorsalis', 'Cometocino de dorso castaño', false),
('idiopsar-erythronotus', 'Cometocino de Arica', false),
('idiopsar-speculifer', 'Diuca de alas blancas', false),
('ixobrychus-involucris', 'Huairavillo', false),
('larosterna-inca', 'Gaviotín monja', false),
('larus-belcheri', 'Gaviota peruana', false),
('larus-dominicanus', 'Gaviota dominicana', false),
('laterallus-jamaicensis', 'Pidencito', true),
('leptasthenura-aegithaloides', 'Tijeral común', false),
('leptasthenura-striata', 'Tijeral listado', false),
('lessonia-oreas', 'Colegial del norte', false),
('lessonia-rufa', 'Colegial austral', false),
('leucocarbo-atriceps', 'Cormorán imperial', false),
('leucocarbo-bougainvilliorum', 'Guanay', false),
('leucophaeus-atricilla', 'Gaviota reidora', false),
('leucophaeus-modestus', 'Gaviota garuma', true),
('leucophaeus-pipixcan', 'Gaviota de Franklin', false),
('leucophaeus-scoresbii', 'Gaviota austral', false),
('limnodromus-griseus', 'Becacina chica', true),
('limosa-fedoa', 'Zarapito moteado', true),
('limosa-haemastica', 'Zarapito de pico recto', true),
('lophonetta-specularioides', 'Pato juarjual', false),
('macronectes-giganteus', 'Petrel gigante antártico', true),
('macronectes-halli', 'Petrel gigante subantártico', false),
('mareca-sibilatrix', 'Pato real', false),
('megaceryle-torquata', 'Martín pescador', false),
('megarynchus-pitangua', 'Pintaguá', false),
('melanodera-melanodera', 'Yal austral', false),
('melanodera-xanthogramma', 'Yal cordillerano', false),
('merganetta-armata', 'Pato cortacorrientes', false),
('metriopelia-aymara', 'Tortolita de la puna', false),
('metriopelia-ceciliae', 'Tortolita boliviana', false),
('metriopelia-melanoptera', 'Tórtola cordillerana', false),
('milvago-chimango', 'Tiuque', false),
('mimus-patagonicus', 'Tenca patagónica', false),
('mimus-thenca', 'Tenca chilena', false),
('mimus-triurus', 'Tenca de alas blancas', false),
('molothrus-bonariensis', 'Mirlo común', false),
('molothrus-rufoaxillaris', 'Mirlo de pico corto', false),
('muscisaxicola-albifrons', 'Dormilona gigante', false),
('muscisaxicola-albilora', 'Dormilona de ceja blanca', false),
('muscisaxicola-capistratus', 'Dormilona rufa', false),
('muscisaxicola-cinereus', 'Dormilona cenicienta', false),
('muscisaxicola-flavinucha', 'Dormila fraile', false),
('muscisaxicola-frontalis', 'Dormilona de frente negra', false),
('muscisaxicola-juninensis', 'Dormilona de la puna', false),
('muscisaxicola-maclovianus', 'Dormilona tontita', false),
('muscisaxicola-maculirostris', 'Dormilona chica', false),
('muscisaxicola-rufivertex', 'Dormilona de nuca roijza', false),
('myiophobus-fasciatus', 'Cazamoscas pico chato', false),
('myiopsitta-monachus', 'Cotorra', false),
('neoxolmis-rufiventris', 'Cazamoscas chocolate', false),
('nesofregetta-fuliginosa', 'Golondrina de mar de garganta blanca', true),
('netta-peposaca', 'Pato negro', false),
('nothoprocta-ornata', 'Perdiz cordillerana', false),
('nothoprocta-pentlandii', 'Perdiz andina', false),
('nothoprocta-perdicaria', 'Perdiz chilena', false),
('notiochelidon-cyanoleuca', 'Golondrina de dorso negro', false),
('numenius-borealis', 'Zarapito boreal', true),
('numenius-phaeopus', 'Zarapito común', false),
('numenius-tahitiensis', 'Zarapito polinésico', false),
('nyctanassa-violacea', 'Huairavo de corona amarilla', false),
('nycticorax-nycticorax', 'Huairavo común', false),
('nycticryphes-semicollaris', 'Becacina pintada', true),
('oceanites-gracilis', 'Golondrina de mar chica', false),
('oceanites-oceanicus', 'Golondrina de mar de Wilson', false),
('oceanites-pincoyae', 'Golondrina de mar Pincoya', false),
('oceanodroma-hornbyi', 'Golondrina de mar de collar', true),
('oceanodroma-markhami', 'Golondrina de mar negra', true),
('oceanodroma-tethys', 'Golondrina de mar peruana', true),
('ochthoeca-leucophrys', 'Pitajo gris', false),
('ochthoeca-oenanthoides', 'Pitajo rojizo', false),
('onychoprion-fuscatus', 'Gaviotín apizarrado', false),
('oreopholus-ruficollis', 'Chorlo de campo', false),
('oreotrochilus-estella', 'Picaflor de la puna', false),
('oreotrochilus-leucopleurus', 'Picaflor cordillerano', false),
('oxyura-ferruginea', 'Pato rana de pico ancho', false),
('oxyura-vittata', 'Pato rana de pico delgado', false),
('pachyptila-belcheri', 'Petrel-paloma de pico delgado', false),
('pachyptila-desolata', 'Petrel-paloma antártico', false),
('pandion-haliaetus', 'Aguila pescadora', false),
('parabuteo-unicinctus', 'Peuco', false),
('pardirallus-sanguinolentus', 'Pidén común', false),
('passer-domesticus', 'Gorrión', false),
('patagioenas-araucana', 'Torcaza', false),
('patagioenas-maculosa', 'Paloma manchada', false),
('patagioenas-picazuro', 'Paloma picazuró', false),
('patagona-gigas', 'Picaflor gigante del sur', false),
('pelagodroma-marina', 'Golondrina de mar de cara blanca', false),
('pelecanoides-garnotii', 'Yunco', true),
('pelecanoides-magellani', 'Yunco de Magallanes', false),
('pelecanoides-urinatrix', 'Yunco de los canales', false),
('pelecanus-occidentalis', 'Pelícano pardo', false),
('pelecanus-thagus', 'Pelícano peruano', false),
('petrochelidon-pyrrhonota', 'Golondrina grande', false),
('phaethon-aethereus', 'Ave del trópico de pico rojo', false),
('phaethon-lepturus', 'Ave del trópico de cola blanca', false),
('phaethon-rubricauda', 'Ave del trópico de cola roja', true),
('phalacrocorax-brasilianus', 'Yeco', false),
('phalacrocorax-gaimardi', 'Lile', false),
('phalacrocorax-magellanicus', 'Cormorán de las rocas', false),
('phalaropus-fulicarius', 'Pollito de mar rojizo', false),
('phalaropus-lobatus', 'Pollito de mar boreal', false),
('phalaropus-tricolor', 'Pollito de mar tricolor', false),
('phalcoboenus-megalopterus', 'Carancho cordillerano', false),
('phasianus-colchicus', 'Faisán de collar', false),
('phegornis-mitchellii', 'Chorlito cordillerano', false),
('phleocryptes-melanops', 'Trabajador', false),
('phoebastria-irrorata', 'Albatros de las Galápagos', true),
('phoebetria-fusca', 'Albatros oscuro', true),
('phoebetria-palpebrata', 'Albatros de manto claro', true),
('phoenicoparrus-andinus', 'Flamenco andino', true),
('phoenicoparrus-jamesi', 'Parina chica', true),
('phoenicopterus-chilensis', 'Flamenco chileno', false),
('phrygilus-atriceps', 'Cometocino del norte', false),
('phrygilus-gayi', 'Cometocino de Gay', false),
('phrygilus-patagonicus', 'Cometocino patagónico', false),
('phytotoma-rara', 'Rara', false),
('phytotoma-rutila', 'Cortarramas', false),
('pitangus-sulphuratus', 'Benteveo', false),
('platalea-ajaja', 'Espátula', false),
('plegadis-chihi', 'Cuervo de pantano', false),
('plegadis-ridgwayi', 'Cuervo de pantano de la puna', false),
('pluvialis-dominica', 'Chorlo dorado', false),
('pluvialis-squatarola', 'Chorlo ártico', true),
('pluvianellus-socialis', 'Chorlo de Magallanes', true),
('podiceps-gallardoi', 'Pimpollo tobiano', true),
('podiceps-major', 'Huala', false),
('podiceps-occipitalis', 'Blanquillo', false),
('podilymbus-podiceps', 'Picurio', false),
('polioxolmis-rufipennis', 'Birro gris', false),
('porphyrio-martinica', 'Tagüita purpúrea', false),
('porphyrospiza-alaudina', 'Platero', false),
('porzana-spiloptera', 'Burrito negruzco', true),
('procellaria-aequinoctialis', 'Petrel de barba blanca', true),
('procellaria-cinerea', 'Petrel gris', false),
('procellaria-westlandica', 'Petrel de Westland', true),
('progne-murphyi', 'Golondrina peruana', false),
('progne-tapera', 'Golondrina parda', false),
('pseudocolopteryx-citreola', 'Pájaro amarillo', false),
('psilopsiagon-aurifrons', 'Perico cordillerano', false),
('pterodroma-alba', 'Petrel de Fénix', true),
('pterodroma-atrata', 'Petrel de Henderson', true),
('pterodroma-cookii', 'Fardela de Cook', true),
('pterodroma-defilippiana', 'Fardela blanca de Más a Tierra', true),
('pterodroma-externa', 'Fardela blanca de Juan Fernández', true),
('pterodroma-heraldica', 'Petrel de Herald', false),
('pterodroma-lessonii', 'Petrel de frente blanca', false),
('pterodroma-leucoptera', 'Petrel de Gould', true),
('pterodroma-longirostris', 'Fardela de Más Afuera', true),
('pterodroma-mollis', 'Petrel de collar gris', false),
('pterodroma-neglecta', 'Fardela negra de Juan Fernández', true),
('pterodroma-nigripennis', 'Petrel de alas negras', false),
('pterodroma-ultima', 'Petrel de Murphy', false),
('pteroptochos-castaneus', 'Hued-hued castaño', false),
('pteroptochos-megapodius', 'Turca', false),
('pteroptochos-tarnii', 'Hued hued', false),
('puffinus-assimilis', 'Fardela chica', false),
('puffinus-bulleri', 'Fardela de dorso gris', false),
('puffinus-creatopus', 'Fardela blanca', true),
('puffinus-gravis', 'Fardela capirotada', false),
('puffinus-griseus', 'Fardela negra', false),
('puffinus-nativitatis', 'Fardela de Pascua', true),
('puffinus-puffinus', 'Fardela atlántica', false),
('pygarrhichas-albogularis', 'Comesebo grande', false),
('pygoscelis-adeliae', 'Pingüino de Adelia', true),
('pygoscelis-antarcticus', 'Pingüino de barbijo', false),
('pygoscelis-papua', 'Papúa', false),
('pyrocephalus-rubinus', 'Saca-tu-real', false),
('quiscalus-mexicanus', 'Zanate mexicano', false),
('rallus-antarcticus', 'Pidén austral', true),
('rauenia-bonariensis', 'Naranjero', false),
('recurvirostra-andina', 'Caití', true),
('rhea-pennata', 'Ñandú', true),
('rhodopis-vesper', 'Picaflor del norte', false),
('rhopospina-fruticeti', 'Yal común', false),
('riparia-riparia', 'Golondrina barranquera', false),
('rollandia-rolland', 'Pimpollo común', false),
('rynchops-niger', 'Rayador', false),
('saltator-aurantiirostris', 'Pepitero', false),
('scelorchilus-albicollis', 'Tapaculo', false),
('scelorchilus-rubecula', 'Chucao', false),
('scytalopus-fuscus', 'Churrín del norte', false),
('scytalopus-magellanicus', 'Churrín del sur', false),
('sephanoides-fernandensis', 'Picaflor de Juan Fernández', true),
('sephanoides-sephaniodes', 'Picaflor chico', false),
('sicalis-auriventris', 'Chirihue dorado', false),
('sicalis-flaveola', 'Chirihue azafrán', false),
('sicalis-lebruni', 'Chirihue austral', false),
('sicalis-lutea', 'Chirihue puneño', false),
('sicalis-luteola', 'Chirihue común', false),
('sicalis-olivascens', 'Chirihue verdoso', false),
('sicalis-raimondii', 'Chirihue de Raimondi', false),
('sicalis-uropigyalis', 'Chirihue cordillerano', false),
('spatula-cyanoptera', 'Pato colorado', false),
('spatula-discors', 'Pato de alas azules', false),
('spatula-platalea', 'Pato cuchara', false),
('spatula-puna', 'Pato puna', false),
('spatula-versicolor', 'Pato capuchino', false),
('speculanas-specularis', 'Pato anteojillo', false),
('spheniscus-humboldti', 'Pingüino de Humboldt', true),
('spheniscus-magellanicus', 'Pingüino de Magallanes', false),
('spinus-atratus', 'Jilguero negro', false),
('spinus-barbatus', 'Jilguero austral', false),
('spinus-crassirostris', 'Jilguero grande', false),
('spinus-magellanicus', 'Jilguero peruano', false),
('spinus-uropygialis', 'Jilguero cordillerano', false),
('sporophila-telasco', 'Corbatita del norte', false),
('stercorarius-antarcticus', 'Salteador pardo', false),
('stercorarius-chilensis', 'Salteador chileno', false),
('stercorarius-longicaudus', 'Salteador de cola larga', false),
('stercorarius-maccormicki', 'Salteador polar', false),
('stercorarius-parasiticus', 'Salteador chico', false),
('stercorarius-pomarinus', 'Salteador pomarino', false),
('sterna-hirundinacea', 'Gaviotín sudamericano', false),
('sterna-hirundo', 'Gaviotín boreal', false),
('sterna-paradisaea', 'Gaviotín ártico', false),
('sterna-trudeaui', 'Gaviotín piquerito', false),
('sternula-antillarum', 'Gaviotín chico boreal', false),
('sternula-lorata', 'Gaviotín chico', true),
('streptoprocne-zonaris', 'Vencejo de collar', false),
('strix-rufipes', 'Concón', false),
('sturnella-bellicosa', 'Loica peruana', false),
('sturnella-loyca', 'Loica común', false),
('sula-dactylatra', 'Piquero blanco Ins', false),
('sula-granti', 'Piquero de Nazca', false),
('sula-nebouxii', 'Piquero de patas azules', false),
('sula-sula', 'Piquero de patas rojas', false),
('sula-variegata', 'Piquero', false),
('sylviorthorhynchus-desmursii', 'Colilarga', false),
('systellura-longirostris', 'Gallina ciega común', false),
('tachuris-rubrigastra', 'Siete colores', false),
('tachycineta-leucopyga', 'Golondrina chilena', false),
('tachyeres-patachonicus', 'Quetru volador', false),
('tachyeres-pteneres', 'Quetru no volador', false),
('thalassarche-bulleri', 'Albatros de Buller', false),
('thalassarche-cauta', 'Albatros de frente blanca', false),
('thalassarche-chrysostoma', 'Albatros de cabeza gris', true),
('thalassarche-eremita', 'Albatros de las Islas Chatham', true),
('thalassarche-melanophris', 'Albatros de ceja negra', false),
('thalassarche-salvini', 'Albatros de Salvin', true),
('thalasseus-elegans', 'Gaviotín elegante', false),
('thalasseus-sandvicensis', 'Gaviotín de Sandwich', false),
('thaumastura-cora', 'Picaflor de Cora', false),
('theristicus-melanopis', 'Bandurria', true),
('thinocorus-orbignyianus', 'Perdicita cojón', false),
('thinocorus-rumicivorus', 'Perdicita chica', false),
('tinamotis-ingoufi', 'Perdiz austral', true),
('tinamotis-pentlandii', 'Perdiz de la puna', false),
('tringa-flavipes', 'Pitotoy chico', true),
('tringa-incana', 'Playero gris', false),
('tringa-melanoleuca', 'Pitotoy grande', false),
('tringa-semipalmata', 'Playero grande', false),
('tringa-solitaria', 'Pitotoy solitario', false),
('troglodytes-musculus', 'Chercán común', false),
('turdus-amaurochalinus', 'Zorzal chalchalero', false),
('turdus-chiguanco', 'Zorzal negro', false),
('turdus-falcklandii', 'Zorzal patagónico', false),
('tyrannus-melancholicus', 'Suirirí real', false),
('tyrannus-savana', 'Cazamoscas tijereta', false),
('tyrannus-tyrannus', 'Suirirí boreal', false),
('tyto-furcata', 'Lechuza', false),
('upucerthia-albigula', 'Bandurrilla de Arica', false),
('upucerthia-dumetaria', 'Bandurrilla común', false),
('upucerthia-ruficaudus', 'Bandurrilla de pico recto', false),
('upucerthia-saturatior', 'Bandurrilla de los bosques', false),
('upucerthia-validirostris', 'Bandurrilla de la puna', false),
('vanellus-chilensis', 'Queltehue común', false),
('vanellus-resplendens', 'Queltehue de la puna', false),
('veniliornis-lignarius', 'Carpinterito', false),
('volatinia-jacarina', 'Negrillo', false),
('vultur-gryphus', 'Cóndor', true),
('xema-sabini', 'Gaviota de Sabine', false),
('xenospingus-concolor', 'Pizarrita', false),
('xolmis-pyrope', 'Diucón', false),
('zenaida-auriculata', 'Tórtola', false),
('zenaida-meloda', 'Paloma de alas blancas', false),
('zonotrichia-capensis', 'Chincol', false)
on conflict (id) do update set nombre = excluded.nombre, delicada = excluded.delicada;

insert into public.lugares values
('circuito-humedales-pudeto-bajo', 'Circuito Humedales Pudeto Bajo', 'Los Lagos'),
('humedal-de-aituy', 'Humedal de Aituy', 'Los Lagos'),
('humedal-lepihue', 'Humedal Lepihue', 'Los Lagos'),
('humedal-marino-bahia-lenca', 'Humedal Marino Bahía Lenca', 'Los Lagos'),
('humedal-quenuir', 'Humedal Quenuir', 'Los Lagos'),
('humedal-urbano-antinir', 'Humedal Urbano Antiñir', 'Los Lagos'),
('humedal-urbano-caicaen', 'Humedal Urbano Caicaén', 'Los Lagos'),
('humedal-urbano-estero-lircay', 'Humedal Urbano Estero Lircay', 'La Araucanía'),
('humedal-urbano-la-poza-y-delta-del-trancura-lago-villarrica', 'Humedal Urbano La Poza y Delta del Trancura, Lago Villarrica', 'La Araucanía'),
('humedal-urbano-labranza-alto-camino-mollulco', 'Humedal Urbano Labranza Alto - Camino Mollulco', 'La Araucanía'),
('humedal-urbano-mallolafquen', 'Humedal Urbano Mallolafquen', 'La Araucanía'),
('humedal-urbano-rio-cautin-sector-antumalen', 'Humedal Urbano Río Cautín-Sector Antumalén', 'La Araucanía'),
('humedal-urbano-valle-volcanes', 'Humedal Urbano Valle Volcanes', 'Los Lagos'),
('humedal-urbano-vegas-de-chivilcan', 'Humedal Urbano Vegas de Chivilcan', 'La Araucanía'),
('humedales-urbanos-bosque-miraflores-las-mulatas-guacamayo', 'Humedales Urbanos Bosque - Miraflores - Las Mulatas - Guacamayo', 'Los Ríos'),
('monumento-natural-cerro-nielol', 'Monumento Natural Cerro Ñielol', 'La Araucanía'),
('monumento-natural-cueva-del-milodon', 'Monumento Natural Cueva del Milodón', 'Magallanes'),
('monumento-natural-dos-lagunas', 'Monumento Natural Dos Lagunas', 'Aysén'),
('monumento-natural-el-morado', 'Monumento Natural El Morado', 'Metropolitana'),
('monumento-natural-isla-cachagua', 'Monumento Natural Isla Cachagua', 'Valparaíso'),
('monumento-natural-laguna-de-los-cisnes', 'Monumento Natural Laguna de Los Cisnes', 'Magallanes'),
('monumento-natural-lahuen-nadi', 'Monumento Natural Lahuen Ñadi', 'Los Lagos'),
('monumento-natural-los-pinguinos', 'Monumento Natural Los Pinguinos', 'Magallanes'),
('monumento-natural-salar-de-surire', 'Monumento Natural Salar de Surire', 'Arica y Parinacota'),
('parque-ecologico-y-cultural-rucamanque', 'Parque Ecológico y Cultural Rucamanque', 'La Araucanía'),
('parque-nacional-alberto-agostini', 'Parque Nacional Alberto Agostini', 'Magallanes'),
('parque-nacional-alerce-andino', 'Parque Nacional Alerce Andino', 'Los Lagos'),
('parque-nacional-alerce-costero', 'Parque Nacional Alerce Costero', 'Los Ríos'),
('parque-nacional-bernardo-ohiggins', 'Parque Nacional Bernardo OHiggins', 'Magallanes'),
('parque-nacional-bosque-fray-jorge', 'Parque Nacional Bosque Fray Jorge', 'Coquimbo'),
('parque-nacional-cabo-de-hornos', 'Parque Nacional Cabo de Hornos', 'Magallanes'),
('parque-nacional-chiloe', 'Parque Nacional Chiloé', 'Los Lagos'),
('parque-nacional-conguillio', 'Parque Nacional Conguillío', 'La Araucanía'),
('parque-nacional-hornopiren', 'Parque Nacional Hornopirén', 'Los Lagos'),
('parque-nacional-huerquehue', 'Parque Nacional Huerquehue', 'La Araucanía'),
('parque-nacional-juan-fernandez', 'Parque Nacional Juan Fernández', 'Valparaíso'),
('parque-nacional-la-campana', 'Parque Nacional La Campana', 'Valparaíso'),
('parque-nacional-laguna-del-laja', 'Parque Nacional Laguna del Laja', 'Biobío'),
('parque-nacional-lauca', 'Parque Nacional Lauca', 'Arica y Parinacota'),
('parque-nacional-llanos-de-challe', 'Parque Nacional Llanos de Challe', 'Atacama'),
('parque-nacional-nahuelbuta', 'Parque Nacional Nahuelbuta', 'La Araucanía'),
('parque-nacional-nevado-tres-cruces', 'Parque Nacional Nevado Tres Cruces', 'Atacama'),
('parque-nacional-pali-aike', 'Parque Nacional Pali Aike', 'Magallanes'),
('parque-nacional-pan-de-azucar', 'Parque Nacional Pan de Azucar', 'Atacama'),
('parque-nacional-puyehue', 'Parque Nacional Puyehue', 'Los Ríos'),
('parque-nacional-queulat', 'Parque Nacional Queulat', 'Aysén'),
('parque-nacional-radal-7-tazas', 'Parque Nacional Radal 7 Tazas', 'Maule'),
('parque-nacional-rapa-nui', 'Parque Nacional Rapa Nui', 'Valparaíso'),
('parque-nacional-tolhuaca', 'Parque Nacional Tolhuaca', 'La Araucanía'),
('parque-nacional-torres-del-paine', 'Parque Nacional Torres del Paine', 'Magallanes'),
('parque-nacional-vicente-perez-rosales', 'Parque Nacional Vicente Pérez Rosales', 'Los Lagos'),
('parque-nacional-villarrica', 'Parque Nacional Villarrica', 'Los Ríos'),
('parque-nacional-volcan-isluga', 'Parque Nacional Volcan Isluga', 'Tarapacá'),
('parque-oncol', 'Parque Oncol', 'Los Ríos'),
('parque-pumalin', 'Parque Pumalín', 'Los Lagos'),
('parque-tantauco', 'Parque Tantauco', 'Los Lagos'),
('parque-tepuhueico', 'Parque Tepuhueico', 'Los Lagos'),
('reserva-biologica-huilo-huilo', 'Reserva Biológica Huilo Huilo', 'Los Ríos'),
('reserva-costera-punta-curinanco', 'Reserva Costera Punta Curiñanco', 'Los Ríos'),
('reserva-costera-valdiviana', 'Reserva Costera Valdiviana', 'Los Ríos'),
('reserva-nacional-alacalufes', 'Reserva Nacional Alacalufes', 'Magallanes'),
('reserva-nacional-alto-biobio', 'Reserva Nacional Alto Biobío', 'La Araucanía'),
('reserva-nacional-altos-de-lircay', 'Reserva Nacional Altos de Lircay', 'Maule'),
('reserva-nacional-cerro-castillo', 'Reserva Nacional Cerro Castillo', 'Aysén'),
('reserva-nacional-coihaique', 'Reserva Nacional Coihaique', 'Aysén'),
('reserva-nacional-el-yali', 'Reserva Nacional El Yali', 'Valparaíso'),
('reserva-nacional-federico-albert', 'Reserva Nacional Federico Albert', 'Maule'),
('reserva-nacional-la-chimba', 'Reserva Nacional La Chimba', 'Antofagasta'),
('reserva-nacional-lago-cochrane', 'Reserva Nacional Lago Cochrane', 'Aysén'),
('reserva-nacional-lago-jeinimeni', 'Reserva Nacional Lago Jeinimeni', 'Aysén'),
('reserva-nacional-lago-penuelas', 'Reserva Nacional Lago Peñuelas', 'Valparaíso'),
('reserva-nacional-lago-rosselot', 'Reserva Nacional Lago Rosselot', 'Aysén'),
('reserva-nacional-laguna-de-torca', 'Reserva Nacional Laguna de Torca', 'Maule'),
('reserva-nacional-laguna-parrillar', 'Reserva Nacional Laguna Parrillar', 'Magallanes'),
('reserva-nacional-las-chinchillas', 'Reserva Nacional Las Chinchillas', 'Coquimbo'),
('reserva-nacional-las-vicunas', 'Reserva Nacional Las Vicuñas', 'Arica y Parinacota'),
('reserva-nacional-llanquihue', 'Reserva Nacional Llanquihue', 'Los Lagos'),
('reserva-nacional-los-flamencos', 'Reserva Nacional Los Flamencos', 'Antofagasta'),
('reserva-nacional-magallanes', 'Reserva Nacional Magallanes', 'Magallanes'),
('reserva-nacional-malalcahuello', 'Reserva Nacional Malalcahuello', 'La Araucanía'),
('reserva-nacional-mocho-choshuenco', 'Reserva Nacional Mocho-Choshuenco', 'Los Ríos'),
('reserva-nacional-nonguen', 'Reserva Nacional Nonguen', 'Biobío'),
('reserva-nacional-pampa-de-tamarugal', 'Reserva Nacional Pampa de Tamarugal', 'Tarapacá'),
('reserva-nacional-pinguino-de-humboldt', 'Reserva Nacional Pinguino de Humboldt', 'Coquimbo'),
('reserva-nacional-rio-blanco', 'Reserva Nacional Río Blanco', 'Tarapacá'),
('reserva-nacional-rio-clarillo', 'Reserva Nacional Rio Clarillo', 'Metropolitana'),
('reserva-nacional-rio-los-cipreses', 'Reserva Nacional Río Los Cipreses', 'O''Higgins'),
('reserva-nacional-rio-simpson', 'Reserva Nacional Río Simpson', 'Aysén'),
('reserva-nacional-villarrica', 'Reserva Nacional Villarrica', 'La Araucanía'),
('santuario-de-la-naturaleza-humedal-bahia-de-quinchao', 'Santuario de la Naturaleza Humedal Bahía de Quinchao', 'Los Lagos'),
('santuario-de-la-naturaleza-humedal-de-cutipay', 'Santuario de la Naturaleza Humedal de Cutipay', 'Los Ríos'),
('santuario-de-la-naturaleza-humedales-de-angachilla', 'Santuario de la Naturaleza Humedales de Angachilla', 'Los Ríos'),
('santuario-de-la-naturaleza-lagos-huillinco-y-cucao', 'Santuario de la Naturaleza Lagos Huillinco y Cucao', 'Los Lagos'),
('santuario-de-la-naturaleza-parque-katalapi', 'Santuario de la Naturaleza Parque Katalapi', 'Los Lagos'),
('santuario-de-la-naturaleza-rio-cruces-y-chorocamayo', 'Santuario de la Naturaleza Río Cruces y Chorocamayo', 'Los Ríos'),
('santuario-de-la-naturaleza-valle-de-cochamo', 'Santuario de la Naturaleza Valle de Cochamó', 'Los Lagos'),
('santuario-el-cani', 'Santuario El Cañi', 'La Araucanía'),
('sistema-de-humedales-hornopiren', 'Sistema de Humedales Hornopirén', 'Los Lagos'),
('sitio-ramsar-humedales-de-monkul', 'Sitio Ramsar Humedales de Monkul', 'La Araucanía'),
('sitio-rhrap-humedal-de-chullec', 'Sitio RHRAP Humedal de Chullec', 'Los Lagos'),
('sitio-rhrap-humedal-de-pullao', 'Sitio RHRAP Humedal de Pullao', 'Los Lagos'),
('sitio-rhrap-humedal-de-rilan', 'Sitio RHRAP Humedal de Rilán', 'Los Lagos'),
('sitio-rhrap-humedal-marino-de-coihuin', 'Sitio RHRAP Humedal Marino de Coihuín', 'Los Lagos'),
('sitio-rhrap-humedal-san-juan', 'Sitio RHRAP Humedal San Juan', 'Los Lagos'),
('sitio-rhrap-humedales-de-maullin', 'Sitio RHRAP Humedales de Maullín', 'Los Lagos'),
('sitio-rhrap-humedales-orientales-de-chiloe', 'Sitio RHRAP Humedales Orientales de Chiloé', 'Los Lagos')
on conflict (id) do update set nombre = excluded.nombre, region = excluded.region;
commit;
