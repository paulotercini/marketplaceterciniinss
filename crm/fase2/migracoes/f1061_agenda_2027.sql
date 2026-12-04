-- F1061 · lista "Atendimento 2027" da agenda (pedido do Paulo, 04.12.2026): a agenda de 2027 continua fechada;
-- quem precisa de atendimento apenas em 2027 entra na lista, e o escritório entra em contato no início de 2027.
create table if not exists public.agenda_2027 (
  id            uuid primary key default gen_random_uuid(),
  cliente_id    uuid references public.clientes(id) on delete set null,
  nome          text not null,
  telefone      text,
  obs           text,
  estado        text not null default 'aguardando' check (estado in ('aguardando','contatado','agendado','retirado')),
  origem        text not null default 'crm' check (origem in ('crm','ia')),
  criado_por    uuid references public.colaboradores(id) on delete set null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists agenda_2027_estado on public.agenda_2027 (estado, criado_em);

alter table public.agenda_2027 enable row level security;
drop policy if exists so_colaborador_ativo on public.agenda_2027;
create policy so_colaborador_ativo on public.agenda_2027 for all to authenticated
  using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
  with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo));

-- a assistente do WhatsApp inclui quem quer apenas 2027; o telefone sai da conversa
create or replace function public.agenda_2027_incluir_ia(p_conversa uuid, p_nome text, p_cliente uuid, p_obs text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_id uuid;
begin
  select * into c from zap_conversas where id = p_conversa;
  if c.id is null or trim(coalesce(p_nome, '')) = '' then return jsonb_build_object('erro', 'falta o nome de quem será atendido'); end if;
  select id into v_id from agenda_2027
   where estado = 'aguardando' and fone_chave(telefone) = fone_chave(c.telefone) and lower(trim(nome)) = lower(trim(p_nome)) limit 1;
  if v_id is not null then return jsonb_build_object('ja_estava', true); end if;
  insert into agenda_2027 (cliente_id, nome, telefone, obs, origem)
  values (p_cliente, trim(p_nome), c.telefone, left(coalesce(p_obs, ''), 500), 'ia');
  perform zap_nota_sistema(p_conversa, null, '📅 A assistente virtual incluiu ' || trim(p_nome) || ' na lista Atendimento 2027.');
  return jsonb_build_object('incluido', true);
end $$;
revoke all on function public.agenda_2027_incluir_ia(uuid, text, uuid, text) from public, anon, authenticated;
