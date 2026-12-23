-- FERROMERCATO: database condiviso (Supabase, piano gratuito).
-- Si incolla intero nell'SQL Editor del progetto e si preme Run. Si può rilanciare: non cancella dati.
-- Poi, una volta sola (il nome del gruppo si scrive lì, non in questo file):
--   select fm.inizio('Nome del gruppo', 'Il tuo nome');
-- Restituisce il codice con cui l'amministratore entra dall'app. Se si perde, rilanciarlo dà un codice nuovo.
--
-- Come è protetto:
-- * le tabelle stanno nello schema "fm", che non è esposto dalle API, con RLS accesa e nessuna regola: dall'app non si leggono mai direttamente;
-- * l'app può chiamare solo le funzioni public.fm_*; ognuna riconosce il telefono dalla sua chiave e lavora solo dentro il gruppo di quel telefono;
-- * la chiave del telefono e i codici invito sono salvati solo come impronta (sha256);
-- * dei turni si salvano solo data, orari, modulo e tipo di attività: mai treni, località, codici o note;
-- * i turni si cancellano a scambio chiuso, ritirato o scaduto (resta per 7 giorni la sola riga vuota con lo stato, per avvisare gli altri telefoni).

create schema if not exists fm;
revoke all on schema fm from public, anon, authenticated;

create table if not exists fm.gruppi (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(nome) between 2 and 40),
  creato timestamptz not null default now());
create unique index if not exists gruppi_nome on fm.gruppi (lower(nome));

create table if not exists fm.membri (
  id uuid primary key default gen_random_uuid(),
  gruppo uuid not null references fm.gruppi on delete cascade,
  nome text not null check (length(nome) between 2 and 30),
  chiave text not null unique,
  admin boolean not null default false,
  creato timestamptz not null default now(),
  aggiornato timestamptz not null default now());
create index if not exists membri_gruppo on fm.membri (gruppo);

create table if not exists fm.inviti (
  id uuid primary key default gen_random_uuid(),
  codice text not null unique,
  gruppo uuid not null references fm.gruppi on delete cascade,
  per text not null default '',
  admin boolean not null default false,
  creato timestamptz not null default now(),
  scade timestamptz not null default now() + interval '7 days',
  usato_da uuid references fm.membri on delete cascade);

create table if not exists fm.richieste (
  id text primary key check (id ~ '^[A-Za-z0-9-]{6,40}$'),
  gruppo uuid not null references fm.gruppi on delete cascade,
  autore uuid not null references fm.membri on delete cascade,
  d date not null,
  g int not null check (g between 1 and 3),
  fl jsonb,
  tu jsonb,
  stato text not null default 'aperta' check (stato in ('aperta', 'scelta', 'chiusa', 'annullata')),
  scelta text,
  applicata_a boolean not null default false,  -- applicata da chi ha chiesto
  applicata_o boolean not null default false,  -- applicata da chi ha offerto
  creato timestamptz not null default now(),
  aggiornato timestamptz not null default now());
create index if not exists richieste_gruppo on fm.richieste (gruppo);
create index if not exists richieste_autore on fm.richieste (autore);

create table if not exists fm.offerte (
  id text primary key check (id ~ '^[A-Za-z0-9-]{6,40}$'),
  richiesta text not null references fm.richieste on delete cascade,
  autore uuid not null references fm.membri on delete cascade,
  tu jsonb not null,
  creato timestamptz not null default now(),
  aggiornato timestamptz not null default now(),
  unique (richiesta, autore));
create index if not exists offerte_autore on fm.offerte (autore);

alter table fm.gruppi enable row level security;
alter table fm.membri enable row level security;
alter table fm.inviti enable row level security;
alter table fm.richieste enable row level security;
alter table fm.offerte enable row level security;
revoke all on all tables in schema fm from public, anon, authenticated;

-- ---------- funzioni interne (non chiamabili dall'app) ----------
create or replace function fm.impronta(t text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

create or replace function fm.oggi() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Europe/Rome')::date $$;

-- codice di 10 caratteri senza lettere ambigue (32 simboli: 50 bit casuali)
create or replace function fm.codice_nuovo() returns text language plpgsql volatile set search_path = '' as $$
declare u bytea := uuid_send(gen_random_uuid()); a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; r text := ''; i int;
begin
  foreach i in array array[0,1,2,3,4,5,10,11,12,13] loop r := r || substr(a, get_byte(u, i) % 32 + 1, 1); end loop;
  return r;
end $$;

create or replace function fm.codice_pulito(c text) returns text language sql immutable set search_path = '' as
$$ select regexp_replace(upper(coalesce(c, '')), '[^A-Z0-9]', '', 'g') $$;

create or replace function fm.nome_pulito(n text) returns text language plpgsql immutable set search_path = '' as $$
declare r text := left(trim(regexp_replace(coalesce(n, ''), '\s+', ' ', 'g')), 30);
begin if length(r) < 2 then raise exception 'fm:nome'; end if; return r; end $$;

create or replace function fm.chi(chiave text) returns fm.membri language plpgsql stable set search_path = '' as $$
declare m fm.membri;
begin
  if chiave ~ '^[0-9a-f]{64}$' then select * into m from fm.membri x where x.chiave = fm.impronta(chi.chiave); end if;
  if m.id is null then raise exception 'fm:accesso'; end if;
  return m;
end $$;

create or replace function fm.solo_admin(chiave text) returns fm.membri language plpgsql stable set search_path = '' as $$
declare m fm.membri := fm.chi(chiave);
begin if not m.admin then raise exception 'fm:admin'; end if; return m; end $$;

-- turni compatti dell'app: un elemento per giorno, al massimo 3 giorni
create or replace function fm.turni_ok(tu jsonb, g int) returns boolean language sql immutable set search_path = '' as
$$ select case when jsonb_typeof(tu) is distinct from 'array' or length(tu::text) > 20000 then false else jsonb_array_length(tu) = g
  and not exists (select 1 from jsonb_array_elements(tu) x where jsonb_typeof(x) <> 'null' and (jsonb_typeof(x) <> 'object' or x ? 'ass'
    or coalesce(x->>'d', '') !~ '^\d{4}-\d\d-\d\d$' or jsonb_typeof(x->'i') is distinct from 'number' or jsonb_typeof(x->'f') is distinct from 'number'
    or (x ? 'a' and jsonb_typeof(x->'a') <> 'array'))) end $$;

-- si salvano solo data, orari, modulo di equipaggio e tipo di attività: qualunque altra cosa arrivi (treni, località, codice del turno, note) si scarta qui
create or replace function fm.turni_minimi(tu jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_agg(case when jsonb_typeof(x) = 'null' then x else jsonb_strip_nulls(jsonb_build_object('d', x->'d', 'i', x->'i', 'f', x->'f',
      'm', case when x->>'m' ~ '^[A-Za-z0-9]{1,8}$' then x->'m' end,
      'a', coalesce((select jsonb_agg(jsonb_build_array(case when y->>0 ~ '^[[:alpha:] /-]{1,30}$' then y->0 else '"Altro"'::jsonb end, y->1, y->2) order by k)
        from jsonb_array_elements(x->'a') with ordinality as z(y, k) where jsonb_typeof(y) = 'array' and jsonb_typeof(y->1) = 'number' and jsonb_typeof(y->2) = 'number'), '[]'::jsonb))) end order by n)
  from jsonb_array_elements(tu) with ordinality as t(x, n) $$;

-- svuota una richiesta: via turni e offerte, resta solo lo stato
create or replace function fm.svuota(r text, nuovo text) returns void language plpgsql set search_path = '' as $$
begin
  delete from fm.offerte where richiesta = r;
  update fm.richieste set stato = nuovo, tu = null, fl = null, aggiornato = now() where id = r;
end $$;

create or replace function fm.pulizia() returns void language plpgsql set search_path = '' as $$
begin
  delete from fm.richieste where d + g <= fm.oggi();                       -- giorni passati
  delete from fm.richieste where stato in ('chiusa', 'annullata') and aggiornato < now() - interval '7 days';
  delete from fm.inviti where scade < now() - interval '7 days';
end $$;

-- chi è uscito o è stato tolto: le richieste che lo avevano scelto tornano aperte
create or replace function fm.togli_membro(m uuid) returns void language plpgsql set search_path = '' as $$
begin
  update fm.richieste r set stato = 'aperta', scelta = null, applicata_a = false, applicata_o = false, aggiornato = now()
    from fm.offerte o where o.id = r.scelta and o.autore = m and r.stato = 'scelta' and not r.applicata_a;
  delete from fm.membri where id = m;
end $$;

create or replace function fm.inizio(impresa text, nome text default 'Amministratore') returns text language plpgsql set search_path = '' as $$
declare g uuid; c text := fm.codice_nuovo();
begin
  impresa := left(trim(impresa), 40);
  select id into g from fm.gruppi x where lower(x.nome) = lower(impresa);
  if g is null then insert into fm.gruppi (nome) values (impresa) returning id into g; end if;
  insert into fm.inviti (codice, gruppo, per, admin) values (fm.impronta(c), g, fm.nome_pulito(nome), true);
  return substr(c, 1, 5) || '-' || substr(c, 6);
end $$;

-- ---------- funzioni dell'app ----------
-- entra nel gruppo con un codice (vale una volta sola). La chiave la crea il telefono: se la risposta si perde si può riprovare.
create or replace function public.fm_entra(codice text, nome text, chiave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i fm.inviti; m fm.membri;
begin
  if chiave is null or chiave !~ '^[0-9a-f]{64}$' then raise exception 'fm:dati'; end if;
  select * into i from fm.inviti x where x.codice = fm.impronta(fm.codice_pulito(fm_entra.codice)) for update;
  if i.id is null then raise exception 'fm:codice'; end if;
  if i.usato_da is not null then
    select * into m from fm.membri x where x.id = i.usato_da and x.chiave = fm.impronta(fm_entra.chiave);
    if m.id is null then raise exception 'fm:codice'; end if;
    return public.fm_stato(chiave);
  end if;
  if i.scade < now() then raise exception 'fm:scaduto'; end if;
  insert into fm.membri (gruppo, nome, chiave, admin) values (i.gruppo, fm.nome_pulito(fm_entra.nome), fm.impronta(fm_entra.chiave), i.admin) returning * into m;
  update fm.inviti set usato_da = m.id where id = i.id;
  return public.fm_stato(chiave);
end $$;

-- tutto quello che questo telefono può vedere: richieste del suo gruppo; le offerte solo se la richiesta o l'offerta è sua
create or replace function public.fm_stato(chiave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave);
begin
  perform fm.pulizia();
  return jsonb_build_object(
    'gruppo', (select g.nome from fm.gruppi g where g.id = m.gruppo), 'nome', m.nome, 'admin', m.admin,
    'membri', (select count(*) from fm.membri x where x.gruppo = m.gruppo),
    'richieste', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'mia', r.autore = m.id, 'n', a.nome, 'd', r.d, 'g', r.g, 'fl', r.fl, 'tu', r.tu, 'creato', r.creato, 'aggiornato', r.aggiornato,
        'stato', r.stato, 'scelta', case when r.autore = m.id or s.autore = m.id then r.scelta end,
        'offerte', case when r.autore = m.id then coalesce((select jsonb_agg(jsonb_build_object('o', o.id, 'n', b.nome, 'tu', o.tu, 'il', o.aggiornato) order by o.creato)
            from fm.offerte o join fm.membri b on b.id = o.autore where o.richiesta = r.id), '[]'::jsonb) end,
        'offerta', case when r.autore <> m.id then (select jsonb_build_object('o', o.id, 'tu', o.tu) from fm.offerte o where o.richiesta = r.id and o.autore = m.id) end
      ) order by r.d, r.creato)
      from fm.richieste r join fm.membri a on a.id = r.autore left join fm.offerte s on s.id = r.scelta
      where r.gruppo = m.gruppo), '[]'::jsonb));
end $$;

create or replace function public.fm_pubblica(chiave text, id text, d date, g int, fl jsonb, tu jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave); r fm.richieste;
begin
  if g is null or g not between 1 and 3 or d is null or d < fm.oggi() or d > fm.oggi() + 400 or not fm.turni_ok(tu, g)
     or jsonb_typeof(fl) is distinct from 'array' or jsonb_array_length(fl) <> 2 or jsonb_typeof(fl->0) <> 'number' or jsonb_typeof(fl->1) <> 'number'
     or id is null or id !~ '^[A-Za-z0-9-]{6,40}$' then raise exception 'fm:dati'; end if;
  select * into r from fm.richieste x where x.id = fm_pubblica.id;
  if r.id is not null then
    if r.autore <> m.id then raise exception 'fm:dati'; end if;
    if r.stato = 'annullata' then -- ritirata e poi ripubblicata
      update fm.richieste x set stato = 'aperta', scelta = null, d = fm_pubblica.d, g = fm_pubblica.g, fl = fm_pubblica.fl, tu = fm.turni_minimi(fm_pubblica.tu), aggiornato = now() where x.id = r.id;
    end if;
    return public.fm_stato(chiave); -- già pubblicata: riprovare non fa danni
  end if;
  perform 1 from fm.membri x where x.id = m.id for update;
  if (select count(*) from fm.richieste x where x.autore = m.id and x.stato in ('aperta', 'scelta')) >= 20 then raise exception 'fm:troppe'; end if;
  insert into fm.richieste (id, gruppo, autore, d, g, fl, tu) values (fm_pubblica.id, m.gruppo, m.id, fm_pubblica.d, fm_pubblica.g, fm_pubblica.fl, fm.turni_minimi(fm_pubblica.tu));
  return public.fm_stato(chiave);
end $$;

create or replace function public.fm_ritira(chiave text, richiesta text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave); r fm.richieste;
begin
  select * into r from fm.richieste x where x.id = richiesta and x.autore = m.id for update;
  if r.id is not null and r.stato in ('aperta', 'scelta') then
    if r.applicata_a or r.applicata_o then raise exception 'fm:applicata'; end if;
    perform fm.svuota(r.id, 'annullata');
  end if;
  return public.fm_stato(chiave);
end $$;

create or replace function public.fm_offri(chiave text, richiesta text, offerta text, tu jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave); r fm.richieste;
begin
  select * into r from fm.richieste x where x.id = fm_offri.richiesta and x.gruppo = m.gruppo for update;
  if r.id is null or r.stato <> 'aperta' then raise exception 'fm:chiusa'; end if;
  if r.autore = m.id or not fm.turni_ok(tu, r.g) or offerta is null or offerta !~ '^[A-Za-z0-9-]{6,40}$' then raise exception 'fm:dati'; end if;
  if exists (select 1 from fm.offerte x where x.id = offerta and (x.autore <> m.id or x.richiesta <> r.id)) then raise exception 'fm:dati'; end if;
  insert into fm.offerte (id, richiesta, autore, tu) values (offerta, r.id, m.id, fm.turni_minimi(fm_offri.tu))
    on conflict on constraint offerte_richiesta_autore_key do update set tu = excluded.tu, aggiornato = now();
  return public.fm_stato(chiave);
end $$;

-- chi ha offerto ritira l'offerta; se era quella scelta, la richiesta torna aperta
create or replace function public.fm_ritira_offerta(chiave text, richiesta text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave); r fm.richieste; o fm.offerte;
begin
  select * into r from fm.richieste x where x.id = fm_ritira_offerta.richiesta and x.gruppo = m.gruppo for update;
  select * into o from fm.offerte x where x.richiesta = r.id and x.autore = m.id;
  if o.id is not null then
    if r.scelta = o.id then
      if r.applicata_a or r.applicata_o then raise exception 'fm:applicata'; end if;
      update fm.richieste x set stato = 'aperta', scelta = null, aggiornato = now() where x.id = r.id;
    end if;
    delete from fm.offerte x where x.id = o.id;
  end if;
  return public.fm_stato(chiave);
end $$;

-- sceglie solo chi ha chiesto. offerta = null: annulla la scelta, la richiesta torna aperta e quell'offerta si toglie
create or replace function public.fm_scegli(chiave text, richiesta text, offerta text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave); r fm.richieste;
begin
  select * into r from fm.richieste x where x.id = fm_scegli.richiesta and x.autore = m.id for update;
  if r.id is null or r.stato not in ('aperta', 'scelta') then raise exception 'fm:chiusa'; end if;
  if offerta is null then
    if r.applicata_a or r.applicata_o then raise exception 'fm:applicata'; end if;
    update fm.richieste x set stato = 'aperta', scelta = null, aggiornato = now() where x.id = r.id;
    delete from fm.offerte x where x.id = r.scelta;
  elsif r.scelta is distinct from offerta then
    if r.stato <> 'aperta' then raise exception 'fm:chiusa'; end if;
    if not exists (select 1 from fm.offerte x where x.id = offerta and x.richiesta = r.id) then raise exception 'fm:offerta'; end if;
    update fm.richieste x set stato = 'scelta', scelta = offerta, aggiornato = now() where x.id = r.id;
  end if;
  return public.fm_stato(chiave);
end $$;

-- scambio applicato su un telefono. Al primo si cancellano le altre offerte, quando l'hanno fatto tutti e due spariscono anche i turni
create or replace function public.fm_applicata(chiave text, richiesta text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave); r fm.richieste; chi uuid;
begin
  select * into r from fm.richieste x where x.id = fm_applicata.richiesta and x.gruppo = m.gruppo for update;
  if r.stato = 'scelta' then
    select autore into chi from fm.offerte x where x.id = r.scelta;
    if m.id = r.autore then r.applicata_a := true; elsif m.id = chi then r.applicata_o := true; else raise exception 'fm:dati'; end if;
    update fm.richieste x set applicata_a = r.applicata_a, applicata_o = r.applicata_o, aggiornato = now() where x.id = r.id;
    delete from fm.offerte x where x.richiesta = r.id and x.id <> r.scelta;
    if r.applicata_a and r.applicata_o then perform fm.svuota(r.id, 'chiusa'); end if;
  end if;
  return public.fm_stato(chiave);
end $$;

create or replace function public.fm_nome(chiave text, nome text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave);
begin update fm.membri x set nome = fm.nome_pulito(fm_nome.nome), aggiornato = now() where x.id = m.id; return public.fm_stato(chiave); end $$;

create or replace function public.fm_esci(chiave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.chi(chiave);
begin perform fm.togli_membro(m.id); return jsonb_build_object('uscito', true); end $$;

-- ---------- solo amministratore ----------
-- codice invito per una persona. impresa vuota = il gruppo dell'amministratore; un nome nuovo crea il gruppo di quell'impresa
create or replace function public.fm_invita(chiave text, per text, impresa text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.solo_admin(chiave); g uuid := m.gruppo; c text := fm.codice_nuovo(); i text := left(trim(coalesce(impresa, '')), 40);
begin
  if i <> '' then
    select x.id into g from fm.gruppi x where lower(x.nome) = lower(i);
    if g is null then if length(i) < 2 then raise exception 'fm:nome'; end if; insert into fm.gruppi (nome) values (i) returning id into g; end if;
  end if;
  insert into fm.inviti (codice, gruppo, per) values (fm.impronta(c), g, fm.nome_pulito(per));
  return jsonb_build_object('codice', substr(c, 1, 5) || '-' || substr(c, 6), 'gruppo', (select x.nome from fm.gruppi x where x.id = g));
end $$;

create or replace function public.fm_elenco(chiave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.solo_admin(chiave);
begin
  return jsonb_build_object(
    'membri', (select jsonb_agg(jsonb_build_object('id', x.id, 'nome', x.nome, 'gruppo', g.nome, 'io', x.id = m.id, 'dal', x.creato) order by g.nome, x.nome)
      from fm.membri x join fm.gruppi g on g.id = x.gruppo),
    'inviti', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'per', i.per, 'gruppo', g.nome, 'scade', i.scade) order by i.creato)
      from fm.inviti i join fm.gruppi g on g.id = i.gruppo where i.usato_da is null and i.scade > now()), '[]'::jsonb));
end $$;

-- toglie un membro o un invito non ancora usato
create or replace function public.fm_togli(chiave text, chi uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m fm.membri := fm.solo_admin(chiave);
begin
  if chi = m.id then raise exception 'fm:dati'; end if;
  perform fm.togli_membro(chi);
  delete from fm.inviti i where i.id = chi and i.usato_da is null;
  return public.fm_elenco(chiave);
end $$;

-- ---------- permessi: dall'app solo le funzioni public.fm_* ----------
revoke all on all functions in schema fm from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'fm\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop; end $$;

-- pulizia ogni notte anche se nessuno apre l'app (se pg_cron non c'è, la pulizia si fa comunque a ogni apertura)
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('ferromercato-pulizia', '17 2 * * *', 'select fm.pulizia()');
exception when others then raise notice 'pg_cron non disponibile: %', sqlerrm; end $$;
