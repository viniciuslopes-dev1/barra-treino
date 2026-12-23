create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated, service_role;

create table public.perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null check (char_length(nome) between 3 and 20),
  cor smallint not null default 0 check (cor between 0 and 5),
  foguinho int not null default 0 check (foguinho between 0 and 20000),
  foguinho_ate date,
  recorde int not null default 0 check (recorde between 0 and 20000),
  escudos smallint not null default 0 check (escudos between 0 and 2),
  criado timestamptz not null default now()
);
create table public.turmas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 30),
  codigo text not null unique,
  dono uuid references public.perfis on delete set null,
  inicio date not null default (now() at time zone 'America/Sao_Paulo')::date
);
create table public.membros (
  turma uuid not null references public.turmas on delete cascade,
  usuario uuid not null references public.perfis on delete cascade,
  entrou timestamptz not null default now(),
  primary key (turma, usuario)
);
create index on public.membros (usuario);
create index on public.turmas (dono);
-- Só pontos e se treinou. Peso, comida e medidas nunca entram aqui.
create table public.dias (
  usuario uuid not null references public.perfis on delete cascade,
  dia date not null,
  pontos smallint not null check (pontos between 0 and 100),
  treinou boolean not null default false,
  primary key (usuario, dia)
);
create table public.toques (
  id bigint generated always as identity primary key,
  turma uuid not null references public.turmas on delete cascade,
  de uuid not null default auth.uid() references public.perfis on delete cascade,
  para uuid not null references public.perfis on delete cascade,
  tipo text not null check (tipo in ('bora', 'respeito', 'retrovisor', 'revanche')),
  criado timestamptz not null default now()
);
create index on public.toques (turma, criado desc);
create index on public.toques (de, criado);
create index on public.toques (para);
-- Cópia completa dos dados do app, só para quem ligar. Só o dono lê.
create table public.copias (
  usuario uuid primary key references public.perfis on delete cascade,
  dados text not null check (octet_length(dados) < 5000000),
  quando timestamptz not null default now()
);
create table privado.recuperacao (usuario uuid primary key references public.perfis on delete cascade, hash text not null);
create table privado.tentativas (chave text not null, quando timestamptz not null default now());
create index on privado.tentativas (chave, quando);

create function privado.na_turma(t uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.membros where turma = t and usuario = (select auth.uid())) $$;
create function privado.colega(u uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select u = (select auth.uid()) or exists (select 1 from public.membros a join public.membros b on a.turma = b.turma where a.usuario = (select auth.uid()) and b.usuario = u) $$;
create function privado.toques_do_dia() returns bigint language sql stable security definer set search_path = '' as
$$ select count(*) from public.toques where de = (select auth.uid()) and criado > now() - interval '1 day' $$;

alter table public.perfis enable row level security;
alter table public.turmas enable row level security;
alter table public.membros enable row level security;
alter table public.dias enable row level security;
alter table public.toques enable row level security;
alter table public.copias enable row level security;
alter table privado.recuperacao enable row level security;
alter table privado.tentativas enable row level security;

create policy ver on public.perfis for select to authenticated using (privado.colega(id));
create policy mudar on public.perfis for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy ver on public.turmas for select to authenticated using (privado.na_turma(id));
create policy ver on public.membros for select to authenticated using (privado.na_turma(turma));
create policy sair on public.membros for delete to authenticated using (usuario = (select auth.uid()));
create policy ver on public.dias for select to authenticated using (privado.colega(usuario));
-- Janela curta: dá para lançar atrasado, mas não para mexer em semana já fechada.
create policy lancar on public.dias for insert to authenticated with check (usuario = (select auth.uid()) and dia between (now() at time zone 'America/Sao_Paulo')::date - 2 and (now() at time zone 'America/Sao_Paulo')::date + 1);
create policy corrigir on public.dias for update to authenticated using (usuario = (select auth.uid()) and dia >= (now() at time zone 'America/Sao_Paulo')::date - 2) with check (usuario = (select auth.uid()) and dia between (now() at time zone 'America/Sao_Paulo')::date - 2 and (now() at time zone 'America/Sao_Paulo')::date + 1);
create policy ver on public.toques for select to authenticated using (privado.na_turma(turma));
create policy mandar on public.toques for insert to authenticated with check (de = (select auth.uid()) and para <> de and privado.na_turma(turma) and exists (select 1 from public.membros m where m.turma = toques.turma and m.usuario = para) and privado.toques_do_dia() < 20);
create policy ver on public.copias for select to authenticated using (usuario = (select auth.uid()));
create policy criar on public.copias for insert to authenticated with check (usuario = (select auth.uid()));
create policy mudar on public.copias for update to authenticated using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
create policy apagar on public.copias for delete to authenticated using (usuario = (select auth.uid()));

revoke all on all tables in schema public from anon, authenticated;
grant select on public.perfis, public.turmas, public.membros, public.dias, public.toques, public.copias to authenticated;
grant update (cor, foguinho, foguinho_ate, recorde, escudos) on public.perfis to authenticated;
grant delete on public.membros, public.copias to authenticated;
grant insert (usuario, dia, pontos, treinou), update (usuario, dia, pontos, treinou) on public.dias to authenticated;
grant insert (turma, para, tipo) on public.toques to authenticated;
grant insert, update on public.copias to authenticated;

create function public.criar_turma(p_nome text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_cod text; v_eu uuid := auth.uid();
begin
  if not exists (select 1 from public.perfis where id = v_eu) then raise exception 'sem_conta'; end if;
  if (select count(*) from public.membros where usuario = v_eu) >= 5 then raise exception 'muitas_turmas'; end if;
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 31, 1), '') into v_cod
    from (select extensions.gen_random_bytes(8) b) r, generate_series(0, 7) i;
  insert into public.turmas (nome, codigo, dono) values (trim(p_nome), v_cod, v_eu) returning id into v_id;
  insert into public.membros (turma, usuario) values (v_id, v_eu);
  return v_id;
end $$;
create function public.entrar_turma(p_codigo text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_eu uuid := auth.uid();
begin
  if not exists (select 1 from public.perfis where id = v_eu) then raise exception 'sem_conta'; end if;
  insert into privado.tentativas (chave) values ('turma:' || v_eu);
  if (select count(*) from privado.tentativas where chave = 'turma:' || v_eu and quando > now() - interval '1 hour') > 20 then return null; end if;
  select id into v_id from public.turmas where codigo = upper(regexp_replace(p_codigo, '[^A-Za-z0-9]', '', 'g')) for update;
  if v_id is null then return null; end if;
  if exists (select 1 from public.membros where turma = v_id and usuario = v_eu) then return v_id; end if;
  if (select count(*) from public.membros where turma = v_id) >= 10 then raise exception 'turma_cheia'; end if;
  if (select count(*) from public.membros where usuario = v_eu) >= 5 then raise exception 'muitas_turmas'; end if;
  insert into public.membros (turma, usuario) values (v_id, v_eu);
  return v_id;
end $$;
create function public.semanas(p_turma uuid) returns table (usuario uuid, semana date, pontos bigint, treinos bigint) language sql stable security invoker set search_path = '' as $$
  select d.usuario, date_trunc('week', d.dia)::date, sum(d.pontos), count(*) filter (where d.treinou)
  from public.turmas t join public.membros m on m.turma = t.id join public.dias d on d.usuario = m.usuario
  where t.id = p_turma and d.dia >= date_trunc('week', t.inicio)::date group by 1, 2 $$;
-- Usadas só pela função "conta", com a chave de serviço.
create function public.srv_limite(p_chave text, p_max int) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from privado.tentativas where quando < now() - interval '1 day';
  insert into privado.tentativas (chave) values (p_chave);
  return (select count(*) from privado.tentativas where chave = p_chave and quando > now() - interval '1 hour') <= p_max;
end $$;
create function public.srv_guardar_codigo(p_usuario uuid, p_hash text) returns void language sql security definer set search_path = '' as
$$ insert into privado.recuperacao values (p_usuario, p_hash) on conflict (usuario) do update set hash = excluded.hash $$;
create function public.srv_conferir_codigo(p_email text, p_hash text) returns uuid language sql stable security definer set search_path = '' as
$$ select r.usuario from privado.recuperacao r join auth.users u on u.id = r.usuario where u.email = p_email and r.hash = p_hash $$;

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon;
grant execute on function privado.na_turma(uuid), privado.colega(uuid), privado.toques_do_dia() to authenticated;
grant execute on function public.criar_turma(text), public.entrar_turma(text), public.semanas(uuid) to authenticated;
grant execute on function public.srv_limite(text, int), public.srv_guardar_codigo(uuid, text), public.srv_conferir_codigo(text, text) to service_role;
grant all on public.perfis to service_role;
