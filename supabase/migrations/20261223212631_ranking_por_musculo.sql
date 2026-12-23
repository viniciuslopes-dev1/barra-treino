-- Nota de força por músculo (0 a 999). Não guarda carga nem peso.
alter table public.perfis add column musculos jsonb not null default '{}'::jsonb check (jsonb_typeof(musculos) = 'object' and octet_length(musculos::text) < 800);
grant update (musculos) on public.perfis to authenticated;
