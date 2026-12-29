-- F1509 · Retificação do PPP, etapa 2 (pedido do Paulo, 27.12.2026): empresas, canais de contato e registro do pedido.
-- Os contatos reais entram só no banco; o repositório é público.
create table if not exists public.ppp_empresas (
  id uuid primary key default gen_random_uuid(),
  cnpj text unique check (cnpj ~ '^[0-9]{8}([0-9]{6})?$'),   -- CNPJ inteiro ou só a raiz (8 dígitos)
  razao text not null,
  endereco text,
  situacao text not null default 'ativa' check (situacao in ('ativa','falida','sucedida','encerrada')),
  sucessora text,               -- sucessora ou administrador judicial, conforme a situação
  obs text,
  atualizado_em timestamptz not null default now()
);
create table if not exists public.ppp_canais (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.ppp_empresas(id) on delete cascade,
  tipo text not null default 'email' check (tipo in ('email','maos','ar','cartorio','administrador','cliente')),
  endereco text,                -- e-mail, endereço físico ou pessoa de contato
  documentos text,              -- o que a empresa exige junto ao pedido
  confirmado_em date,
  situacao text not null default 'a_confirmar' check (situacao in ('a_confirmar','valido','invalido')),
  obs text,
  criado_em timestamptz not null default now()
);
create index if not exists ppp_canais_empresa on public.ppp_canais(empresa_id);
create table if not exists public.ppp_pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  caso_id uuid references public.casos(id) on delete set null,
  empresa_id uuid references public.ppp_empresas(id) on delete set null,
  vicios jsonb not null default '{}'::jsonb,
  situacao text not null default 'rascunho' check (situacao in ('rascunho','enviado','recebido','respondido','recusado','sem_resposta')),
  enviado_em date,
  forma text check (forma in ('email','maos','ar','cartorio','administrador')),
  canal_id uuid references public.ppp_canais(id) on delete set null,
  prova text,                   -- caminho do anexo ou descrição da prova do envio
  cobrar_em date,
  resposta text,
  desfecho text check (desfecho in ('corrigido','sem_laudo','recusa','silencio')),
  criado_por uuid references public.colaboradores(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists ppp_pedidos_cliente on public.ppp_pedidos(cliente_id);
do $$ declare t text; begin
  foreach t in array array['ppp_empresas','ppp_canais','ppp_pedidos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists so_colaborador_ativo on public.%I', t);
    execute format('create policy so_colaborador_ativo on public.%I for all to authenticated
      using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
      with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))', t);
  end loop;
end $$;
