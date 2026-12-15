-- F1297 · NUC-05 (auditoria 14.12.2026, lote G4): a tela do WhatsApp lê a cada 6 s só o que mudou.
-- Marca de alteração em conversas e mensagens, atualizada por gatilho em toda escrita.
alter table zap_conversas add column if not exists alterado_em timestamptz not null default now();
alter table zap_mensagens add column if not exists alterado_em timestamptz not null default now();
create index if not exists zap_conversas_alterado on zap_conversas (alterado_em);
create index if not exists zap_mensagens_alterado on zap_mensagens (conversa_id, alterado_em);
create or replace function public.zap_marca_alterado() returns trigger
language plpgsql set search_path to 'public' as $$
begin new.alterado_em := clock_timestamp(); return new; end $$;
drop trigger if exists zap_conversas_alterado on zap_conversas;
create trigger zap_conversas_alterado before insert or update on zap_conversas
  for each row execute function public.zap_marca_alterado();
drop trigger if exists zap_mensagens_alterado on zap_mensagens;
create trigger zap_mensagens_alterado before insert or update on zap_mensagens
  for each row execute function public.zap_marca_alterado();
