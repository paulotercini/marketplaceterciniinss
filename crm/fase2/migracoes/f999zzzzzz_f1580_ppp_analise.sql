-- F1580 · Análise do PPP por instância (pedido do Paulo, 30.12.2026): matriz de aceitação dos agentes nocivos, leitura do PPP
-- digitalizado pela IA, conferência pelo advogado e correções da matriz propostas a partir do quadro do caso.
-- Uso interno do escritório: nada destas tabelas vai ao portal do cliente.

-- a matriz do repositório (_base-conhecimento-inss/skills/auditoria-ppp/references/MATRIZ-ACEITACAO-AGENTES.json), carregada
-- pela migração que crm/fase2/matriz_agentes.py gera. ini e fim: o período da linha pela regra intervalo() de tabela_caso.py;
-- nulo é ponta aberta (texto que não é faixa de datas vale para qualquer data)
create table if not exists public.matriz_agentes (
  id text primary key,
  grupo text not null,
  agente text not null,
  periodo text not null,
  caracteristica text not null default '',
  ini date,
  fim date,
  inss text not null,
  crps text not null,
  catanduva text not null,
  recursais_sp text not null,
  trf3 text not null,
  tnu_stj_stf text not null,
  fundamento text not null default '',
  confirmacao text not null default '',
  providencia text not null default '',
  versao text not null
);
-- uma linha só: a versão em uso. A carga nova grava por cima; a linha que saiu da matriz fica com a versão antiga e o CRM não a lê
create table if not exists public.matriz_versao (
  id int primary key default 1 check (id = 1),
  versao text not null,
  linhas int not null,
  carregada_em timestamptz not null default now()
);

-- a transcrição do PPP digitalizado: dados é o JSON da IA (cada campo com valor, página e estado); conferencia guarda, por campo,
-- a confirmação e a correção do advogado com o valor da IA; texto é o PPP no formato que lerPppTexto (CRM) entende
create table if not exists public.ppp_transcricoes (
  id uuid primary key default gen_random_uuid(),
  anexo_id uuid not null unique references public.anexos(id) on delete cascade,
  caso_id uuid references public.casos(id) on delete set null,
  cliente_id uuid references public.clientes(id) on delete cascade,
  dados jsonb not null,
  texto text,
  paginas int,
  estado text not null default 'a conferir' check (estado in ('a conferir','conferido')),
  conferencia jsonb not null default '{}'::jsonb,
  conferido_por uuid references public.colaboradores(id) on delete set null,
  conferido_em timestamptz,
  analise jsonb,                -- o quadro por instância: escolhas, correções de célula e a data em que foi gerado
  criado_por uuid references public.colaboradores(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists ppp_transcricoes_cliente on public.ppp_transcricoes(cliente_id);

-- a célula da matriz que o advogado corrigiu no quadro do caso: vai para a lista de correções a fazer no repositório.
-- Sem dado do cliente: linha, instância, valores, motivo e fonte
create table if not exists public.matriz_correcoes (
  id uuid primary key default gen_random_uuid(),
  linha_id text not null,
  instancia text not null check (instancia in ('inss','crps','catanduva','recursais_sp','trf3','tnu_stj_stf')),
  valor_matriz text not null,
  valor_proposto text not null,
  motivo text not null check (length(trim(motivo)) > 0),
  fonte text not null check (length(trim(fonte)) > 0),
  versao text not null,
  feita boolean not null default false,
  autor_id uuid references public.colaboradores(id) on delete set null,
  criado_em timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['matriz_agentes','matriz_versao','ppp_transcricoes','matriz_correcoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists so_colaborador_ativo on public.%I', t);
    execute format('create policy so_colaborador_ativo on public.%I for all to authenticated
      using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
      with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
-- a matriz muda apenas pela migração gerada do repositório, nunca pelo CRM
revoke insert, update, delete on public.matriz_agentes, public.matriz_versao from authenticated;
