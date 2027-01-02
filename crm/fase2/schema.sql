-- CRM Tercini — Fase 2: banco (Supabase/PostgreSQL)
-- Rodar UMA vez no SQL Editor do projeto Supabase (ver COMO-INSTALAR.md).
-- Idempotente: pode ser re-executado sem perder dados.

create extension if not exists pgcrypto;

-- ── Colaboradores ─────────────────────────────────────────────────────────
-- auth_id liga ao usuário de login (auth.users). Preenchido na instalação.
create table if not exists colaboradores (
  id       uuid primary key default gen_random_uuid(),
  auth_id  uuid unique,
  inicial  text not null unique,          -- P, A, M, D, I, C (Claude)
  nome     text not null,
  cor      text not null default '#2564cf',
  papel    text not null default 'colaborador',  -- admin | colaborador
  ativo    boolean not null default true
);

-- ── Clientes ──────────────────────────────────────────────────────────────
create table if not exists clientes (
  id        uuid primary key default gen_random_uuid(),
  cpf       text unique,                  -- 11 dígitos; nulo p/ contatos sem CPF
  nome      text not null,
  dn        text,                         -- DDMMAAAA (alimenta o hash do portal)
  telefone  text,
  endereco  text,
  campos    jsonb not null default '{}'::jsonb,  -- campos personalizados
  criado_em timestamptz not null default now()
);
create index if not exists clientes_nome on clientes (nome);

-- Senhas (Meu INSS, gov.br...) fora da tabela principal, com log de acesso.
create table if not exists credenciais (
  id         uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id) on delete cascade,
  tipo       text not null,               -- meu_inss | gov_br | outro
  valor      text not null,
  criado_em  timestamptz not null default now()
);
create table if not exists credencial_vis (
  credencial_id  uuid not null references credenciais(id) on delete cascade,
  colaborador_id uuid not null references colaboradores(id),
  visto_em       timestamptz not null default now()
);

-- ── Casos (um cliente pode ter vários) ────────────────────────────────────
-- fase substitui as listas do To Do; 'pagamento' NÃO é lista na tela — o
-- recebimento vive dentro do caso (pedido do escritório, ago/2026).
create table if not exists casos (
  id           uuid primary key default gen_random_uuid(),
  cliente_id   uuid not null references clientes(id) on delete cascade,
  titulo       text not null,
  beneficio    text,
  fase         text not null default 'escritorio'
               check (fase in ('escritorio','inss','conselho','judicial',
                               'pagamento','peticao_inicial','aposentadoria_futura',
                               'outro','encerrado')),
  nb           text,
  processo     text,
  prazo        date,
  importante   boolean not null default false,
  resultado    text,                      -- deferido | indeferido | acordo | ...
  origem_lista text,                      -- lista do To Do de onde veio (migração)
  todo_task_id text unique,               -- para a escrita de volta no To Do
  todo_list_id text,
  criado_em    timestamptz not null default now(),
  encerrado_em timestamptz
);
create index if not exists casos_cliente on casos (cliente_id);
create index if not exists casos_fase on casos (fase);

-- ── Andamentos (autor + data automáticos) ─────────────────────────────────
create table if not exists andamentos (
  id        uuid primary key default gen_random_uuid(),
  caso_id   uuid not null references casos(id) on delete cascade,
  autor_id  uuid references colaboradores(id),   -- nulo = bloco antigo sem inicial
  criado_em timestamptz not null default now(),
  texto     text not null,
  publico   boolean not null default false,      -- só true vai ao portal (Fase 3)
  origem    text not null default 'app'          -- app | todo | dou
            check (origem in ('app','todo','dou','whatsapp')),
  todo_sync boolean not null default false       -- já replicado no To Do?
);
create index if not exists andamentos_caso on andamentos (caso_id, criado_em desc);
create index if not exists andamentos_fila on andamentos (todo_sync) where origem = 'app';
-- Dedupe da importação To Do -> banco: migrar.py gera ids determinísticos
-- (UUID5 de caso+data+texto), então re-importar nunca duplica.

-- ── Perícias, audiências, avaliações ──────────────────────────────────────
create table if not exists eventos (
  id        uuid primary key default gen_random_uuid(),
  caso_id   uuid not null references casos(id) on delete cascade,
  tipo      text not null,               -- Perícia | Audiência | Avaliação social
  data_hora timestamptz not null,
  local     text,
  status    text not null default 'agendada',   -- a_confirmar (F1621) | agendada | realizada | cancelada
  obs       text
);
create index if not exists eventos_data on eventos (data_hora);
create unique index if not exists eventos_dedupe on eventos (caso_id, tipo, data_hora);

-- ── Pagamentos: DENTRO do caso ────────────────────────────────────────────
create table if not exists pagamentos (
  id         uuid primary key default gen_random_uuid(),
  caso_id    uuid not null references casos(id) on delete cascade,
  descricao  text not null,              -- honorários, RPV, precatório, parcela...
  valor      numeric(14,2),
  vencimento date,
  status     text not null default 'aberto',    -- aberto | recebido | cancelado
  pago_em    date
);
create index if not exists pagamentos_caso on pagamentos (caso_id);

-- Cadeia de conferência do dinheiro recebido: quem recebeu e quem conferiu,
-- em ordem, cada um com data/hora. [{"c": colaborador_id, "em": timestamptz}]
-- O primeiro da lista é quem recebeu; os seguintes conferiram.
alter table pagamentos add column if not exists conferencias jsonb not null default '[]';

-- ── Tarefas soltas (com prazo) e particulares ─────────────────────────────
-- particular_de preenchido = tarefa pessoal: só o dono vê (RLS abaixo).
create table if not exists tarefas (
  id            uuid primary key default gen_random_uuid(),
  cliente_id    uuid references clientes(id) on delete cascade,
  caso_id       uuid references casos(id) on delete cascade,
  titulo        text not null,
  prazo         date,
  concluida     boolean not null default false,
  concluida_em  timestamptz,
  particular_de uuid references colaboradores(id),
  criado_em     timestamptz not null default now()
);
create index if not exists tarefas_prazo on tarefas (prazo) where not concluida;

-- ── Atribuições: N colaboradores por caso ─────────────────────────────────
create table if not exists atribuicoes (
  caso_id        uuid not null references casos(id) on delete cascade,
  colaborador_id uuid not null references colaboradores(id) on delete cascade,
  primary key (caso_id, colaborador_id)
);

-- ── Meu Dia: por colaborador, por dia ─────────────────────────────────────
create table if not exists meu_dia (
  id             uuid primary key default gen_random_uuid(),
  colaborador_id uuid not null references colaboradores(id) on delete cascade,
  caso_id        uuid references casos(id) on delete cascade,
  tarefa_id      uuid references tarefas(id) on delete cascade,
  dia            date not null default (now() at time zone 'America/Sao_Paulo')::date,
  check (caso_id is not null or tarefa_id is not null)
);
-- um item só uma vez por colaborador/dia (o app ignora o 409 de duplicata)
create unique index if not exists meu_dia_unico on meu_dia
  (colaborador_id, dia, coalesce(caso_id, '00000000-0000-0000-0000-000000000000'),
                        coalesce(tarefa_id, '00000000-0000-0000-0000-000000000000'));

-- ── Exigências do INSS (prazo legal de 30 dias) ───────────────────────────
-- Marcada no caso: enquanto exigencia_prazo estiver preenchido, o caso está
-- "em exigência" e o app mostra a contagem regressiva dos 30 dias.
alter table casos add column if not exists exigencia_prazo date;
alter table casos add column if not exists exigencia_descricao text;

-- Urgente (🔥) convive com importante (⭐): urgente ordena primeiro em toda lista
alter table casos add column if not exists urgente boolean not null default false;

-- Parceria com advogado externo (#Laís, #JoãoEduardo no título do To Do)
alter table casos add column if not exists parceria text;

-- Comentário apagado pelo próprio autor no app: marcado para a sincronização
-- remover o bloco correspondente do corpo da tarefa no To Do e então sumir.
alter table andamentos add column if not exists excluir boolean not null default false;

-- O MOTIVO do "Lembrar em" (prazo): a data diz quando agir, o motivo diz o
-- porquê — "pedir prorrogação", "cobrar documentos", "conferir INSS"...
alter table casos add column if not exists lembrar_motivo text;

-- Ordem de julgamento no TRF3 (painel público Power BI), gravada pelo
-- crm/trf3_ordem.py (workflow diário): {processo, ordem, total, orgao,
-- turma, grau, prioridade, fase_desde, consultado_em}. ordem null =
-- processo não consta no painel (não concluso/sigiloso) — o app não mostra.
alter table casos add column if not exists trf3 jsonb;

-- Andamento oficial do processo na base pública do CNJ (DataJud), gravado
-- pelo crm/datajud.py (workflow diário): {processo, tribunal, grau, classe,
-- orgao, ajuizado_em, ultimo:{data,nome,complemento,claro}, recentes[],
-- outras[], consultado_em}. Vale para qualquer instância — 1º grau, JEF,
-- Turma Recursal, 2º grau e Justiça Estadual.
alter table casos add column if not exists datajud jsonb;

-- Régua da fila do INSS para o benefício deste caso, casada pelo
-- crm/inss_fila.py: {pendentes, dias_mediana, dias_p90, referencia,
-- servicos[], uf}. Serve para calibrar a expectativa do cliente quando o
-- Meu INSS só diz "em análise".
alter table casos add column if not exists inss_fila jsonb;

-- ── Quem já leu cada comentário ───────────────────────────────────────────
-- O "visto" do comentário: cada colaborador marca que leu, e fica registrado
-- quem e QUANDO. Quem escreveu entra automaticamente — não faz sentido pedir
-- que confirme a leitura do próprio texto.
create table if not exists andamentos_lidos (
  andamento_id   uuid not null references andamentos(id) on delete cascade,
  colaborador_id uuid not null references colaboradores(id) on delete cascade,
  lido_em        timestamptz not null default now(),
  primary key (andamento_id, colaborador_id)
);
create index if not exists lidos_por_and on andamentos_lidos (andamento_id);

-- ── Anexos (a foto do documento, tirada na casa do cliente) ───────────────
-- Esta tabela guarda só o CATÁLOGO: o arquivo em si mora no Storage do
-- Supabase, no bucket "anexos", e `caminho` é onde ele está lá dentro.
--
-- O bucket é PRIVADO de propósito: aqui entram laudo médico, CNIS, RG,
-- carteira de trabalho. Nada disso pode ficar num link público que qualquer
-- um acessa sabendo o endereço — o app baixa por URL assinada, que vence.
create table if not exists anexos (
  id          uuid primary key default gen_random_uuid(),
  caso_id     uuid references casos(id) on delete cascade,
  cliente_id  uuid references clientes(id) on delete cascade,
  autor_id    uuid references colaboradores(id),
  nome        text not null,              -- como mostrar para a equipe
  caminho     text not null unique,       -- caminho dentro do bucket
  tipo        text,                       -- image/jpeg, application/pdf…
  tamanho     bigint,
  criado_em   timestamptz not null default now()
);
create index if not exists anexos_por_caso on anexos (caso_id, criado_em desc);
create index if not exists anexos_por_cliente on anexos (cliente_id, criado_em desc);

-- ── Datas prováveis de aposentadoria ─────────────────────────────────────
-- Cada cliente pode ter várias: por idade, por tempo de contribuição,
-- especial, professor. Cada uma vira um lembrete três meses antes na agenda
-- — é o tempo de chamar o cliente, pedir documento e protocolar sem correria.
--
-- A aposentadoria por IDADE não precisa estar aqui: o app a calcula da data
-- de nascimento (62 anos para mulher, 65 para homem) e mostra marcada como
-- automática, para conferir. Ao editar, ela vira uma linha de verdade e
-- passa a valer sobre a calculada.
alter table clientes add column if not exists sexo text;
alter table clientes drop constraint if exists clientes_sexo_valido;
alter table clientes add constraint clientes_sexo_valido
  check (sexo is null or sexo in ('F','M'));

create table if not exists aposentadorias (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references clientes(id) on delete cascade,
  data        date not null,               -- data provável do direito
  especie     text not null,               -- "Idade", "Tempo de Contribuição"…
  observacao  text,
  autor_id    uuid references colaboradores(id),
  criado_em   timestamptz not null default now()
);
create index if not exists apos_por_cliente on aposentadorias (cliente_id, data);
create index if not exists apos_por_data on aposentadorias (data);

-- Já se aposentou? Enquanto não se sabe, o sistema previa a aposentadoria por
-- idade de quem provavelmente já a tem. Quem responde é, nesta ordem: os
-- próprios andamentos (crm/fase2/detectar_aposentado.py lê e marca), o CNIS,
-- ou o colaborador à mão. `aposentado_prova` guarda o trecho que decidiu —
-- ninguém precisa acreditar no sistema sem ver de onde veio.
alter table clientes add column if not exists aposentado boolean;
alter table clientes add column if not exists aposentado_fonte text;   -- andamento | cnis | manual
alter table clientes add column if not exists aposentado_em date;      -- data do indício
alter table clientes add column if not exists aposentado_prova text;

-- CadÚnico do BPC/LOAS: vence a cada dois anos e derruba o benefício se não
-- for atualizado — precisa lembrar mesmo com o caso encerrado, porque
-- encerrado aqui só quer dizer que o nosso trabalho acabou.
alter table casos add column if not exists cadunico date;               -- última atualização

-- DCB: a data em que o benefício por incapacidade CESSA SOZINHO. O prazo
-- mais traiçoeiro do previdenciário — a prorrogação tem de ser pedida nos
-- 15 dias finais, e perder a data significa cliente sem renda. O alarme
-- desliga quando a prorrogação é marcada como pedida (e religa se vier
-- DCB nova: quem grava DCB nova deve desmarcar o pedido).
alter table casos add column if not exists dcb date;
alter table casos add column if not exists dcb_prorrogacao_pedida boolean not null default false;

-- ── Porta de entrada para o SMBot (WhatsApp) ─────────────────────────────
-- O atendimento do WhatsApp manda cada mensagem para cá. UMA função, e nada
-- além dela: quem tem o token consegue registrar contato, e não consegue ler
-- ficha, senha nem processo de ninguém.
--
-- O token não é a chave do banco. É um segredo só desta integração, que se
-- troca sem mexer em mais nada se algum dia vazar.
create table if not exists integracao_token (
  nome      text primary key,          -- 'smbot'
  token     text not null,
  criado_em timestamptz not null default now()
);
alter table integracao_token enable row level security;   -- ninguém lê pela API

-- telefone chega de todo jeito: +55 (16) 99999-0000, 5516999999000, 16999990000.
-- Comparar pelos 8 últimos dígitos acha o mesmo cliente em qualquer formato.
create or replace function fone_chave(t text) returns text
language sql immutable as $$
  select right(regexp_replace(coalesce(t,''), '\D', '', 'g'), 8)
$$;

create or replace function smbot_entrada(
  p_token      text,
  p_telefone   text,
  p_nome       text default null,
  p_texto      text default null,
  p_externo_id text default null,      -- id da mensagem no SMBot (evita repetir)
  p_de_cliente boolean default true,   -- false = mensagem que o escritório mandou
  p_atendente  text default null,
  p_beneficio  text default null       -- assunto/benefício, se o bot perguntar
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_cli uuid; v_lead uuid; v_conv uuid; v_novo boolean := false; v_chave text;
begin
  if p_token is null or p_token <> (select token from integracao_token where nome='smbot') then
    return jsonb_build_object('ok', false, 'erro', 'token inválido');
  end if;
  v_chave := fone_chave(p_telefone);
  if v_chave = '' or length(v_chave) < 8 then
    return jsonb_build_object('ok', false, 'erro', 'telefone inválido');
  end if;

  -- já é cliente do escritório?
  select id into v_cli from clientes where fone_chave(telefone) = v_chave limit 1;

  -- não sendo cliente, vira (ou reaproveita) um lead do funil de vendas
  if v_cli is null then
    select id into v_lead from leads
     where fone_chave(telefone) = v_chave
       and etapa not in ('fechado','perdido')
     order by criado_em desc limit 1;
    if v_lead is null then
      insert into leads (nome, telefone, beneficio_interesse, origem, etapa, obs)
      values (coalesce(nullif(trim(p_nome),''), 'WhatsApp ' || p_telefone),
              p_telefone, p_beneficio, 'whatsapp', 'novo',
              'Entrou pelo WhatsApp (SMBot).')
      returning id into v_lead;
      v_novo := true;
    end if;
  end if;

  -- a mensagem entra no histórico; mandar duas vezes a mesma não duplica
  if p_texto is not null and trim(p_texto) <> '' then
    insert into conversas (cliente_id, telefone, plataforma, externo_id,
                           de_cliente, atendente, texto)
    values (v_cli, p_telefone, 'whatsapp', p_externo_id,
            coalesce(p_de_cliente, true), p_atendente, p_texto)
    on conflict (externo_id) do nothing
    returning id into v_conv;
  end if;

  return jsonb_build_object('ok', true, 'cliente_id', v_cli, 'lead_id', v_lead,
                            'conversa_id', v_conv, 'lead_novo', v_novo);
end $$;

revoke all on function smbot_entrada(text,text,text,text,text,boolean,text,text) from public;
-- fechada a anon e authenticated em 10.12.2026 (f999z_smbot_fechado)

-- ── O webhook do SMBot manda o contato, não a mensagem ────────────────────
-- Resposta do suporte deles (06.08.2026): existe webhook, mas ele NÃO carrega
-- o conteúdo da mensagem — só quem falou. Então esta integração não é
-- histórico de conversa: é AVISO DE QUE ALGUÉM PROCUROU O ESCRITÓRIO. O texto
-- continua no painel do SMBot, e é lá que se lê.
--
-- E o corpo do webhook tem formato deles, não nosso: `smbot_entrada` acima
-- exige parâmetros com os nossos nomes, o que só serve se o SMBot deixar
-- montar o JSON. Esta porta aqui aceita QUALQUER corpo e procura telefone e
-- nome onde quer que estejam, inclusive dentro de objetos aninhados.
create or replace function jsonb_achar(p jsonb, chaves text[], padrao text default null)
returns text
language plpgsql immutable as $$
declare k text; v jsonb; r text;
begin
  if p is null then return null; end if;
  if jsonb_typeof(p) = 'object' then
    -- as chaves DESTE nível primeiro: em {"contato":{"nome":…},"nome":…} o
    -- raso ganha do fundo, senão a busca desce e traz o campo errado
    for k, v in select key, value from jsonb_each(p) loop
      if lower(regexp_replace(k, '[^a-zA-Z]', '', 'g')) = any (chaves)
         and jsonb_typeof(v) in ('string','number') then
        r := v #>> '{}';
        if r is not null and (padrao is null or r ~ padrao) then return r; end if;
      end if;
    end loop;
    for k, v in select key, value from jsonb_each(p) loop
      if jsonb_typeof(v) in ('object','array') then
        r := jsonb_achar(v, chaves, padrao);
        if r is not null then return r; end if;
      end if;
    end loop;
  elsif jsonb_typeof(p) = 'array' then
    for v in select value from jsonb_array_elements(p) loop
      r := jsonb_achar(v, chaves, padrao);
      if r is not null then return r; end if;
    end loop;
  end if;
  return null;
end $$;

-- quantas vezes o prospecto já bateu na porta, e quando foi a última
alter table leads add column if not exists ultimo_contato timestamptz;
alter table leads add column if not exists contatos integer not null default 0;
create index if not exists conversas_fone on conversas (telefone, criado_em desc);

create or replace function smbot_contato(payload jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_tok text; v_fone text; v_nome text; v_texto text; v_ext text; v_chave text;
  v_cli uuid; v_lead uuid; v_conv uuid; v_novo boolean := false; v_reg boolean := false;
  -- telefone: qualquer coisa com 8 a 15 algarismos, pontuada de qualquer jeito
  pad_fone constant text := '^[^0-9]*([0-9][^0-9]*){8,15}$';
  pad_letra constant text := '[A-Za-zÀ-ÿ]';   -- nome tem letra; id de contato não
begin
  -- o token pode vir no corpo ou no cabeçalho — se o webhook deles não deixar
  -- mexer no JSON, quase sempre deixa acrescentar um cabeçalho
  v_tok := coalesce(
    jsonb_achar(payload, array['token','ptoken','secret','segredo','chave','apikey']),
    nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-smbot-token');
  if v_tok is null or v_tok <> (select token from integracao_token where nome='smbot') then
    return jsonb_build_object('ok', false, 'erro', 'token inválido');
  end if;

  -- duas passadas: os nomes inequívocos primeiro, os ambíguos depois
  v_fone := coalesce(
    jsonb_achar(payload, array['telefone','phone','celular','whatsapp','msisdn','waid','fone'], pad_fone),
    jsonb_achar(payload, array['numero','number','from','remetente','contato','contact'], pad_fone));
  v_nome := coalesce(
    jsonb_achar(payload, array['nome','name','pushname','nomecontato','contactname','nomedocontato'], pad_letra),
    jsonb_achar(payload, array['contato','contact','cliente','fullname','displayname'], pad_letra));
  -- se um dia o SMBot passar a mandar o conteúdo, ele já entra sem mexer aqui
  v_texto := jsonb_achar(payload, array['mensagem','message','texto','text','body','conteudo','content','msg'], '.');
  -- 'id' puro NÃO entra: no webhook de contato ele é o id da PESSOA, e usá-lo
  -- como chave de mensagem faria todo contato dela virar um só registro
  v_ext := jsonb_achar(payload, array['messageid','idmensagem','externoid','protocolo','ticket','msgid','idmsg'], '.');

  v_chave := fone_chave(v_fone);
  if v_chave = '' or length(v_chave) < 8 then
    return jsonb_build_object('ok', false, 'erro', 'telefone não encontrado no corpo enviado');
  end if;

  select id into v_cli from clientes where fone_chave(telefone) = v_chave limit 1;
  if v_cli is null then
    select id into v_lead from leads
     where fone_chave(telefone) = v_chave and etapa not in ('fechado','perdido')
     order by criado_em desc limit 1;
    if v_lead is null then
      insert into leads (nome, telefone, origem, etapa, obs)
      values (coalesce(nullif(trim(v_nome),''), 'WhatsApp ' || v_fone), v_fone,
              'whatsapp', 'novo', 'Falou no WhatsApp (SMBot). A conversa está no painel do SMBot.')
      returning id into v_lead;
      v_novo := true;
    end if;
  end if;

  if v_texto is not null and trim(v_texto) <> '' then
    insert into conversas (cliente_id, telefone, plataforma, externo_id, de_cliente, texto)
    values (v_cli, v_fone, 'whatsapp', v_ext, true, v_texto)
    on conflict (externo_id) do nothing
    returning id into v_conv;
    v_reg := v_conv is not null;
  -- sem conteúdo, o que se registra é a PASSAGEM — e uma a cada 10 minutos,
  -- senão uma conversa de dez mensagens vira dez linhas iguais dizendo "falou"
  elsif not exists (select 1 from conversas
                     where fone_chave(telefone) = v_chave
                       and criado_em > now() - interval '10 minutes') then
    insert into conversas (cliente_id, telefone, plataforma, externo_id, de_cliente, texto)
    values (v_cli, v_fone, 'whatsapp', v_ext, true, null)
    returning id into v_conv;
    v_reg := true;
  end if;

  if v_lead is not null then
    update leads set ultimo_contato = now(), atualizado_em = now(),
                     contatos = contatos + (case when v_reg then 1 else 0 end)
     where id = v_lead;
  end if;

  return jsonb_build_object('ok', true, 'cliente_id', v_cli, 'lead_id', v_lead,
                            'lead_novo', v_novo, 'registrado', v_reg,
                            'com_texto', v_texto is not null);
end $$;

revoke all on function smbot_contato(jsonb) from public;
-- fechada a anon e authenticated em 10.12.2026 (f999z_smbot_fechado)

-- ── Como cada lista aparece ──────────────────────────────────────────────
-- Fundo e posição no menu. É preferência DO ESCRITÓRIO, não de cada um:
-- todo mundo enxerga a mesma tela, e quem descreve "a lista amarela" por
-- telefone está falando da mesma lista que o outro vê.
--   chave  -> a visão: 'meudia', 'fase:inss', 'calendario'…
--   fundo  -> hex (#FDF9E2), gradiente CSS, ou a URL de uma imagem
create table if not exists lista_pref (
  chave      text primary key,
  fundo      text,
  ordem      int,
  atualizado timestamptz not null default now()
);

-- ── Ajustes do escritório ────────────────────────────────────────────────
-- Configuração que vale para TODO MUNDO e mora no banco, não no navegador:
-- quem trocar de máquina não reconfigura nada. Hoje guarda 'smbot_url', o
-- endereço do painel de atendimento do WhatsApp embutido na aba 💬.
-- (O endereço do próprio Supabase é a exceção que não cabe aqui: sem ele o
-- navegador não sabe nem onde é o banco. Esse continua no navegador.)
create table if not exists config_app (
  chave      text primary key,
  valor      text,
  atualizado timestamptz not null default now()
);

-- imagens de fundo: papel de parede, não documento de cliente — pode ser
-- bucket público, e precisa ser, para o CSS conseguir carregar a imagem
insert into storage.buckets (id, name, public)
  values ('fundos','fundos',true)
  on conflict (id) do update set public = true;
do $$
declare a text;
begin
  foreach a in array array['ler','enviar','apagar'] loop
    execute format('drop policy if exists fundos_%s on storage.objects', a);
  end loop;
end $$;
create policy fundos_ler on storage.objects for select to public
  using (bucket_id = 'fundos');
create policy fundos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'fundos');
create policy fundos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fundos');

-- o bucket, privado. Rodar de novo não duplica nem volta a ser público.
insert into storage.buckets (id, name, public)
  values ('anexos','anexos',false)
  on conflict (id) do update set public = false;

-- quem está logado no CRM usa o bucket; anônimo não toca em nada
do $$
declare a text;
begin
  foreach a in array array['ler','enviar','apagar'] loop
    execute format('drop policy if exists anexos_%s on storage.objects', a);
  end loop;
end $$;
create policy anexos_ler on storage.objects for select to authenticated
  using (bucket_id = 'anexos');
create policy anexos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'anexos');
create policy anexos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'anexos');

-- ── Rotina do escritório (tarefas recorrentes, não são de cliente) ────────
-- "Conferir a caixa de e-mail toda manhã", "fechar o caixa toda sexta",
-- "conferir o DOU todo dia útil". Cada uma tem dono e volta sozinha no
-- próximo dia programado — o colaborador só marca "já fiz".
--
-- Quando ela é devida:
--   dias_semana vazio e dia_mes nulo -> todo dia
--   dias_semana [1,2,3,4,5]          -> dias úteis (0=domingo … 6=sábado)
--   dias_semana [1]                  -> toda segunda-feira
--   dia_mes 5                        -> todo dia 5 (ou no último dia do mês,
--                                       quando o mês não tem esse dia)
create table if not exists rotinas (
  id             uuid primary key default gen_random_uuid(),
  titulo         text not null,
  detalhe        text,
  responsavel_id uuid references colaboradores(id) on delete set null,
  dias_semana    jsonb not null default '[]'::jsonb,
  dia_mes        int,
  ativo          boolean not null default true,
  criada_em      timestamptz not null default now()
);
create index if not exists rotinas_resp on rotinas (responsavel_id) where ativo;

-- uma linha por rotina/dia concluído: é o que faz a rotina sumir hoje e
-- voltar amanhã, e também o histórico de quem fez o quê
create table if not exists rotinas_feitas (
  rotina_id      uuid not null references rotinas(id) on delete cascade,
  dia            date not null,
  colaborador_id uuid references colaboradores(id) on delete set null,
  feito_em       timestamptz not null default now(),
  primary key (rotina_id, dia)
);

-- ── Produção de cada órgão julgador (painel Justiça em Números do CNJ) ────
-- Alimenta a previsão de julgamento: o painel do TRF3 dá a POSIÇÃO na fila
-- e este dá a VELOCIDADE do gabinete, então a estimativa já sai na primeira
-- consulta, sem esperar semanas medindo a fila.
create table if not exists orgao_producao (
  tribunal               text not null,
  grau                   text not null,
  orgao                  text not null,
  julgados_ano_anterior  int,
  julgados_ano_atual     int,
  conclusos_julgamento   int,
  dias_medios_julgamento int,        -- distribuição -> julgamento (oficial)
  atualizado_em          date not null default current_date,
  primary key (tribunal, grau, orgao)
);

-- ── Fila do INSS por serviço e UF (dados abertos, retrato mensal) ─────────
create table if not exists inss_fila (
  servico      text not null,
  uf           text not null,          -- UF da unidade, ou 'BR' para o país
  pendentes    int  not null,
  dias_mediana int,
  dias_p90     int,
  referencia   date not null,          -- data do retrato (não é a de hoje)
  atualizado_em date not null default current_date,
  primary key (servico, uf)
);

-- Mover de lista pedido no app (botão direito → "Mover para…"):
-- escrever_todo.py recria a tarefa na lista nova do To Do (o Graph não tem
-- "mover"), apaga a antiga, atualiza todo_task_id/origem_lista e limpa isto.
alter table casos add column if not exists mover_para text;

-- Protocolos do INSS citados nos andamentos ("protocolo 210987654321").
-- Extraídos automaticamente; a pesquisa encontra o cliente pelo número —
-- útil quando o INSS avisa só "concluído o protocolo X" sem outros dados.
alter table casos add column if not exists protocolos jsonb not null default '[]';

-- ── Vínculos entre clientes (parentes/amigos — o antigo checklist do To Do)
create table if not exists vinculos (
  id         uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id) on delete cascade,
  ligado_a   uuid not null references clientes(id) on delete cascade,
  relacao    text,                                  -- "esposa", "irmão", "amigo indicou"...
  unique (cliente_id, ligado_a)
);
create index if not exists vinculos_ligado on vinculos (ligado_a);

-- ── Frases prontas dos andamentos (os padrões que a equipe sempre escreve)
create table if not exists frases_prontas (
  id        uuid primary key default gen_random_uuid(),
  texto     text not null unique,
  categoria text
);
alter table frases_prontas add column if not exists categoria text;
insert into frases_prontas (texto) values
  ('Perícia médica agendada no dia __/__/____ às __:__ no INSS de ____.'),
  ('Perícia judicial agendada no dia __/__/____ às __:__ em ____.'),
  ('Audiência agendada no dia __/__/____ às __:__ .'),
  ('Avaliação social agendada no dia __/__/____ às __:__ no INSS de ____.'),
  ('Exigência do INSS: apresentar ____ até __/__/____.'),
  ('Requerimento protocolado. Protocolo nº ____.'),
  ('Recurso protocolado. Protocolo nº ____.'),
  ('Benefício concedido. 🎉'),
  ('Benefício indeferido. Motivo: ____.'),
  ('Cliente orientado por telefone sobre ____.'),
  ('Documentos recebidos do cliente: ____.')
on conflict (texto) do nothing;
-- as frases são a taquigrafia INTERNA do composer; a categoria organiza a lista
update frases_prontas set categoria='Agendamentos' where categoria is null
   and (texto like 'Perícia%' or texto like 'Audiência%' or texto like 'Avaliação%');
update frases_prontas set categoria='Protocolos' where categoria is null
   and (texto like 'Requerimento%' or texto like 'Recurso%' or texto like 'Exigência%');
update frases_prontas set categoria='Resultados' where categoria is null and texto like 'Benefício%';
update frases_prontas set categoria='Contato' where categoria is null;

-- mensagens PARA O CLIENTE (WhatsApp): tom do escritório, já com {primeiro_nome}
-- e {beneficio} preenchidos na hora. O que é interno fica nas frases; o que
-- vai para o cliente mora aqui — misturar os dois foi o erro da primeira versão.
insert into modelos_mensagem (titulo, texto, contexto) values
('Sem novidade — processo em análise',
E'Olá, {primeiro_nome}! Passando para avisar que seu processo continua em análise — sem novidade por enquanto. Assim que houver movimentação, a gente te avisa por aqui. 🙏',
 'geral'),
('Pedido protocolado no INSS',
E'Olá, {primeiro_nome}! Seu pedido de {beneficio} foi protocolado junto ao INSS. ✅\n\nAgora é aguardar a análise — o escritório acompanha de perto e te avisa de cada movimentação.',
 'protocolo'),
('Recurso protocolado',
E'Olá, {primeiro_nome}! O recurso foi protocolado. ✅\n\nO prazo de julgamento varia, mas estamos de olho e te avisamos assim que sair a decisão.',
 'protocolo'),
('Benefício concedido 🎉',
E'Ótima notícia, {primeiro_nome}! 🎉 Seu benefício foi CONCEDIDO.\n\nVamos te chamar para explicar os próximos passos e conferir os valores. Parabéns pela conquista!',
 'resultado'),
('Pedido indeferido — vamos recorrer',
E'Olá, {primeiro_nome}. Infelizmente o INSS indeferiu o pedido. 😔\n\nCalma: isso é mais comum do que parece, e já estamos analisando o recurso. Em breve te explicamos o próximo passo.',
 'resultado'),
('Pedir documentos',
E'Olá, {primeiro_nome}! Para dar andamento no seu caso, precisamos de alguns documentos.\n\nPode mandar foto por aqui mesmo — desde que dê para ler, serve. 📎',
 'documentos'),
('Documentos recebidos',
E'{primeiro_nome}, recebemos seus documentos — obrigado! ✅\n\nSe faltar alguma coisa, a gente te avisa por aqui.',
 'documentos')
on conflict (titulo) do nothing;

-- ── Motivos prontos do "Lembrar em" (minerados do histórico real do To Do) ─
-- Editáveis no próprio app (✎ editar): criar, renomear, desativar e escolher
-- em quais listas cada um aparece. `listas` = fases onde o motivo é mostrado
-- (lista vazia = aparece em todas). `seed` marca os de fábrica: re-rodar o
-- schema NÃO desfaz as suas edições nem ressuscita os desativados.
create table if not exists lembrar_motivos (
  id     uuid primary key default gen_random_uuid(),
  grupo  text not null default '🙋 Cliente',
  texto  text not null,
  listas jsonb not null default '[]'::jsonb,
  ordem  int not null default 0,
  ativo  boolean not null default true,
  seed   text unique
);
insert into lembrar_motivos (grupo, texto, listas, ordem, seed) values
  ('🌻 INSS','Em análise — verificar novamente','["inss"]',1,'inss-analise'),
  ('🌻 INSS','Benefício concedido — verificar HISCRE','["inss"]',2,'inss-concedido-hiscre'),
  ('🌻 INSS','HISCRE ainda não disponível — conferir de novo','["inss"]',3,'inss-hiscre-indisponivel'),
  ('🌻 INSS','Pedir prorrogação do benefício','["inss"]',4,'inss-prorrogacao'),
  ('🌻 INSS','Prorrogação ainda não disponível — tentar de novo','["inss"]',5,'inss-prorrogacao-indisponivel'),
  ('🌻 INSS','Verificar resultado da perícia','["inss","judicial"]',6,'inss-pericia'),
  ('🌻 INSS','Verificar resposta da exigência','["inss"]',7,'inss-exigencia'),
  ('🌻 INSS','Verificar resposta da ouvidoria','["inss","conselho"]',8,'inss-ouvidoria'),
  ('🌻 INSS','Solicitar o benefício nesta data','["escritorio","peticao_inicial","aposentadoria_futura"]',9,'inss-solicitar'),
  ('💰 Pagamento','Verificar previsão de pagamento (HISCRE)','["inss","pagamento"]',10,'pag-previsao'),
  ('💰 Pagamento','Conferir se o pagamento caiu','["pagamento"]',11,'pag-caiu'),
  ('⚖️ Judicial','Verificar movimentação do processo','["judicial"]',12,'jud-movimentacao'),
  ('⚖️ Judicial','Sem alteração no recurso — conferir de novo','["conselho"]',13,'jud-recurso'),
  ('⚖️ Judicial','Verificar trânsito em julgado','["judicial"]',14,'jud-transito'),
  ('🙋 Cliente','Cobrar documentos do cliente','[]',15,'cli-documentos'),
  ('🙋 Cliente','Cliente não retornou — tentar novo contato','[]',16,'cli-retorno'),
  ('🙋 Cliente','Verificar resposta do e-mail','[]',17,'cli-email'),
  ('🙋 Cliente','Agendar atendimento presencial','[]',18,'cli-atendimento'),
  ('🙋 Cliente','Avisar o cliente do resultado','[]',19,'cli-avisar'),
  ('🙋 Cliente','Verificar senha do Meu INSS','[]',20,'cli-senha'),
  ('🙋 Cliente','Último dia do prazo','[]',21,'cli-prazo')
on conflict (seed) do nothing;

-- ── Modelos de mensagem (copiar e mandar ao cliente) ──────────────────────
-- Espaços reservados preenchidos pelo app: {nome} {primeiro_nome} {data}
-- {hora} {local} {prazo}
create table if not exists modelos_mensagem (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null unique,
  texto     text not null,
  contexto  text not null default 'geral'   -- pericia | audiencia | exigencia | geral
);

insert into modelos_mensagem (titulo, contexto, texto) values
  ('Lembrete de perícia', 'pericia',
   'Olá, {primeiro_nome}! Tudo bem? Passando para lembrar da sua perícia do INSS: dia {data}, às {hora}, em {local}. Chegue uns 30 minutos antes e leve um documento com foto e todos os exames, laudos e receitas médicas que tiver, mesmo os antigos. Qualquer dúvida é só chamar por aqui. — Escritório Paulo R. Tercini Filho'),
  ('Lembrete de audiência', 'audiencia',
   'Olá, {primeiro_nome}! Lembrando da sua audiência: dia {data}, às {hora}, em {local}. Chegue com antecedência e traga documento com foto. Se tiver qualquer imprevisto, nos avise o quanto antes. — Escritório Paulo R. Tercini Filho'),
  ('Exigência do INSS', 'exigencia',
   'Olá, {primeiro_nome}! O INSS pediu uma providência no seu processo (chama-se exigência) e temos até {prazo} para cumprir. Precisamos da sua ajuda com o seguinte: '),
  ('Solicitação de documentos', 'geral',
   'Olá, {primeiro_nome}! Para dar andamento ao seu processo, precisamos que nos envie: . Pode mandar foto por aqui mesmo, desde que esteja legível. Obrigado!'),
  ('Benefício deferido', 'geral',
   'Olá, {primeiro_nome}! Temos uma ótima notícia: seu benefício foi CONCEDIDO! 🎉 Em breve entraremos em contato para explicar os próximos passos e os valores. Parabéns pela conquista!'),
  ('Boas-vindas (novo cliente)', 'geral',
   'Olá, {primeiro_nome}! Seja bem-vindo(a) ao escritório Paulo R. Tercini Filho. Seu caso já está registrado em nosso sistema e vamos te manter informado(a) de cada andamento por aqui. Qualquer dúvida, é só chamar.')
on conflict (titulo) do nothing;

-- ── Sugestões do Claude (automação com aprovação humana) ──────────────────
-- A rotina diária grava aqui; a equipe aceita/descarta na visão 🤖 do app.
create table if not exists sugestoes (
  id         uuid primary key default gen_random_uuid(),
  caso_id    uuid references casos(id) on delete cascade,
  tipo       text not null,          -- exigencia | prazo | pericia | proximo_passo | mensagem
  titulo     text not null,
  texto      text not null,          -- o que o Claude sugere (andamento, mensagem, alerta)
  dados      jsonb not null default '{}'::jsonb,   -- ex.: {"exigencia_prazo": "2026-09-01"}
  criado_em  timestamptz not null default now(),
  status     text not null default 'pendente'      -- pendente | aceita | descartada
             check (status in ('pendente','aceita','descartada')),
  decidido_por uuid references colaboradores(id),
  decidido_em  timestamptz
);
create index if not exists sugestoes_pend on sugestoes (status) where status = 'pendente';

-- ── Menções (@Nome dentro de um andamento -> pendência na caixa de entrada) ─
create table if not exists mencoes (
  id           uuid primary key default gen_random_uuid(),
  de_id        uuid references colaboradores(id),
  para_id      uuid not null references colaboradores(id),
  caso_id      uuid references casos(id) on delete cascade,
  andamento_id uuid references andamentos(id) on delete cascade,
  texto        text not null,
  criado_em    timestamptz not null default now(),
  lida_em      timestamptz
);
create index if not exists mencoes_caixa on mencoes (para_id) where lida_em is null;

-- ── Vendas: funil de prospectos (leads) ───────────────────────────────────
-- Etapas: novo -> atendimento -> viabilidade -> proposta -> fechado | perdido.
-- Ao fechar, vira cliente + caso (cliente_id preenchido).
create table if not exists leads (
  id                 uuid primary key default gen_random_uuid(),
  nome               text not null,
  telefone           text,
  beneficio_interesse text,
  origem             text,          -- indicação | site | redes sociais | anúncio | outro
  etapa              text not null default 'novo'
                     check (etapa in ('novo','atendimento','viabilidade','proposta','fechado','perdido')),
  obs                text,
  motivo_perda       text,
  responsavel_id     uuid references colaboradores(id),
  cliente_id         uuid references clientes(id),
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);
create index if not exists leads_etapa on leads (etapa);

-- ── Documentos por benefício (carta para o cliente providenciar) ──────────
-- Conteúdo editável no app; espelhar/atualizar com o texto do site interno
-- (advprevidenciaria.netlify.app). {itens} são uma linha por documento.
create table if not exists documentos_beneficio (
  id        uuid primary key default gen_random_uuid(),
  beneficio text not null unique,   -- mesmo nome usado nos casos
  itens     text not null,          -- um documento por linha
  observacoes text
);

-- Catálogo COMPLETO de documentos por benefício — espelho do site interno
-- (advprevidenciaria.netlify.app, "Documentos para Solicitar aos Clientes").
-- Linhas "▸ Título" são cabeçalhos de seção (não viram item de checklist).
-- Re-rodar o schema ATUALIZA as listas para a versão do site.
alter table documentos_beneficio add column if not exists extras text;
insert into documentos_beneficio (beneficio, itens, extras, observacoes) values
  (E'Apos. Tempo de Contribuição', E'RG, CNH ou CIN — Original e cópia\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Vínculos CLT e trabalho urbano\nCarteira de Trabalho (CTPS) — todas as páginas com registros\nExtratos do FGTS — um por empresa, com datas de admissão e demissão\nTermos de rescisão (TRCT) ou comprovante de rescisão contratual\nContrato individual de trabalho\nFicha de Registro de Empregados ou Livro de Registro — cópia autenticada\nHolerites (contracheques) do período\nAcordo coletivo de trabalho — se contiver dados do vínculo\nRAIS — Relação Anual de Informações Sociais\nSentença trabalhista com reconhecimento de vínculo\nExtrato do CNIS atualizado — seu advogado pode obter e identificar divergências\nDTC — Declaração de Tempo de Contribuição emitida pelo INSS\n▸ Autônomo, CI e MEI\nComprovantes de GPS (guias ao INSS) — com autenticação bancária\nDAS do MEI recolhido — se houve período como Microempreendedor\nNotas fiscais emitidas em nome do contribuinte individual\nContratos de prestação de serviço com empresa ou pessoa física\nRPA — Recibo de Prestação de Serviços emitido pelo contratante\nDeclaração de IR com renda de trabalho autônomo ou pró-labore\nGFIP com informação de remuneração de CI prestando serviço a empresa\nInscrição em órgão de fiscalização profissional (CRM, OAB, CREA, CRC)\nContrato social ou alteração contratual registrada em Junta Comercial\nCCMEI — Certificado de Microempreendedor Individual\nAlvará de funcionamento ou licença municipal\n▸ Períodos rurais\nCertidão de casamento com qualificação de lavrador(a)\nCertidão de nascimento dos filhos com qualificação rural dos pais\nTítulo de eleitor antigo com profissão de agricultor(a)\nDAP ou CAF — Declaração de Aptidão ao Pronaf\nBloco de notas do produtor rural\nContrato de arrendamento, parceria ou comodato rural\nCCIR — Certificado de Cadastro de Imóvel Rural ou documento do INCRA\nITR — comprovante de pagamento do Imposto Territorial Rural\nNotas fiscais de venda de produção rural\nFicha de associado em sindicato de trabalhadores rurais\nComprovante de empréstimo bancário rural (Pronaf, Agro Amigo)\nDocumentos rurais no nome do cônjuge (Tema 327 TNU) — traga certidão de casamento\nAutodeclaração de segurado especial — seu advogado orienta o preenchimento\n▸ Atividade especial e PPP\nPPP (Perfil Profissiográfico Previdenciário) — obrigatório a partir de 01/01/2004\nPPP eletrônico (eSocial) — para períodos a partir de 01/01/2023\nFormulário SB-40 ou DISES BE 5235 — trabalhos até 13/10/1996\nFormulário DSS-8030 ou DIRBEN 8030 — trabalhos de 14/10/1996 a 31/12/2003\nLTCAT — Laudo Técnico de Condições Ambientais do Trabalho\nPPRA ou PGR — Programa de Prevenção/Gerenciamento de Riscos\nPCMSO — Programa de Controle Médico de Saúde Ocupacional\nLaudo de insalubridade ou periculosidade de reclamação trabalhista\nFicha de entrega de EPI com assinatura do empregado\nSentença trabalhista reconhecendo atividade especial\n▸ Períodos com deficiência (LC 142/2013)\nLaudo médico com diagnóstico (CID) e descrição das limitações funcionais — o que a deficiência impede ou dificulta no dia a dia\nRelatório do médico especialista — impacto na rotina, trabalho e vida social\nExames que comprovam a deficiência — específicos do tipo de impedimento\nDocumentos que comprovem a DATA DE INÍCIO da deficiência — quanto mais antigo, melhor\nLaudos de outros profissionais (psicólogo, terapeuta, fisioterapeuta, fonoaudiólogo)\nLaudo do Detran de habilitação especial — se houver\nHistórico de internações, cirurgias e tratamentos\nCarteira de Passe Livre (Lei 8.899/94) — se houver\nCOLUNA — RM da coluna seriada, ENMG, laudo ortopedista/neurocirurgião com CIDs (M51.1, M47.8, M48.0), receituários de gabapentina/pregabalina, relatório cirúrgico se houve\nJOELHO — RM do joelho, radiografia com carga, goniometria, laudo ortopedista com CID (M23.5, S83.5, M17), relatório cirúrgico se houve\nOMBRO — RM do ombro, goniometria de elevação/abdução/rotações, laudo ortopedista com CID (M75.1, M75.0), relatório cirúrgico se houve\nAUDITIVA — audiometria tonal e vocal (500, 1k, 2k, 3k Hz), laudo ORL com CID H90/H91, BERA, relatório fonoaudiológico, prescrição de AASI ou implante coclear\nVISUAL — acuidade visual com correção, campimetria, laudo oftalmológico com CID, OCT se indicado\nINTELECTUAL/MENTAL/AUTISMO — laudo psiquiátrico ou neurológico, avaliação neuropsicológica, relatório APAE/CAPS\n▸ Acerto de CNIS\nGPS com autenticação bancária visível — para corrigir recolhimento\nExtrato analítico do FGTS por empresa — para incluir vínculo ausente\nHolerite do período com divergência no CNIS\nTRCT — Termo de Rescisão Contratual — para corrigir data de saída\nDeclaração de sócio ou ex-sócio de empresa extinta\nComprovante com número do recibo eletrônico do eSocial\n▸ Servidor público\nCertidão de Tempo de Contribuição (CTC) — emitida pelo órgão público competente\n▸ Comprovação de jornada efetiva (horas extras habituais)\nFolhas de ponto ou cartões eletrônicos de ponto do período\nHolerites e contracheques mostrando pagamento habitual de horas extras\nRegistro Eletrônico de Ponto (REP) emitido pela empresa\nAcordo coletivo ou convenção coletiva com previsão de jornada estendida (12x36, 8x12)\nContrato individual de trabalho com previsão da jornada\nEventos do eSocial S-2240 e S-2400 — para vínculos a partir de setembro de 2019\nDeclaração formal da empresa atestando a jornada habitual e a habitualidade das horas extras\nSentença ou acordo homologado em Reclamação Trabalhista reconhecendo horas extras habituais (Tema 132 TST)\nAta de audiência trabalhista com confissão da empresa sobre a jornada\nEscalas oficiais de turno — plantões, revezamento 12x36, escala rodoviária\nCTPS com anotação da jornada\nDiário de bordo ou ficha de viagem — motoristas profissionais\nRecibos de pagamento de adicional noturno habitual', E'Para o pedido de aposentadoria por tempo de contribuição, reúna os documentos abaixo e traga para a consulta antes de qualquer atendimento no INSS. A lista segue os arts. 46 e 48 da IN 128/2022.\n\n⚠️ Antes do protocolo, seu advogado verificará o CNIS completo. Períodos faltando ou com divergência precisam ser regularizados primeiro — o recolhimento de nova GPS não resolve por si só.\n\nℹ️ Quem não tinha os requisitos em novembro de 2019 está nas regras de transição. Seu advogado identificará a mais vantajosa para você.'),
  (E'Apos. por Idade', E'RG, CNH ou CIN — Original e cópia\nCertidão de nascimento ou casamento — Para comprovar a sua idade\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'Carteira de Trabalho (CTPS) — Todas as páginas com registros\nExtratos do FGTS por empresa — Com datas de admissão e demissão\nTermos de rescisão (TRCT)\nExtrato do CNIS atualizado\nComprovantes de GPS recolhidas — Com autenticação bancária — código 1163 (CI), 1007 (CI empresa encerrada) ou DAS do MEI\nInscrição em órgão de fiscalização profissional — CRM, OAB, CREA, CRC, COREN etc.\nContrato social ou alteração contratual registrada em Junta Comercial ou Cartório\nCCMEI — Certificado de Microempreendedor Individual — Portal do Empreendedor\nAlvará de funcionamento ou licença municipal\nRPA — Recibo de Prestação de Serviços emitido pelo contratante\nDeclaração de Imposto de Renda com renda de trabalho autônomo ou pró-labore\nContrato de prestação de serviço com empresa ou pessoa física\nNotas fiscais emitidas em nome do contribuinte individual\nExtrato de pagamento de cooperativa de trabalho\nGFIP com informação de remuneração de CI prestando serviço a empresa\nInscrição no ISS municipal ou Cadastro de Contribuintes Mobiliários\nDocumentos que caracterizem atividade de sócio — Atas de reunião, balanços, declarações da empresa\nDTC — Declaração de Tempo de Contribuição emitida pelo INSS', E'Para a aposentadoria por idade, reúna os documentos abaixo e consulte seu advogado antes de qualquer atendimento no INSS. Os documentos variam conforme você foi empregado CLT, autônomo ou empresário.\n\nℹ️ A aposentadoria por idade exige um número mínimo de contribuições (carência). Seu advogado verifica se você já atingiu esse número e se há períodos para regularizar no CNIS antes do pedido.'),
  (E'Rural', E'RG, CNH ou CIN — Original e cópia\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral\nCarteira de Trabalho (CTPS) — Todas as páginas com registros — inclusive vínculos urbanos intercalados com períodos rurais', E'Contrato de arrendamento, parceria, meação ou comodato rural — Inciso I — somente vale a partir da data do registro ou reconhecimento de firma em cartório\nEscritura pública de imóvel rural — Inciso XXI\nTítulo de propriedade de imóvel rural — Inciso XXVI\nTítulo de aforamento — Inciso XXXIV\nLicença de ocupação ou permissão do INCRA — assentados do programa de reforma agrária — Inciso VIII\nCCIR — Certificado de Cadastro de Imóvel Rural ou outro documento do INCRA — Inciso VIII\nITR — comprovante de pagamento do Imposto Territorial Rural (DIAC / DIAT) — Inciso IX\nDAP — Declaração de Aptidão ao Pronaf — Inciso II — ou documento substituto (CAF)\nBloco de notas do produtor rural — Inciso III\nNotas fiscais de entrada de mercadorias emitidas pela empresa que comprou sua produção — Inciso IV — com seu nome como vendedor\nDocumentos fiscais de entrega de produção a cooperativa ou entreposto de pescado — Inciso V — com seu nome como vendedor ou consignante\nComprovantes de recolhimento de contribuição ao INSS sobre a comercialização da produção — Inciso VI\nDeclaração do Imposto de Renda com renda de produção rural — Inciso VII\nRecibo de compra de implementos ou insumos agrícolas — Inciso XXVII — sementes, defensivos, ferramentas\nComprovante de empréstimo bancário para atividade rural — Inciso XXVIII — Pronaf, Agro Amigo, etc.\nComprovante de assistência técnica ou extensão rural recebida — Inciso XX — EMATER, EMBRAPA, Senar\nFicha de inscrição ou registro sindical no Sindicato de Trabalhadores Rurais — Inciso XXIX\nComprovante de pagamento de contribuição ao Sindicato Rural ou associação de produtores — Incisos XXIX e XXX\nFicha de associado em cooperativa agrícola ou de pesca — Inciso XVIII\nRegistro em documentos de associações de produtores rurais, comunitárias, recreativas ou religiosas — Inciso XXXIII\nComprovante de participação em programas governamentais para a área rural — Inciso XIX — Bolsa Verde, PAA, PNAE, etc.\nCertidão de casamento civil ou religioso — Inciso XI — com profissão de agricultor/lavrador\nCertidão de nascimento ou batismo dos filhos — Inciso XII — com profissão dos pais como agricultor\nTítulo de eleitor antigo — Inciso XV — com endereço e profissão rural\nFicha de cadastro eleitoral ou certidão eleitoral — Inciso XV\nCertificado de alistamento militar ou quitação com o serviço militar — Inciso XVI — com qualificação rural\nProcuração — Inciso XIV — com qualificação como agricultor\nCertidão de tutela ou curatela — Inciso XIII — com qualificação rural\nRecibo de pagamento de contribuição federativa ou confederativa — Inciso XXII\nPublicação na imprensa ou informativos com referência à atividade rural — Inciso XXXI\nRegistro em processos administrativos ou judiciais como testemunha, autor ou réu — Inciso XXIII — com qualificação rural\nProntuário de posto de saúde, hospital ou UBS — Inciso XXIV — com endereço ou qualificação rural\nFicha do programa de agentes comunitários de saúde — Inciso XXIV\nFicha de atendimento médico ou odontológico — Inciso XXXV — com qualificação como agricultor\nCarteira de vacinação — Inciso XXV — com endereço na zona rural\nCartão da gestante — Inciso XXV — com qualificação rural\nComprovante de matrícula, ficha de inscrição em escola ou boletim escolar — Inciso XVII — do trabalhador ou dos filhos, com endereço ou escola rural\nRegistro em livros de entidades religiosas (batismo, crisma, casamento, sacramentos) — Inciso XXXII — com qualificação como agricultor\nDocumentos rurais no nome do cônjuge ou companheiro — Tema 327 TNU — valem como início de prova material para o outro cônjuge. Traga a certidão de casamento junto.\nProcesso administrativo de familiar já aposentado como segurado especial — Tema 327 TNU — prova emprestada de alta eficácia', E'Para a aposentadoria rural, o mais importante é comprovar que você trabalhou no campo. Reúna o máximo de documentos possível — mesmo os mais antigos ou incompletos podem ajudar. A lista abaixo segue o art. 116 da IN 128/2022 do INSS.\n\n⚠️ Os documentos dos grupos D, E e F precisam ter anotado o nome, a profissão como agricultor/lavrador ou o endereço rural para valer como prova. Sem isso, o INSS pode rejeitar.\n\n⚠️ Documentos no nome do marido, esposa, pais ou filhos que moram com você também podem ser usados (Tema 327 TNU). Traga tudo o que tiver — inclusive dos parentes.\n\n✅ O INSS realiza autodeclaração online pelo Meu INSS. Seu advogado prepara a declaração e reúne os documentos de ratificação antes do protocolo.\n\nℹ️ Não é necessário ter todos os documentos. Mesmo um ou dois documentos contemporâneos ao período de trabalho rural podem ser suficientes para garantir o benefício.'),
  (E'Apos. Especial', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'Carteira de Trabalho (CTPS) — Com os registros nos períodos de atividade especial\nExtrato do CNIS atualizado\nPPP (Perfil Profissiográfico Previdenciário) — Obrigatório a partir de 01/01/2004 — a empresa É OBRIGADA a fornecer. Para empregos a partir de 2023, o PPP é exclusivamente eletrônico (eSocial). Peça por escrito.\nSe a empresa fechou, informe seu advogado — Há procedimento específico para esses casos — é possível buscar LTCAT e outros documentos mesmo sem a empresa\nAté 13/10/1996 — formulário SB-40, DISES BE 5235, DSS-8030 ou DIRBEN 8030 — Emitido pela empresa ou preposto, acompanhado de CTPS com anotação da atividade\nDe 14/10/1996 a 31/12/2003 — formulário DIRBEN 8030 ou DSS-8030 — Deve ter sido emitido com base em LTCAT\nA partir de 18/07/2002 — PPP já era aceito como formulário de reconhecimento\nLTCAT — Laudo Técnico de Condições Ambientais do Trabalho — Emitido por médico do trabalho ou engenheiro de segurança — deve ter agente nocivo, concentração/intensidade, metodologia e data da avaliação\nPPRA (Programa de Prevenção de Riscos Ambientais) ou PGR (Programa de Gerenciamento de Riscos)\nPCMSO — Programa de Controle Médico de Saúde Ocupacional\nPCMAT — Programa de Condições e Meio Ambiente de Trabalho na Construção\nOutros laudos ambientais com os elementos do art. 276 da IN 128/2022\n[Jornada] Folhas de ponto ou cartões eletrônicos de ponto do período\n[Jornada] Holerites e contracheques mostrando pagamento habitual de horas extras\n[Jornada] Registro Eletrônico de Ponto (REP) emitido pela empresa\n[Jornada] Acordo coletivo ou convenção coletiva com previsão de jornada estendida (12x36, 8x12)\n[Jornada] Contrato individual de trabalho com previsão da jornada\n[Jornada] Eventos do eSocial S-2240 e S-2400 — para vínculos a partir de setembro de 2019\n[Jornada] Declaração formal da empresa atestando a jornada habitual e a habitualidade das horas extras\n[Jornada] Sentença ou acordo homologado em Reclamação Trabalhista reconhecendo horas extras habituais (Tema 132 TST)\n[Jornada] Ata de audiência trabalhista com confissão da empresa sobre a jornada\n[Jornada] Escalas oficiais de turno — plantões, revezamento 12x36, escala rodoviária\n[Jornada] CTPS com anotação da jornada\n[Jornada] Diário de bordo ou ficha de viagem — motoristas profissionais\n[Jornada] Recibos de pagamento de adicional noturno habitual', E'A aposentadoria especial é para quem trabalhou exposto a ruídos, substâncias químicas, calor ou agentes biológicos prejudiciais à saúde. O documento principal é o PPP. Os formulários aceitos variam conforme o período trabalhado (art. 272 da IN 128/2022).\n\n🚨 Sem o PPP, a chance de negativa é altíssima. Solicite à empresa por escrito antes de qualquer outra providência. Para vínculos a partir de 2023, o PPP é eletrônico (eSocial S-2240).\n\n⚠️ O LTCAT emitido em data anterior ou posterior ao período é aceito se a empresa informar expressamente que não houve alteração no ambiente de trabalho (art. 279 da IN 128/2022).\n\n⚠️ EPI NÃO neutraliza o direito para ruído acima do limite (Tema 555 STF). O Tema 1090 STJ reforça que para agentes cancerígenos, biológicos e cumulativos a alegação de eficácia de EPI é insuficiente. Os Pareceres Fundacentro nº 2/2025 e 3/2025 (Ofício 221/2025/PRES) ancoram a tese pró-segurado no Tema 383 TNU para agentes biológicos.\n\n⚠️ Motociclista profissional (motoboy, mototaxista, entregador) — atividade especial por periculosidade desde 09/05/2014 (Lei 12.997/2014), com NR-16 Anexo V e Portaria MTE 2.021/2025. Período anterior pode ser enquadrado por outras vias.\n\nℹ️ Conversão de tempo especial em tempo comum só vale para períodos até 13/11/2019 (EC 103/2019). Para períodos posteriores, é necessária aposentadoria especial pura. Informe seu advogado de todos os períodos.\n\n✅ Categoria profissional pré-1995 — quem exerceu profissão listada nos Decretos 53.831/64 e 83.080/79 antes de 28/04/1995 tem presunção de exposição (Súmula 198 TFR, Súmula 555 STJ). Não precisa de PPP nesse período.'),
  (E'Apos. por Incapacidade Permanente', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos gerais de incapacidade permanente\nLaudo do médico que acompanha — com CID, descrição do quadro e avaliação sobre capacidade de trabalho\nExames de imagem, laboratoriais e laudos\nHistórico de internações e cirurgias — com datas e local\nReceitas médicas antigas — mostram o histórico do tratamento\nRelatórios de especialistas — cardiologista, ortopedista, neurologista etc.\nCarteira de Trabalho (CTPS)\nExtrato do CNIS atualizado\nSe tiver auxílio-doença ativo, informe o número do benefício\nCAT (Comunicação de Acidente de Trabalho) — se a empresa registrou\nBoletim de ocorrência — se houve registro policial\n▸ Coluna vertebral — hérnia de disco, osteofitose, estenose, espondilose\nRessonância magnética (RM) da coluna — seriada (2+ exames em datas diferentes) para demonstrar persistência e irreversibilidade\nEletroneuromiografia (ENMG) — classificação do grau de radiculopatia (leve, moderado, severo, com ou sem denervação)\nLaudo do ortopedista ou neurocirurgião — com todos os CIDs (M51.1, M47.8, M48.0), prognóstico RESERVADO e opinião sobre irreversibilidade\nRelatório de fisioterapia — evolução e limitações persistentes após tratamento prolongado\nReceituários em série cronológica — gabapentina, pregabalina, opioides — demonstram quadro álgico crônico\nRelatórios de bloqueios, infiltrações e rizotomia — repetição de intervenções demonstra refratariedade\nRelatório cirúrgico — artrodese, discectomia, laminectomia — se houve cirurgia e permanecem limitações\nRM pós-operatória — fibrose peridural, recidiva herniária (síndrome pós-laminectomia, CID M96.1)\nLaudos de afastamento anteriores pelo INSS (B31 ou B91) — demonstram histórico de incapacidade reconhecida\n▸ Perda auditiva — surdez, hipoacusia\nAudiometria tonal e vocal — nas frequências de 500, 1.000, 2.000 e 3.000 Hz — seriada\nBERA (Potencial Evocado Auditivo) — exame objetivo\nLaudo de otorrinolaringologista — com CID (H90 ou H91), etiologia e prognóstico\nRelatório fonoaudiológico — avaliação da comunicação e dificuldades funcionais\nPrescrição e histórico de uso de aparelho auditivo (AASI) ou implante coclear\n▸ Perda visual — cegueira, baixa visão, visão monocular\nExame de acuidade visual com e sem correção (tabela de Snellen)\nCampimetria visual — glaucoma, retinose, doenças de retina\nLaudo de oftalmologista — com CID, diagnóstico e prognóstico\nOCT (Tomografia de Coerência Óptica), retinografia ou angiofluoresceinografia\nRelatório de terapeuta em orientação e mobilidade — se houver\n▸ Joelho — ruptura de ligamento, lesão meniscal, artrose avançada\nRessonância magnética (RM) do joelho — seriada se possível\nRadiografia com carga — redução do espaço articular e desvio de eixo\nGoniometria — amplitude de movimento residual\nLaudo do ortopedista — com CID (M23.5, S83.5, M17), prognóstico e opinião sobre irreversibilidade\nRelatório cirúrgico — artroscopia, reconstrução de LCA, prótese total de joelho\nRelatório de fisioterapia pós-cirúrgica — demonstrar limitação residual após reabilitação\n▸ Ombro — manguito rotador, instabilidade, artrose\nRessonância magnética (RM) do ombro — seriada se possível\nGoniometria de elevação, abdução e rotações — comparação bilateral\nLaudo do ortopedista — com CID (M75.1, M75.0, M19.0), prognóstico e opinião sobre irreversibilidade\nENMG de membros superiores — se houver neuropatia associada\nRelatório cirúrgico — reparo artroscópico, prótese — se houve\nRelatório de fisioterapia — demonstrar limitação residual persistente\n▸ Transtorno mental — depressão grave, esquizofrenia, bipolar\nLaudo de psiquiatra — com CID (F20, F31, F32, F33, F41), descrição do impacto funcional e prognóstico\nRelatório de psicólogo — funcionalidade e autonomia\nReceituários em série cronológica — demonstram cronicidade\nGuias de internação psiquiátrica ou CAPS — se houve\nAvaliação neuropsicológica — se comprometimento cognitivo\nCAT — se nexo com o trabalho', E'Este benefício é para quem não tem mais condições de trabalhar permanentemente. Reúna todos os documentos médicos que tiver — quanto mais completo, melhor.\n\nℹ️ O INSS agendará perícia médica obrigatória. O laudo do seu médico não substitui a perícia — mas é essencial para o perito conhecer seu caso.\n\n✅ ACRÉSCIMO DE 25% — O art. 45 da Lei 8.213/91 segue vigente para a aposentadoria por incapacidade permanente sempre que o segurado precisar de ASSISTÊNCIA PERMANENTE DE TERCEIROS (Anexo I do Decreto 3.048/99). Documente com laudo médico detalhado descrevendo as atividades em que precisa de ajuda.'),
  (E'Apos. do Professor', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'Carteira de Trabalho (CTPS) — Com os registros de todos os períodos como professor(a)\nContratos de trabalho e termos de rescisão — De cada escola ou instituição de ensino\nExtratos do FGTS — Com datas de admissão e demissão por escola\nExtrato do CNIS atualizado\nDiploma de licenciatura ou pedagogia — Que habilita para o exercício do magistério\nContracheques ou holerites — Com o cargo indicado — professor, pedagogo, diretor, coordenador pedagógico\nPortarias de nomeação ou designação — Para escolas públicas — obtidas junto ao órgão de educação\nAta de posse ou termo de exercício — Para professores concursados em cargo público\nDeclaração do estabelecimento de ensino — Confirmando o período e a função — com CNPJ da escola e assinatura do representante legal\nHistórico funcional da Secretaria de Educação — Para professores das redes municipal ou estadual\nQualquer documento contemporâneo ao período — Holerite, contrato de trabalho, declaração de sócio\nDTC — Declaração de Tempo de Contribuição emitida pelo INSS', E'A aposentadoria do professor tem regras diferenciadas para quem atuou exclusivamente no ensino infantil, fundamental ou médio. O tempo deve ser comprovado em funções de magistério.\n\n🚨 TODO o tempo exigido deve ser em magistério na educação BÁSICA. Tempo em ensino superior, cursos livres ou funções administrativas sem relação pedagógica NÃO conta.\n\n⚠️ A regra permanente pós-Reforma exige 25 anos de magistério mais 57 anos (professora) ou 60 anos (professor). Quem já contribuía antes de 13/11/2019 tem regras de transição — seu advogado calculará a mais vantajosa.\n\n✅ Além de professor de sala de aula, têm direito os diretores, coordenadores, orientadores pedagógicos, supervisores e planejadores de ensino (Lei 11.301/2006, ADI 3772 STF).\n\n✅ EDUCAÇÃO INFANTIL — A Lei 15.326/2026 reconhece tempo em educação infantil e creche como magistério, inclusive funções pedagógicas em berçário. Auxiliar de creche com função híbrida pode ter o tempo computado. Reúna a descrição da função.'),
  (E'Apos. Tempo — Pessoa com Deficiência', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos de trabalho e contribuições\nCarteira de Trabalho (CTPS) — todas as páginas com registros\nExtratos do FGTS — um por empresa\nComprovantes de GPS ou contribuições como autônomo — se houver períodos como CI ou facultativo\nDAS do MEI — se houver período como Microempreendedor\nExtrato do CNIS atualizado — seu advogado pode obter\nTermos de rescisão (TRCT) ou comprovantes de rescisão contratual\nDTC — Declaração de Tempo de Contribuição emitida pelo INSS\n▸ Laudos e documentos médicos gerais\nLaudo médico com diagnóstico (CID) e descrição das LIMITAÇÕES FUNCIONAIS — o que a deficiência impede ou dificulta no dia a dia, não apenas o nome da doença\nRelatório do médico especialista — impacto na rotina, trabalho e vida social\nExames que comprovam a deficiência — específicos do tipo de impedimento\nHistórico de internações, cirurgias e tratamentos — com datas\nReceitas médicas antigas — mostram histórico e continuidade do tratamento\nLaudos de outros profissionais de saúde — psicólogo, terapeuta ocupacional, fisioterapeuta, fonoaudiólogo, assistente social\n▸ Comprovação da data de início da deficiência\nProntuários antigos de posto de saúde, hospital ou UBS — quanto mais antigo, melhor\nAtendimentos de emergência da época do início da deficiência\nReceitas médicas e prescrições antigas com data\nLaudos ou relatórios médicos de anos anteriores\nFicha de tratamento em reabilitação — com data de início\nCarteira de vacinação ou cartão da gestante — se registrar condição da criança ao nascer (deficiência congênita)\n▸ Deficiência auditiva — documentos específicos\nAudiometria tonal e vocal — nas frequências de 500, 1.000, 2.000 e 3.000 Hz — recente (últimos 12 meses)\nLaudo de otorrinolaringologista — com CID (H90 ou H91), diagnóstico, etiologia e data provável de início\nImitanciometria — complementa a audiometria\nBERA (Potencial Evocado Auditivo de Tronco Encefálico) — exame objetivo, especialmente útil em crianças\nRelatório fonoaudiológico — avaliação da comunicação, linguagem e dificuldades funcionais\nPrescrição e histórico de uso de aparelho auditivo (AASI) ou implante coclear — receituário, notas fiscais, relatórios de mapeamento\nRelatório de adaptação do aparelho auditivo — demonstra limitações persistentes mesmo com prótese\nDocumentação escolar com AEE ou intérprete de Libras — se houver\n▸ Deficiência visual — documentos específicos\nExame de acuidade visual com correção óptica\nCampimetria (campo visual) — especialmente para baixa visão e visão monocular\nLaudo de oftalmologista — com CID, diagnóstico e prognóstico\nRelatório de terapeuta em orientação e mobilidade — se houver\nOCT (Tomografia de Coerência Óptica) ou outros exames complementares\n▸ Coluna vertebral — hérnia de disco, osteofitose, estenose, espondilose\nRessonância magnética (RM) da coluna — segmento acometido — idealmente seriada (2 ou mais exames em datas diferentes, separados por pelo menos 12 meses) para demonstrar persistência\nRadiografia simples da coluna — útil para demonstrar osteófitos e redução do espaço discal — radiografias antigas permitem comparação evolutiva\nEletroneuromiografia (ENMG) — documenta radiculopatia objetivamente, com classificação do grau (leve, moderado, severo)\nLaudo do ortopedista ou neurocirurgião — com todos os CIDs aplicáveis (M51.1, M47.8, M48.0, M50.1), limitações funcionais concretas e opinião sobre irreversibilidade\nRelatório de fisioterapia — frequência, evolução funcional, limitações de amplitude de movimento (goniometria), restrições para atividades cotidianas\nReceituários em série cronológica — gabapentina, pregabalina, amitriptilina, duloxetina, opioides — uso contínuo de medicação neuropática indica impedimento permanente\nRelatórios de bloqueios facetários, infiltrações peridurais ou rizotomia — repetição de intervenções demonstra dor refratária\nRelatório cirúrgico — se houve artrodese, discectomia, laminectomia ou fixação pedicular — cirurgia prévia reforça gravidade e cronicidade\nRM pós-operatória — se houve cirurgia e permanecem limitações (síndrome pós-laminectomia, CID M96.1)\nLaudos de afastamento pelo INSS (B31 ou B91) — o próprio INSS já reconheceu incapacidade, reforça impedimento de longo prazo\nLaudo do Detran de habilitação especial — se houver restrição na CNH\n▸ Joelho — ruptura de ligamento, lesão meniscal, artrose\nRessonância magnética (RM) do joelho — documenta lesão ligamentar (LCA, LCP, colaterais), lesão meniscal, condropatia, derrame articular\nRadiografia do joelho com carga — evidencia redução do espaço articular (artrose) e desvio de eixo (varo/valgo)\nGoniometria — medição objetiva da amplitude de movimento (flexão e extensão) — comparação com lado contralateral\nLaudo do ortopedista — com CID específico (M23.5 lesão meniscal, S83.5 ruptura LCA, M17 gonartrose), grau de instabilidade e limitações funcionais\nRelatório cirúrgico — artroscopia, reconstrução de LCA, meniscectomia, prótese de joelho — se houve cirurgia\nRelatório de fisioterapia pós-operatória — evolução, amplitude de movimento residual, instabilidade persistente\nReceituários de analgésicos, anti-inflamatórios e viscossuplementação — demonstram tratamento contínuo\nLaudos de afastamento pelo INSS (B31 ou B91) — se houve períodos anteriores de incapacidade reconhecida\n▸ Ombro — manguito rotador, instabilidade, artrose\nRessonância magnética (RM) do ombro — documenta ruptura do manguito rotador (parcial ou total), lesão do labrum, artrose acromioclavicular, bursite\nRadiografia do ombro — posição AP e axilar — demonstra calcificações, osteófitos e redução do espaço subacromial\nGoniometria de elevação, abdução e rotações — medição objetiva — comparação bilateral\nLaudo do ortopedista — com CID específico (M75.1 manguito rotador, M75.0 capsulite adesiva, M19.0 artrose), grau da lesão e limitações funcionais\nENMG de membros superiores — se houver neuropatia associada (compressão do plexo braquial, neuropatia do supraescapular)\nRelatório cirúrgico — reparo artroscópico do manguito, acromioplastia, prótese — se houve cirurgia\nRelatório de fisioterapia — evolução funcional e limitações persistentes após tratamento\nLaudos de afastamento pelo INSS (B31 ou B91) — se houve períodos anteriores de incapacidade reconhecida\n▸ Outra deficiência física ou motora — documentos gerais\nLaudo de ortopedista, neurologista, fisiatra ou reumatologista — com CID e limitações funcionais\nExames de imagem — radiografia, ressonância, tomografia — com laudo\nRelatório de fisioterapia — frequência, evolução e limitações persistentes\nLaudo do Detran de habilitação especial — válido como prova de limitação funcional\nPrescrição de cadeira de rodas, órtese, prótese ou muleta — demonstra gravidade\n▸ Deficiência intelectual, mental ou autismo — documentos específicos\nLaudo de psiquiatra ou neurologista — com CID e descrição do impacto funcional\nAvaliação neuropsicológica — com testes aplicados e resultados\nRelatório de psicólogo — avaliação de funcionalidade e autonomia\nRelatório da APAE, CAPS ou instituição de atendimento — se houver acompanhamento\nRelatório escolar com necessidades educacionais especiais — plano de ensino individualizado\n▸ Documentos de inclusão e adaptação social\nCarteira de Passe Livre (Lei 8.899/94) — se houver\nCarteira de identificação de pessoa com deficiência — emitida pelo município ou estado\nHistórico escolar com registro de AEE (Atendimento Educacional Especializado)\nComprovante de inscrição em cota PCD em empresa (art. 93, Lei 8.213/91)\nDeclaração de empresa sobre adaptações no ambiente de trabalho — ou ausência delas\n▸ Comprovação de jornada efetiva (horas extras habituais)\nFolhas de ponto ou cartões eletrônicos de ponto do período\nHolerites e contracheques mostrando pagamento habitual de horas extras\nRegistro Eletrônico de Ponto (REP) emitido pela empresa\nAcordo coletivo ou convenção coletiva com previsão de jornada estendida (12x36, 8x12)\nContrato individual de trabalho com previsão da jornada\nEventos do eSocial S-2240 e S-2400 — para vínculos a partir de setembro de 2019\nDeclaração formal da empresa atestando a jornada habitual e a habitualidade das horas extras\nSentença ou acordo homologado em Reclamação Trabalhista reconhecendo horas extras habituais (Tema 132 TST)\nAta de audiência trabalhista com confissão da empresa sobre a jornada\nEscalas oficiais de turno — plantões, revezamento 12x36, escala rodoviária\nCTPS com anotação da jornada\nDiário de bordo ou ficha de viagem — motoristas profissionais\nRecibos de pagamento de adicional noturno habitual', E'A aposentadoria por tempo de contribuição da pessoa com deficiência (LC 142/2013) permite aposentadoria com menos tempo e sem exigência de idade. O grau da deficiência reconhecido pelo INSS determina o tempo exigido.\n\n🔬 O INSS realizará PERÍCIA BIOPSICOSSOCIAL com médico e assistente social, usando o IF-BrA com lógica fuzzy nos sete domínios. O grau reconhecido (grave, moderado ou leve) define o tempo exigido. Para mulheres, varia de 20 a 28 anos. Para homens, de 25 a 33 anos.\n\n🚨 Laudo com apenas diagnóstico, sem descrever limitações do dia a dia, resulta em grau baixo ou negativa. Peça ao médico que detalhe o que você não consegue fazer ou faz com dificuldade — em cada um dos sete domínios.\n\n⚠️ DID RETROATIVA — É preciso comprovar a Data de Início da Deficiência (DID) durante o período contributivo. Documentos antigos são fundamentais. Presunção de continuidade favorece o segurado.\n\n✅ FIBROMIALGIA — A Lei 15.176/2025 equiparou a fibromialgia à pessoa com deficiência. Reúna critérios ACR, FIQ, BPI e relatórios multidisciplinares.\n\n✅ DEFICIÊNCIA AUDITIVA — A Lei 14.768/2023 ampliou o reconhecimento da deficiência auditiva uni e bilateral. Audiometria nas frequências 500, 1k, 2k, 3k Hz, BERA e laudo ORL com CID H90 ou H91 são essenciais.\n\n✅ A LC 142/2013 não foi alterada pela Reforma da Previdência. Seus requisitos e forma de cálculo continuam integralmente válidos — benefício calculado com 100% da média.'),
  (E'Apos. Idade — Pessoa com Deficiência', E'RG, CNH ou CIN — com comprovação de idade\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos de trabalho e contribuições\nCarteira de Trabalho (CTPS)\nExtrato do CNIS atualizado — para verificar se os 15 anos de contribuição estão completos\nComprovantes de GPS — se houver períodos como autônomo\nDAS do MEI — se houver período como Microempreendedor\n▸ Laudos e documentos médicos gerais\nLaudo médico com diagnóstico (CID) e limitações funcionais — foco no impacto na vida diária\nRelatório do médico especialista\nExames de apoio ao diagnóstico\nHistórico de internações, cirurgias e tratamentos — com datas\nLaudos de outros profissionais — psicólogo, terapeuta, fisioterapeuta, fonoaudiólogo\n▸ Comprovação da data de início da deficiência\nProntuários antigos de posto de saúde ou hospital — quanto mais antigo, melhor\nReceitas médicas e prescrições antigas com data\nLaudos ou relatórios médicos de anos anteriores\nFicha de tratamento em reabilitação — com data de início\n▸ Deficiência auditiva — documentos específicos\nAudiometria tonal e vocal — nas frequências de 500, 1.000, 2.000 e 3.000 Hz\nLaudo de otorrinolaringologista — com CID (H90 ou H91), diagnóstico e data provável de início\nBERA — exame objetivo de audição\nRelatório fonoaudiológico — comunicação, linguagem e dificuldades funcionais\nPrescrição e histórico de uso de aparelho auditivo (AASI) ou implante coclear\n▸ Deficiência visual — documentos específicos\nExame de acuidade visual com correção óptica\nCampimetria (campo visual)\nLaudo de oftalmologista — com CID, diagnóstico e prognóstico\n▸ Coluna vertebral — hérnia de disco, osteofitose, estenose\nRessonância magnética (RM) da coluna — seriada se possível (2 exames em datas diferentes)\nEletroneuromiografia (ENMG) — documenta radiculopatia objetivamente\nLaudo do ortopedista ou neurocirurgião — com CIDs (M51.1, M47.8, M48.0), limitações e opinião sobre irreversibilidade\nRelatório de fisioterapia — evolução e limitações persistentes\nReceituários em série — gabapentina, pregabalina, opioides — uso contínuo indica impedimento permanente\nRelatório cirúrgico — se houve artrodese, discectomia ou laminectomia\nLaudos de afastamento pelo INSS (B31 ou B91) — se houve\n▸ Joelho — ruptura de ligamento, lesão meniscal, artrose\nRessonância magnética (RM) do joelho\nRadiografia com carga — redução do espaço articular (artrose)\nGoniometria — amplitude de movimento — comparação bilateral\nLaudo do ortopedista — com CID (M23.5, S83.5, M17) e limitações funcionais\nRelatório cirúrgico — se houve artroscopia, reconstrução de LCA ou prótese\n▸ Ombro — manguito rotador, instabilidade, artrose\nRessonância magnética (RM) do ombro\nGoniometria de elevação, abdução e rotações — comparação bilateral\nLaudo do ortopedista — com CID (M75.1, M75.0, M19.0) e limitações funcionais\nRelatório cirúrgico — se houve reparo artroscópico ou prótese\n▸ Outra deficiência física ou motora\nLaudo de ortopedista, neurologista, fisiatra ou reumatologista — com CID e limitações\nExames de imagem com laudo\nLaudo do Detran de habilitação especial — se houver\n▸ Deficiência intelectual, mental ou autismo — documentos específicos\nLaudo de psiquiatra ou neurologista — com CID e impacto funcional\nAvaliação neuropsicológica\nRelatório da APAE, CAPS ou instituição de atendimento — se houver\n▸ Documentos de inclusão e adaptação social\nCarteira de Passe Livre (Lei 8.899/94) — se houver\nCarteira de identificação de pessoa com deficiência\nHistórico escolar com AEE ou intérprete de Libras', E'A pessoa com deficiência pode se aposentar por idade com 5 anos a menos do que a regra geral. A idade exigida é de 55 anos para mulher e 60 anos para homem, com ao menos 15 anos de contribuição com deficiência comprovada nesse período.\n\n🔬 O INSS realizará a perícia biopsicossocial. Para esta modalidade, qualquer grau de deficiência (leve, moderada ou grave) dá direito ao benefício.\n\n⚠️ É necessário comprovar a deficiência durante pelo menos 15 anos de contribuição. Documentos antigos do início são indispensáveis. Presunção de continuidade favorece o segurado.\n\n✅ FIBROMIALGIA (Lei 15.176/2025) e DEFICIÊNCIA AUDITIVA (Lei 14.768/2023) também valem para esta modalidade. Reúna laudos específicos.\n\n✅ O cálculo começa em 70% da média e acrescenta 1% a cada 12 contribuições além de 15 anos. Seu advogado simulará o valor antes de protocolar.'),
  (E'Aux. Incapacidade Temporária', E'RG, CNH ou CIN\nCPF\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos gerais de incapacidade\nAtestado médico — com CID, período de afastamento e assinatura com CRM — documento principal\nLaudo médico detalhado — relatório completo do médico sobre o caso, com descrição do impacto na capacidade de trabalho\nExames que sustentam o diagnóstico\nCarteira de Trabalho (CTPS)\nSe for empregado CLT, peça declaração da empresa com a data de início do afastamento — peça ao RH antes de protocolar\nCAT (Comunicação de Acidente de Trabalho) — se a empresa registrou\nReceituários de medicamento controlado\n▸ Coluna vertebral — hérnia de disco, osteofitose, estenose, lombalgia\nRessonância magnética (RM) da coluna — segmento acometido — exame principal para o perito\nEletroneuromiografia (ENMG) — se houver dor irradiada, formigamento ou perda de força\nLaudo do ortopedista ou neurocirurgião — com CIDs (M51.1, M47.8, M48.0, M54.4) e avaliação da capacidade laboral\nRelatório de fisioterapia — frequência e evolução\nReceituários de gabapentina, pregabalina, amitriptilina ou opioides — uso contínuo reforça gravidade\nRelatórios de bloqueios ou infiltrações — se realizados\nRelatório cirúrgico — se houve artrodese, discectomia ou laminectomia\n▸ Perda auditiva — surdez, hipoacusia\nAudiometria tonal e vocal — nas frequências de 500, 1.000, 2.000 e 3.000 Hz — recente\nBERA (Potencial Evocado Auditivo) — exame objetivo\nLaudo de otorrinolaringologista — com CID (H90 ou H91), diagnóstico, etiologia e data provável de início\nRelatório fonoaudiológico — avaliação funcional da comunicação\n▸ Perda visual — cegueira, baixa visão, visão monocular\nExame de acuidade visual com e sem correção óptica (tabela de Snellen)\nCampimetria visual — especialmente para glaucoma e doenças de retina\nLaudo de oftalmologista — com CID, diagnóstico e prognóstico\nOCT (Tomografia de Coerência Óptica) ou retinografia — se indicados\n▸ Joelho — ruptura de ligamento, lesão meniscal, artrose\nRessonância magnética (RM) do joelho\nRadiografia com carga — se artrose\nGoniometria — amplitude de movimento — comparação bilateral\nLaudo do ortopedista — com CID (M23.5, S83.5, M17) e avaliação da capacidade laboral\nRelatório cirúrgico — se houve artroscopia, reconstrução de LCA ou prótese\n▸ Ombro — manguito rotador, instabilidade, capsulite\nRessonância magnética (RM) do ombro\nGoniometria de elevação, abdução e rotações — comparação bilateral\nLaudo do ortopedista — com CID (M75.1, M75.0, M19.0) e avaliação da capacidade laboral\nRelatório cirúrgico — se houve reparo artroscópico ou acromioplastia\n▸ Transtorno mental — depressão, ansiedade, burnout\nLaudo de psiquiatra — com CID (F32, F33, F41, F43, QD85) e descrição do impacto funcional\nRelatório de psicólogo — avaliação de funcionalidade\nReceituários de medicação psiquiátrica em série cronológica\nGuias de internação psiquiátrica ou CAPS — se houve\nCAT — se o transtorno tiver nexo com o trabalho', E'Se você está impossibilitado de trabalhar por mais de 15 dias seguidos por doença ou acidente, pode ter direito a este benefício. Veja o que precisa reunir.\n\nℹ️ Empregado CLT — a empresa paga os primeiros 15 dias. O INSS paga a partir do 16º dia.\n\n⚠️ Doenças graves (câncer, AIDS, tuberculose, Parkinson, esclerose múltipla e outras do art. 151 Lei 8.213/91) dispensam carência. Informe seu advogado.\n\n⚠️ ANÁLISE DOCUMENTAL — A Portaria Conjunta MPS/INSS 13/2026 regulamenta a análise documental do B31 com limite de 30/90 dias e trava de 180 dias após 3 indeferimentos. Reforce o pedido com atestado bem fundamentado.\n\n⚠️ TELEPERÍCIA — A Portaria DPMF/INSS 19/2026 regula a perícia por videoconferência. Recusa por motivo legítimo (acessibilidade, comorbidade, dificuldade técnica) é direito do segurado. Documente.\n\n✅ Se o INSS fixar DCB e você ainda não estiver bem, peça prorrogação pelo Meu INSS com novo atestado, ANTES do término. Tema 1421 STF (limbo previdenciário-trabalhista) protege o trabalhador entre alta médica e retorno efetivo ao trabalho.'),
  (E'Aux. Acidente', E'RG, CNH ou CIN\nCPF\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos gerais de sequela permanente\nCAT (Comunicação de Acidente de Trabalho) — se foi acidente de trabalho e a empresa registrou\nBoletim de ocorrência — se houve registro policial ou no SAMU\nLaudo descrevendo a sequela permanente — como a limitação afeta a capacidade de trabalho\nExames de imagem e laudos\nHistórico do tratamento após o acidente — cirurgias, fisioterapia, internações\nCarteira de Trabalho (CTPS)\n▸ Coluna vertebral — hérnia traumática, fratura vertebral, sequela pós-cirúrgica\nRessonância magnética (RM) da coluna — pós-consolidação da lesão\nEletroneuromiografia (ENMG) — documenta radiculopatia residual permanente\nLaudo do ortopedista ou neurocirurgião — com CID, descrição da sequela e redução funcional\nRelatório cirúrgico — artrodese, fixação — se houve cirurgia\nRelatório de fisioterapia — demonstrar limitação residual após reabilitação completa\n▸ Perda auditiva — trauma acústico, perda induzida por ruído\nAudiometria tonal e vocal — pré e pós-acidente se disponível\nLaudo de otorrinolaringologista — com CID (H90, H91, H83.3), nexo causal e perda residual\nBERA — exame objetivo de audição\nHistórico de exposição ao ruído — PPP, LTCAT, PGR\n▸ Perda visual — trauma ocular, descolamento de retina\nExame de acuidade visual com e sem correção\nCampimetria visual — se perda de campo\nLaudo de oftalmologista — com CID, nexo causal e sequela permanente\n▸ Joelho — sequela de ruptura ligamentar, fratura, meniscectomia\nRessonância magnética (RM) do joelho — pós-consolidação\nRadiografia com carga — se artrose pós-traumática\nGoniometria — amplitude residual — comparação bilateral\nLaudo do ortopedista — com CID, sequela permanente e redução funcional\nRelatório cirúrgico e de fisioterapia — demonstrar limitação residual após reabilitação\n▸ Ombro — sequela de ruptura do manguito, luxação recidivante, fratura\nRessonância magnética (RM) do ombro — pós-consolidação\nGoniometria de elevação, abdução e rotações — comparação bilateral\nLaudo do ortopedista — com CID, sequela permanente e limitação funcional residual\nRelatório cirúrgico e de fisioterapia — se houve', E'O auxílio-acidente é pago a quem sofreu acidente e ficou com limitação permanente que reduz a capacidade de trabalho — mesmo que continue trabalhando.\n\n🚨 Contribuintes individuais (autônomos) e segurados facultativos NÃO têm direito ao auxílio-acidente. O benefício é restrito a empregados urbanos e rurais, domésticos (acidentes a partir de 01/06/2015), trabalhadores avulsos e segurados especiais (art. 18 §1º Lei 8.213/91).\n\n⚠️ O Anexo III do Decreto 3.048/99 é EXEMPLIFICATIVO. A sequela não precisa estar literalmente listada — basta demonstrar redução parcial e permanente da capacidade habitual (Tema 416 STJ, Súmula 88 e Súmula 89 TNU). Mesmo sequela mínima dá direito (Tema 201 TNU).\n\n⚠️ INTEGRAÇÃO NA APOSENTADORIA — O Tema 862 STJ confirma que o B94 integra o salário-de-benefício de aposentadoria posterior. Se você se aposentar, exija o cômputo do B94 na média (art. 31 Lei 8.213/91).\n\nℹ️ O auxílio-acidente não impede que você continue trabalhando — é pago junto com o salário até a aposentadoria. A Súmula 507 STJ garante a cumulação para B94 com DIB anterior a 11/11/1997.\n\n⚠️ Não existe opção específica no Meu INSS. Agende a perícia médica pela plataforma como benefício por incapacidade, ou ligue para o 135. Informe seu advogado antes de protocolar.\n\n✅ Acidente de qualquer tipo conta — de trabalho, doméstico, de trânsito ou doença profissional. Sem carência (art. 26 II Lei 8.213/91).'),
  (E'Pensão por Morte', E'▸ Documentos sobre quem faleceu\nCertidão de óbito — Original e cópia\nRG e CPF do falecido — Se disponíveis\nCarteira de Trabalho do falecido\nÚltimas contribuições ou extrato CNIS do falecido — Seu advogado pode verificar no sistema\n▸ Documentos do requerente\nRG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'Certidão de casamento — Documento suficiente — não é necessário comprovar dependência econômica\nCertidão de nascimento de filho havido em comum\nCertidão de casamento religioso — Reconhecido pela comunidade\nDeclaração de Imposto de Renda com indicação do companheiro como dependente\nDisposições testamentárias (testamento)\nEscritura pública de união estável lavrada em cartório\nCertidão cível de sentença que reconheça a união estável\nComprovante de mesmo domicílio — Correspondência, conta de luz, água ou gás no mesmo endereço\nConta bancária conjunta\nRegistro em associação de classe com o companheiro como dependente\nAnotação na CTPS feita por órgão competente\nApólice de seguro de vida com companheiro como beneficiário\nFicha de tratamento médico ou odontológico com o falecido como responsável\nOutros documentos públicos ou privados que demonstrem vida em comum — IR em conjunto, plano de saúde como dependente, fotos com data, procuração com firma\nCertidão de nascimento\nCertidão de adoção ou termo de guarda com destinação à adoção\nFilho inválido ou com deficiência acima de 21 anos — laudo médico e avaliação pelo INSS\nCertidão de nascimento do falecido — Para demonstrar a filiação\nComprovação de dependência econômica — Exigida — por início de prova material\nCertidão de nascimento que comprove o parentesco\nComprovação de dependência econômica — Exigida — por início de prova material\nIrmão inválido ou com deficiência — laudo médico e avaliação pelo INSS', E'A pensão por morte é paga aos dependentes de quem contribuía para o INSS. A comprovação do vínculo com o falecido é fundamental. Os documentos variam conforme a classe do dependente (art. 158 e seguintes da IN 128/2022).\n\n🚨 PRAZO — Para filhos menores de 16 anos, pedido em até 180 dias do óbito retroage à data da morte. Para os demais dependentes, o prazo é de 90 dias (art. 74 I Lei 8.213/91). A Lei 15.108/2025 e a Portaria DIRBEN 4/2025 trouxeram regras de complementação post mortem que devem ser verificadas no caso concreto.\n\n⚠️ Para companheiro(a), o INSS exige no mínimo três documentos diferentes que comprovem a vida em comum. Súmula 63 TNU dispensa contemporaneidade absoluta. Tema 526 STF assegura paridade de tratamento.\n\n⚠️ DURAÇÃO — A pensão do cônjuge/companheiro segue regra escalonada do art. 77 §2º Lei 8.213/91. Quem casou há menos de 2 anos ou tinha menos de 18 contribuições do falecido pode ter pensão de apenas 4 meses. Avalie com seu advogado.\n\nℹ️ As classes são excludentes. Cônjuge/companheiro e filhos (Classe I) excluem pais (Classe II), que excluem irmãos (Classe III).'),
  (E'Auxílio-Reclusão', E'▸ Documentos do preso (segurado)\nRG e CPF do preso — Se disponíveis\nCarteira de Trabalho (CTPS) do preso\nExtrato CNIS ou comprovantes de contribuição ao INSS — Para comprovar que contribuía antes de ser preso\nÚltimo contracheque ou documento de renda do preso — Para verificar o enquadramento no limite de baixa renda\n▸ Documentos da prisão\nCertidão de Cárcere (Declaração de Reclusão) — Emitida pela unidade prisional ou pelo cartório do Foro — comprova que está em REGIME FECHADO e a data da prisão\nSentença condenatória ou mandado de prisão — Se disponível\n▸ Documentos dos dependentes\nRG/CIN e CPF de cada dependente\nComprovante de residência do dependente — Em nome do dependente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Do dependente requerente — verifique se está atualizada na Justiça Eleitoral\nCônjuge — certidão de casamento\nCompanheiro(a) — documentos de união estável — IR em conjunto, conta conjunta, comprovante do mesmo endereço\nFilhos — certidão de nascimento de cada filho\nFilho inválido acima de 21 anos — laudo médico da invalidez\nPais (classe 2) — documentos de dependência econômica — Apenas se não houver cônjuge/companheiro ou filhos com direito', E'▸ Documentos do preso (segurado)\nRG e CPF do preso\nCarteira de Trabalho (CTPS) do preso — todas as páginas com registros\nExtrato CNIS do preso — para confirmar carência de 24 contribuições mensais (Lei 13.846/2019)\nComprovantes de GPS recolhidas pelo preso — se contribuinte individual\nDAS do MEI quitadas — se houve período como Microempreendedor\nHolerites ou contracheques dos 12 meses anteriores à prisão — para aferir o limite de baixa renda\nExtrato de FGTS do período anterior à prisão\nTermo de rescisão (TRCT) do último vínculo — para data exata da saída\n▸ Documentos sobre a prisão (regime fechado)\nCertidão de Cárcere ou Declaração de Reclusão — emitida pela unidade prisional ou pelo Foro — comprova regime fechado e data da prisão\nSentença condenatória — com indicação do regime de cumprimento\nMandado de prisão\nGuia de recolhimento do preso\nAtestado de permanência carcerária — atualizado\nExtrato do andamento processual no Tribunal de Justiça\n▸ Cônjuge ou companheiro(a) do preso\nCertidão de casamento — basta para cônjuge\nEscritura pública de união estável lavrada em cartório\nSentença civil reconhecendo união estável\nComprovante de mesmo domicílio com o preso antes da prisão\nConta bancária conjunta\nDeclaração de IR com o preso como dependente\nApólice de seguro com o preso como instituidor\nPlano de saúde com vínculo de dependência\nCertidão de nascimento de filho havido em comum\nFotos com data e procurações conjuntas anteriores à prisão\n▸ Filhos e equiparados\nCertidão de nascimento de cada filho\nRG/CIN e CPF de cada filho — CPF é obrigatório mesmo para crianças\nFilho inválido ou com deficiência acima de 21 anos — laudo médico detalhado e CIDs\nTermo de guarda judicial — para enteado, menor tutelado ou equiparado\nCertidão de adoção — se for o caso\nComprovante de matrícula escolar do filho — para comprovar guarda fática\n▸ Pais do preso (classe 2)\nDocumentos de dependência econômica do preso — IR, comprovante de transferências regulares antes da prisão\nComprovante de coabitação com o preso antes da prisão\nAtenção — pais só recebem se NÃO houver cônjuge, companheiro, filho ou equiparado com direito\n▸ Renda do preso (Tema 89 STF)\nHolerites dos 12 meses anteriores à prisão\nExtrato CNIS com salários-de-contribuição do período\nDECORE de contador — se contribuinte individual\nDeclaração de IR do ano anterior à prisão\nComprovante de desemprego antes da prisão — para Tema 89 STF (renda zero)\nTermo de rescisão — se houve perda de emprego antes da prisão', E'O auxílio-reclusão é pago aos familiares que dependiam do segurado do INSS preso em regime fechado. Quem recebe são os dependentes, não o preso. Reúna os documentos abaixo para solicitar.\n\n🚨 PRAZO — Pedido em até 90 dias da prisão retroage à data da prisão. Depois de 90 dias, paga apenas a partir do pedido. Para dependentes menores de 16 anos, o prazo é 180 dias.\n\n🚨 CARÊNCIA — Para prisões a partir de 18/01/2019, o segurado precisa ter pelo menos 24 contribuições mensais antes da prisão (Lei 13.846/2019). Sem essa carência, o benefício será negado mesmo com toda a documentação correta.\n\n⚠️ O preso precisa ter tido renda média de até R$ 1.980,38 nos 12 meses antes da prisão (Portaria Interministerial MPS/MF nº 13/2026). O benefício é de R$ 1.621,00/mês (1 salário mínimo), dividido entre todos os dependentes com direito.\n\nℹ️ A Certidão de Cárcere deve ser renovada a cada 3 meses no INSS. Sem renovação, o pagamento é suspenso. O preso precisa estar em REGIME FECHADO.\n\n✅ Assim que o preso for solto, transferido para regime aberto ou fugir, comunique o INSS imediatamente para encerrar o benefício e evitar devolução de valores.'),
  (E'BPC/LOAS', E'▸ Documentos de todos que moram na casa\nRG/CIN e CPF de TODOS da casa — Incluindo crianças — CPF é obrigatório para todos\nCertidão de nascimento ou casamento\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral\n▸ CadÚnico — imprescindível\nCadÚnico atualizado com CPF de todos — Se não tiver ou estiver desatualizado, vá ao CRAS ANTES de protocolar o BPC\n▸ Documentos de renda da família\nComprovante de renda de quem trabalha\nDeclaração de renda informal, se houver', E'▸ Laudos e documentos médicos gerais\nLaudo médico com diagnóstico (CID) e limitações — descreva O QUE A DEFICIÊNCIA IMPEDE ou dificulta, não apenas o nome da doença\nRelatório funcional de profissionais de saúde — psicólogo, terapeuta, fisioterapeuta, fonoaudiólogo\nExames que comprovam o diagnóstico\nHistórico de tratamentos e internações — com datas\nReceitas médicas e prescrições em uso\n▸ Deficiência auditiva — documentos específicos\nAudiometria tonal e vocal — nas frequências de 500, 1.000, 2.000 e 3.000 Hz\nLaudo de otorrinolaringologista — com CID (H90 ou H91), diagnóstico e data provável de início\nBERA — exame objetivo de audição, especialmente para crianças\nRelatório fonoaudiológico — comunicação, linguagem e dificuldades funcionais\nPrescrição de aparelho auditivo (AASI) ou implante coclear — demonstra necessidade de recurso assistivo\nRelatório de adaptação do aparelho auditivo — demonstra limitações persistentes mesmo com prótese\n▸ Deficiência visual — documentos específicos\nExame de acuidade visual com correção óptica\nCampimetria (campo visual)\nLaudo de oftalmologista — com CID, diagnóstico e prognóstico\n▸ Coluna vertebral — hérnia de disco, osteofitose, estenose\nRessonância magnética (RM) da coluna — seriada se possível\nEletroneuromiografia (ENMG) — documenta radiculopatia objetivamente\nLaudo do ortopedista ou neurocirurgião — com CIDs (M51.1, M47.8, M48.0) e limitações funcionais concretas\nRelatório de fisioterapia — evolução e limitações persistentes\nReceituários de medicação neuropática (gabapentina, pregabalina) — uso contínuo indica cronicidade\nRelatório cirúrgico — se houve artrodese, discectomia ou laminectomia\nLaudos de afastamento pelo INSS (B31 ou B91) — se houve\n▸ Joelho — ruptura de ligamento, lesão meniscal, artrose\nRessonância magnética (RM) do joelho\nRadiografia com carga — artrose e desvio de eixo\nGoniometria — amplitude de movimento\nLaudo do ortopedista — com CID (M23.5, S83.5, M17) e limitações\nRelatório cirúrgico — se houve artroscopia, reconstrução de LCA ou prótese\n▸ Ombro — manguito rotador, instabilidade, artrose\nRessonância magnética (RM) do ombro\nGoniometria de elevação, abdução e rotações\nLaudo do ortopedista — com CID (M75.1, M75.0, M19.0) e limitações\nRelatório cirúrgico — se houve reparo artroscópico ou prótese\n▸ Outra deficiência física ou motora\nLaudo de ortopedista, neurologista, fisiatra ou reumatologista — com CID e limitações\nExames de imagem com laudo\nLaudo do Detran de habilitação especial — se houver\nPrescrição de cadeira de rodas, órtese, prótese ou muleta\n▸ Deficiência intelectual, mental ou autismo — documentos específicos\nLaudo de psiquiatra ou neurologista — com CID e descrição do impacto funcional\nAvaliação neuropsicológica — com testes aplicados e resultados\nRelatório de psicólogo — funcionalidade e autonomia\nRelatório da APAE, CAPS ou instituição de atendimento — se houver\n▸ Crianças — documentos escolares e de desenvolvimento\nRelatório escolar ou laudo pedagógico — desempenho, dificuldades, necessidade de apoio\nPlano de ensino individualizado (PEI) — se existir\nRelatório de AEE (Atendimento Educacional Especializado)\nRelatório de professor de apoio — se houver\nCaderneta de saúde da criança — marcos de desenvolvimento\nRelatório de intervenção precoce — estimulação, fonoaudiologia, TO\n▸ Renda familiar e CadÚnico\nFolha Resumo do CadÚnico — com NIS de todos os membros da família\nComprovante de renda de todos que moram na mesma casa — holerite, extrato bancário, declaração de IR ou declaração de renda informal\nSe alguém da família recebe benefício do INSS, informar o número\nComprovante de aluguel ou declaração de residência\nConta de luz, água ou gás — para comprovar composição familiar e endereço', E'O BPC é pago a pessoas com deficiência em família de baixa renda. Não exige contribuição ao INSS, mas requer avaliação médica e social obrigatórias após o protocolo.\n\nℹ️ O INSS agendará duas avaliações obrigatórias, com assistente social e com perito médico. A Portaria DPMF/INSS 19/2026 admite a Teleperícia por videoconferência. Recusa por motivo legítimo é direito.\n\n⚠️ Laudo com apenas diagnóstico, sem descrever impacto no dia a dia, tem grande chance de negativa. Peça ao médico que detalhe o que a pessoa não consegue fazer. A Portaria 37/2026 atualizou o TCQ.\n\n✅ Benefício de até 1 salário mínimo recebido por idoso ou PCD da família NÃO entra no cálculo da renda (art. 20 §14 LOAS).\n\n✅ DISPENSA DE REAVALIAÇÃO — A Lei 15.157/2025 dispensa reavaliação periódica quando o impedimento é permanente, irreversível e irrecuperável. Comprove com laudo robusto.\n\n⚠️ BOLSA FAMÍLIA — O Decreto 12.534/2025 incluiu o Bolsa Família na renda do BPC, com forte controvérsia jurídica. Há tese de inconstitucionalidade por retrocesso social. Cessação do BPC por causa de Bolsa Família deve ser questionada.\n\n⚠️ FIBROMIALGIA — A Lei 15.176/2025 equipara fibromialgia (CID M79.7) à pessoa com deficiência, com critérios ACR. Reúna laudo de reumatologista, FIQ, BPI e relatório multidisciplinar.\n\n🏠 CADASTRO DOMICILIAR CADÚNICO — A IN SAGICAD/MDS 21/2026 disciplina a entrevista no domicílio da família para inclusão ou atualização do CadÚnico. É modalidade PREFERENCIAL para famílias com pessoas de mobilidade reduzida ou dificuldade de deslocamento (art. 2º §1º). PCD acamada ou com mobilidade reduzida tem direito subjetivo ao Cadastro Domiciliar. Recusa do CRAS enseja MS preventivo.\n\n🚨 QUANDO A ENTREVISTA EM DOMICÍLIO É OBRIGATÓRIA (IN 21/2026 art. 2º §2º). (I) Famílias UNIPESSOAIS elegíveis ou beneficiárias do BPC ou do PBF (Lei 15.077/2024). (II) Famílias em Ação de Qualificação Cadastral. (III) Famílias em apuração de indícios de irregularidade. Nas três hipóteses, a inclusão ou atualização SÓ pode ocorrer no domicílio, e não no posto do CadÚnico.\n\n✅ OITO HIPÓTESES DE DISPENSA (IN SAGICAD/MDS 20/2026 art. 1º). (I) Domicílio em ÁREA DE VIOLÊNCIA. (II) LOCAL DE DIFÍCIL ACESSO. (III) Município em CALAMIDADE, EMERGÊNCIA ou DESASTRE. (IV) Família em PROGRAMA DE PROTEÇÃO ou MEDIDA PROTETIVA. (V) SITUAÇÃO DE RUA. (VI) Família INDÍGENA. (VII) Família QUILOMBOLA. (VIII) DOMICÍLIO COLETIVO. Nessas hipóteses, o cadastro é feito em POSTO fixo ou MUTIRÃO.\n\n⚠️ DIREITOS DO SEGURADO DURANTE A ENTREVISTA. (a) Vedação ao caráter fiscalizatório — a IN 21/2026 art. 4º I proíbe expressamente. (b) Área externa por padrão — a entrevista ocorre fora da casa, salvo se o entrevistador for CONVIDADO a entrar (CF art. 5º XI). (c) Equipe mínima de dois servidores. (d) Interrupção legítima em caso de risco não equivale a recusa. (e) Direito a intérprete de Libras para PCD auditiva.'),
  (E'BPC/LOAS — Idoso', E'▸ Documentos de todos que moram na casa\nRG/CIN e CPF do idoso requerente\nCPF de todos da casa — Incluindo crianças — obrigatório\nCertidão de nascimento ou documento que comprove a idade\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral\n▸ CadÚnico\nCadÚnico atualizado com CPF de todos — Se desatualizado, vá ao CRAS antes\n▸ Documentos de renda da família\nComprovante de renda de quem trabalha\nSe alguém recebe benefício, informe número e valor\nDeclaração de renda informal, se houver', E'▸ Documentos pessoais do idoso requerente\nRG, CIN ou CNH\nCPF\nCertidão de nascimento ou de casamento\nComprovante de residência atualizado\nBiometria atualizada na Justiça Eleitoral\n▸ CadÚnico — imprescindível\nFolha Resumo do CadÚnico — com NIS de todos os membros da família\nCadastro atualizado nos últimos 24 meses no CRAS\nComprovante de vinculação do CPF do idoso ao NIS familiar\nComprovante de visita ao CRAS para atualização — se houve\n▸ Composição da família e renda (art. 20 §1º LOAS)\nRG/CIN e CPF de TODOS os moradores da casa — CPF obrigatório inclusive para crianças\nCertidão de nascimento ou casamento de cada morador\nHolerite ou contracheque dos parentes que trabalham — somente cônjuge, companheiro, pais, filhos solteiros e irmãos solteiros entram no grupo\nDeclaração de renda informal — para autônomos, diaristas, ambulantes\nExtrato bancário dos últimos 3 meses — para identificar entradas regulares\nDECORE — se algum membro for autônomo formalizado\nComprovação de auxílio Bolsa Família — atenção ao Decreto 12.534/2025 (controvérsia sobre cômputo)\n▸ Benefícios excluídos do cálculo da renda\nComprovante de BPC já recebido por outro idoso ou PCD da família — exclui automaticamente do cômputo (art. 20 §14 LOAS)\nComprovante de aposentadoria de até 1 salário mínimo de outro idoso da família — exclui o valor do cômputo (Estatuto do Idoso)\nComprovante de pensão por morte de até 1 salário mínimo recebida por outro idoso — exclui do cômputo\nAuxílio-inclusão — não compõe a renda\n▸ Despesas dedutíveis (Anexo I Portaria MDS 34/2025)\nComprovantes de despesas com medicamentos contínuos — receituário e nota fiscal\nDespesas com fraldas geriátricas — nota fiscal mensal\nDespesas com plano de saúde — boleto e comprovante de pagamento\nDespesas com aluguel — recibo ou contrato\nDespesas com cuidador formal — recibo, contrato ou holerite\n▸ Comprovação da idade\nCertidão de nascimento original\nRG, CIN ou CNH com data de nascimento clara\nDocumento eclesiástico — certidão de batismo, em caso de ausência de registro civil\nJustificação administrativa — em hipótese excepcional\n▸ Outros documentos de apoio\nConta de luz, água ou gás — confirma composição familiar e endereço\nComprovante de aluguel ou contrato de moradia\nDeclaração de testemunhas sobre composição familiar — apenas como reforço\nHistórico de internações ou acompanhamento médico do idoso — útil em caso de revisão', E'O BPC para idosos é pago a quem tem 65 anos ou mais e vive em família de baixa renda. Não exige contribuição ao INSS e não requer perícia médica.\n\nℹ️ Não há perícia médica para o BPC do idoso — o INSS verifica apenas a idade e a renda.\n\n✅ O valor do próprio BPC do idoso não é contado para que outro membro da família também possa receber BPC.\n\n🏠 CADASTRO DOMICILIAR CADÚNICO — A IN SAGICAD/MDS 21/2026 permite que a entrevista de inclusão ou atualização do CadÚnico seja feita no domicílio. É modalidade PREFERENCIAL para idoso com mobilidade reduzida ou dificuldade de deslocamento até o CRAS. Idoso acamado ou frágil tem direito subjetivo a essa modalidade. Recusa do CRAS enseja MS preventivo.\n\n🚨 OBRIGATORIEDADE DA ENTREVISTA EM DOMICÍLIO (IN 21/2026 art. 2º §2º + Lei 15.077/2024). Famílias UNIPESSOAIS (idoso morando sozinho) beneficiárias ou elegíveis do BPC devem ter a atualização feita no domicílio. Também são obrigatórias as hipóteses de Qualificação Cadastral e de apuração de indícios de irregularidade.\n\n✅ OITO HIPÓTESES DE DISPENSA (IN SAGICAD/MDS 20/2026 art. 1º). Área de violência, local de difícil acesso, município em calamidade, medida protetiva, situação de rua, indígena, quilombola e domicílio coletivo. Nesses casos o idoso é atendido em posto fixo ou em mutirão de cadastramento, sem visita domiciliar.\n\n⚠️ DIREITOS DO IDOSO DURANTE A ENTREVISTA. Vedação ao caráter fiscalizatório (IN 21/2026 art. 4º I). Entrevista preferencialmente em área externa (CF art. 5º XI). Equipe mínima de dois servidores. Interrupção legítima em caso de risco não equivale a recusa e não pode gerar exclusão do CadÚnico.'),
  (E'Salário-Maternidade', E'RG, CNH ou CIN\nCPF\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'Após o parto, certidão de nascimento\nSe ainda gestante, declaração médica com previsão de parto (DPP)\nEm caso de adoção, termo de guarda com destinação à adoção ou nova certidão de nascimento\nCarteira de Trabalho (CTPS) — A empresa paga os 120 dias e se reembolsa com o INSS — se não pagar, procure seu advogado\nDeclaração da empresa confirmando o afastamento — Se necessário para protocolo direto no INSS\nComprovantes das últimas contribuições ao INSS — Carência de 10 contribuições mensais (não precisam ser consecutivas, mas a segurada deve manter qualidade de segurada). GPS com código correto para CI\nCarteira de Trabalho ou comprovante de inscrição como autônoma\nInscrição em órgão de fiscalização profissional, se houver\nDAP ou CAF — Declaração de Aptidão ao PRONAF\nCertidão de casamento com qualificação de lavradora\nNota do bloco de produtor rural ou CCIR/cadastro no INCRA\nCarteira de filiação ao sindicato de trabalhadoras rurais\nCertidão de nascimento de filho com qualificação rural da mãe — Documentos antigos são muito valiosos\nAutodeclaração de segurada especial — Preenchida no Meu INSS — seu advogado orienta', E'O salário-maternidade é pago durante 120 dias para quem teve filho, adotou ou recebeu guarda para adoção. Para empregada CLT, a empresa faz o primeiro pagamento. Para segurada especial, o INSS paga diretamente.\n\nℹ️ Empregada CLT — a empresa paga o salário-maternidade e depois se reembolsa com o INSS. Se a empresa não pagar, procure seu advogado imediatamente.\n\n⚠️ Para autônomas e CI, a carência é de 10 contribuições mensais (art. 25, III, da Lei 8.213/91). Não precisam ser nos 10 meses imediatamente antes do parto, mas a segurada deve manter qualidade de segurada na data do fato gerador. Contribuição em atraso ou com código errado pode gerar negativa.\n\n✅ Segurada especial não precisa comprovar contribuições — basta comprovar que exercia atividade rural no período de carência de 10 meses antes do parto.'),
  (E'Acerto de CNIS', E'RG, CNH ou CIN\nCPF\nExtrato do CNIS atualizado — Seu advogado pode obter e identificar o que precisa ser corrigido\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'Carteira de Trabalho (CTPS)\nExtrato do FGTS do período\nHolerites (contracheques)\nTermo de rescisão (TRCT) ou carta de demissão\nSe a empresa fechou, qualquer documento com o nome dela e o seu\nComprovante original da GPS paga — Com autenticação bancária visível\nIdentificação do período e do código utilizado — Seu advogado identificará qual código deveria ter sido usado\nGPS quitadas com código correto para a sua categoria\nContratos de prestação de serviços, se houver\nNotas fiscais ou recibos emitidos por você\nDeclaração de IR com atividade e renda do período\nQualquer documento contemporâneo que comprove atividade rural — DAP, CCIR, bloco do produtor, certidão de nascimento de filho com qualificação de agricultor', E'O CNIS é o cadastro onde o INSS registra todo o seu histórico de trabalho e contribuições. Se algo está faltando ou errado, é preciso corrigir antes de pedir qualquer benefício.\n\n✅ O acerto pode ser feito a qualquer momento, mesmo sem benefício em andamento (art. 12 IN 128/2022). Se algum servidor disser o contrário, está errado.\n\n⚠️ INDICADORES — A Portaria 990/2022 (alterada pela 1.316/2025) lista os indicadores bloqueantes (PEXT, PREC-MENOR-MIN, PVIN-IRREG, PADM-EMPR). Cada indicador tem formulário próprio (Anexos I, I-A a I-F do RAC).\n\nℹ️ Converse com seu advogado antes de ir ao INSS. Dependendo do indicador, o procedimento e a documentação são diferentes.\n\n⚠️ Não recolha nova GPS para tentar corrigir um recolhimento errado — não resolve e pode gerar débito. A solução é o formulário de acerto de contribuições.'),
  (E'Apos. por Idade Híbrida', E'RG, CNH ou CIN — Original e cópia\nCPF\nCertidão de nascimento ou casamento — Para comprovar a idade\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Períodos rurais\nCertidão de casamento com qualificação de lavrador(a)\nCertidão de nascimento dos filhos com qualificação rural dos pais\nTítulo de eleitor antigo com profissão de agricultor(a)\nDAP ou CAF — Declaração de Aptidão ao Pronaf\nBloco de notas do produtor rural\nContrato de arrendamento, parceria ou comodato rural\nCCIR ou documento do INCRA\nITR — comprovante de pagamento\nNotas fiscais de venda de produção rural\nFicha de associado em sindicato de trabalhadores rurais\nDocumentos rurais no nome do cônjuge (Tema 327 TNU) — traga certidão de casamento\nAutodeclaração de segurado especial — seu advogado orienta o preenchimento\n▸ Períodos urbanos (CLT, autônomo, MEI)\nCarteira de Trabalho (CTPS) — todas as páginas com registros\nExtratos do FGTS por empresa\nTermos de rescisão (TRCT)\nHolerites do período\nComprovantes de GPS — com autenticação bancária\nDAS do MEI — se houve período como Microempreendedor\nNotas fiscais e contratos como autônomo\nDeclaração de IR com pró-labore ou rendimentos\nInscrição em conselho profissional (CRM, OAB, CREA, CRC)\nContrato social de empresa\nExtrato do CNIS atualizado\n▸ Benefícios anteriores e contribuições intercaladas\nCarta de concessão de benefício anterior — auxílio-doença ou aposentadoria proporcional\nComprovantes de Defeso — pescador artesanal\nComprovantes de seguro-desemprego\nCartão de PIS/PASEP com data de cadastro\nSalário-maternidade rural — se houve\nDTC — Declaração de Tempo de Contribuição emitida pelo INSS', E'A aposentadoria híbrida soma o tempo de trabalho rural ao tempo de trabalho urbano para completar a carência. Ideal para quem trabalhou parte da vida no campo e parte na cidade. O Tema 1007 do STJ admite a soma independentemente da atividade exercida na DER e o Tema 168 da TNU dispensa o multiplicador da carência rural.\n\n✅ O Tema 1007 STJ admite soma do tempo rural e urbano independentemente do que o segurado exercia na DER. Não importa se você terminou trabalhando na cidade ou no campo. O Tema 168 TNU dispensou o multiplicador da carência rural na híbrida.\n\n⚠️ O tempo rural anterior a novembro de 1991 não exige indenização para fins de cômputo na aposentadoria híbrida (Súmula 272 STJ). O INSS resiste, mas a tese pró-segurado é firme.\n\nℹ️ Idade exigida — 65 anos (homem) ou 62 anos (mulher). Reúna comprovação dos dois períodos. O tempo rural exige documentos contemporâneos como na aposentadoria rural.'),
  (E'Aux. Incapacidade Temporária Acidentária (B91)', E'RG, CNH ou CIN\nCPF\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos do acidente de trabalho\nCAT (Comunicação de Acidente de Trabalho) — original ou cópia, com número de protocolo no INSS\nBoletim de ocorrência — se houve registro policial ou do SAMU\nAtestado médico do dia do acidente\nAtestados subsequentes de afastamento\nRecibos de pagamento dos primeiros 15 dias pela empresa\nHolerites do período do afastamento\nCarteira de Trabalho (CTPS)\n▸ Doença ocupacional ou do trabalho\nPPP (Perfil Profissiográfico Previdenciário) — para demonstrar exposição\nPPRA, PGR ou LTCAT da empresa\nHistórico funcional na empresa — função, jornada, atividades\nLaudo do médico do trabalho\nLaudo de especialista — ortopedista, neurologista, psiquiatra\nExames de imagem ou laboratoriais comprobatórios\nReceituários cronológicos do tratamento\n▸ Coluna — LER/DORT, hérnia de disco ocupacional\nRessonância magnética da coluna — seriada se possível\nEletroneuromiografia (ENMG) com classificação do grau\nLaudo do ortopedista ou neurocirurgião — com CIDs (M51.1, M54.4, G56)\nHistórico de atividades repetitivas — descrição da função\nPPP com agente ergonômico no campo 15.3\nReceituários de gabapentina, pregabalina, anti-inflamatórios\n▸ Membros superiores — síndrome do túnel do carpo, tendinopatia\nRessonância magnética ou ultrassom do segmento\nEletroneuromiografia (ENMG) — exame chave\nLaudo de ortopedista ou neurologista — CIDs G56.0, M75.1, M77.1\nGoniometria de movimento residual\nRelatório fisioterapêutico\n▸ Transtorno mental ocupacional — burnout, depressão, ansiedade\nLaudo de psiquiatra — CID F32, F33, F41, F43, QD85 (burnout)\nRelatório de psicólogo com avaliação funcional\nReceituários cronológicos de medicação psiquiátrica\nAtestados de afastamento anteriores\nAvaliação do RH ou ergonomia organizacional — se houve\nPGR atualizado conforme NR-1 — riscos psicossociais\n▸ Doença infectocontagiosa ocupacional\nResultado de sorologia ou exame específico\nLaudo médico com CID\nHistórico de exposição ocupacional — saúde, agricultura, laboratório\nPPP com agente biológico identificado', E'O B91 é o benefício temporário pago quando a incapacidade decorre de acidente de trabalho, doença ocupacional ou doença equiparada. A diferença para o B31 é o reconhecimento do nexo, que assegura estabilidade pós-alta (art. 118), depósito do FGTS durante o afastamento e cômputo na aposentadoria especial.\n\n🚨 CAT (Comunicação de Acidente de Trabalho) é a peça-chave. Se a empresa não emitiu, o sindicato, o médico, o segurado ou seus dependentes podem emitir (art. 22 §2º Lei 8.213/91). NÃO aceite alta sem CAT registrada.\n\n⚠️ Se o INSS conceder como B31 sem reconhecer o nexo, peça revisão imediata para conversão em B91. A diferença vale FGTS, estabilidade e tempo especial.\n\nℹ️ O NTEP (art. 21-A) presume nexo entre o CID e o CNAE da empresa. Você não precisa provar — o INSS é que precisa afastar com prova robusta (ADI 3931 STF).\n\n✅ Sem carência. Para acidente de qualquer natureza, o art. 26 II da Lei 8.213/91 dispensa contribuições mínimas. Basta qualidade de segurado na data do acidente.'),
  (E'Apos. Incapacidade Permanente Acidentária (B92)', E'RG, CNH ou CIN\nCPF\nBiometria — Verifique se está atualizada na Justiça Eleitoral', E'▸ Documentos do acidente de trabalho\nCAT (Comunicação de Acidente de Trabalho) — original ou cópia, todas as emissões\nBoletim de ocorrência\nAtestado médico do dia do acidente\nHistórico completo do afastamento até a invalidez\nCarteira de Trabalho (CTPS)\nSentença trabalhista reconhecendo nexo — se houve\n▸ Documentos da incapacidade permanente\nLaudo do médico assistente com CID e prognóstico de irreversibilidade\nLaudos de especialistas\nExames de imagem e laboratoriais — seriados\nHistórico de internações, cirurgias e tratamentos\nReceituários cronológicos\nRelatório multidisciplinar — fisioterapia, psicologia, terapia ocupacional\nLaudo do INSS de B91/B92 anterior — se houve\n▸ Coluna vertebral — sequela traumática ou ocupacional\nRessonância magnética da coluna — pré e pós-cirúrgica\nEletroneuromiografia (ENMG) com radiculopatia objetiva\nLaudo do ortopedista ou neurocirurgião — com CIDs e prognóstico\nRelatório cirúrgico — artrodese, discectomia, laminectomia\nRM pós-operatória — síndrome pós-laminectomia (M96.1)\nReceituários de opioides, gabapentinoides\n▸ Membros superiores ou inferiores — amputação, sequela ortopédica\nRessonância magnética ou tomografia\nRadiografia com carga (joelho, quadril)\nGoniometria documental\nLaudo do ortopedista — com CID e descrição da sequela\nRelatório cirúrgico — prótese, artrodese, amputação\nRelatório fisioterapêutico de reabilitação\n▸ Transtorno mental severo ocupacional\nLaudo de psiquiatra — com CID, prognóstico reservado e descrição da incapacidade total\nRelatório de psicólogo com avaliação cognitiva e funcional\nInternações psiquiátricas — guias e relatórios de alta\nAvaliação neuropsicológica\nReceituários cronológicos com antipsicóticos, antidepressivos, estabilizadores\nRelatório CAPS — se há acompanhamento\n▸ Doença infectocontagiosa grave ocupacional\nLaudo médico com CID e prognóstico\nSorologia ou exame específico positivo\nHistórico de exposição com PPP, LTCAT, PGR\nRelatório de infectologista\n▸ Necessidade de assistência permanente — acréscimo de 25%\nLaudo do médico assistente descrevendo necessidade de cuidador\nAvaliação multidisciplinar — assistência social, terapia ocupacional\nRelatório do cuidador formal — se há\nComprovante de uso de cadeira de rodas, sonda ou outro recurso\nHistórico de quedas, internações por desorientação ou desassistência', E'O B92 é a aposentadoria por invalidez decorrente de acidente de trabalho ou doença ocupacional. A renda mensal é de 100% da média (art. 26 §3º II EC 103/2019), sem o redutor da regra geral. Reconhecimento exige nexo robusto e prognóstico de incapacidade definitiva.\n\n🚨 A diferença de RMI entre B91 (60% + 2% por ano excedente) e B92 (100% da média) pode ultrapassar 40% do benefício. Se houve acidente ou doença ocupacional, EXIJA o B92.\n\n🚨 CAT registrada é peça central. Sem CAT, o INSS rejeita o B92 mesmo com nexo evidente. Se a empresa se recusou, o segurado, médico, sindicato ou dependentes podem emitir (art. 22 §2º Lei 8.213/91).\n\n⚠️ Tema 1083 STJ — agravamento de doença preexistente por condições do trabalho gera direito ao B92. Burnout (QD85) e transtornos mentais ocupacionais também entram (Portaria MTE 1.419/2024 e NR-1).\n\n✅ Acréscimo de 25% (art. 45 da Lei 8.213/91) cabe quando a invalidez exige assistência permanente de terceiros. O dispositivo segue vigente após a EC 103/2019. Documente a necessidade com laudo detalhado.'),
  (E'Reabilitação Profissional (B26)', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral\nCarteira de Trabalho (CTPS)', E'▸ Documentos da incapacidade e do programa\nCarteira de Trabalho (CTPS)\nExtrato do CNIS atualizado\nCarta de concessão do benefício por incapacidade vigente (B31 ou B91)\nEncaminhamento da PMF para reabilitação — se já houve\nHistórico do programa de reabilitação em curso — se já iniciado\nRelatórios da equipe de reabilitação\nLaudo do médico assistente com restrições para a função habitual\n▸ Documentos da função habitual e do empregador\nDescrição detalhada da função habitual\nCópia do contrato de trabalho\nHolerite com cargo registrado\nCarta da empresa sobre adaptações possíveis ou impossibilidade\nPPP — se houve agente nocivo\nPrograma de Controle Médico (PCMSO)\nPrograma de Gerenciamento de Riscos (PGR)\n▸ Resíduo de capacidade laboral — exames e laudos\nAvaliação de fisiatra ou médico do trabalho — capacidade residual\nGoniometria, ENMG, força muscular — para limites físicos\nAvaliação neuropsicológica — para limites cognitivos\nLaudo psiquiátrico atualizado — se transtorno mental\nHistórico de tentativas de retomada de trabalho\nAvaliação de habilidades transferíveis\n▸ Cessação ou suspensão indevida do PRP\nNotificação de cessação ou encerramento — com data e fundamento\nComprovantes de comparecimento ao programa\nAtestados que justificaram ausência\nTermo de exigência da PMF não cumprido por culpa do INSS\nHistórico de comunicações com a equipe de reabilitação\nCarta de Justificativa de Faltas — Portaria DIRBEN 1.310/2025 (até 7 dias)', E'A reabilitação profissional é serviço obrigatório do INSS quando há incapacidade para a função habitual mas resíduo de capacidade laboral. Está regulada pelas Portarias DIRBEN/INSS 1.310/2025 e 1.333/2026. Concluída com sucesso, garante certificado de reabilitação. Fracassada, deve resultar em aposentadoria por incapacidade.\n\n🚨 Cessação prematura ou encerramento abusivo do PRP é ilegal. O INSS não pode encerrar a reabilitação alegando ausência sem justificativa em 7 dias. Avise seu advogado imediatamente — cabe MS contra encerramento indevido.\n\n⚠️ Recusa de encaminhamento à reabilitação após incapacidade parcial é ilegal. Se a perícia médica concluir incapacidade para a função habitual com possibilidade de reabilitação, o INSS é obrigado a encaminhar (art. 89 Lei 8.213/91).\n\nℹ️ Durante a reabilitação, o segurado recebe o benefício por incapacidade. Suspensão, sob qualquer pretexto, sem justificativa formal e contraditório, é cabível MS.\n\n✅ Se a reabilitação fracassar (segurado não tem condições de exercer outra atividade), o INSS deve converter o B31 em B91. Conversão administrativa em B91 sem perícia adequada também pode ser questionada.'),
  (E'Indenização de Contribuições em Atraso', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento. Sem comprovante em seu nome ou do cônjuge, avise seu advogado\nBiometria — Verifique se está atualizada na Justiça Eleitoral\nExtrato do CNIS atualizado — Para identificar os períodos sem recolhimento', E'▸ Documentos do período sem contribuição\nExtrato do CNIS atualizado — destaque para os períodos a indenizar\nContrato social ou alteração contratual — se houve atividade como sócio\nInscrição em conselho profissional (CRM, OAB, CREA, CRC, CRO)\nNotas fiscais ou recibos emitidos como autônomo\nDeclaração de Imposto de Renda do período\nAlvará municipal ou inscrição no ISS\nRPA — Recibos de Prestação de Serviços\nGFIP de tomador de serviço — se prestava a empresas\nDocumentos de atividade rural posterior a novembro de 1991\n▸ Contagem recíproca com RPPS\nCertidão de Tempo de Contribuição (CTC) emitida pelo órgão público\nBoletim ou portaria de exoneração\nDocumentos do regime próprio do município ou estado\nHistórico funcional do servidor\n▸ Documentos para cálculo de juros e multa\nComprovantes de tentativa anterior de regularização\nJustificativa de impossibilidade de recolhimento na época\nComprovação de período de incapacidade temporária do contribuinte\nDocumentos de força maior — fechamento de empresa, calamidade\n▸ Tempo rural posterior a novembro de 1991\nDocumentos de atividade rural com data — DAP, CAF, ITR, CCIR\nNotas fiscais de comercialização\nComprovação de área plantada e colhida\nBloco de notas do produtor rural\nComprovantes de Defeso\nAtenção — tempo rural anterior a 11/1991 NÃO exige indenização (Súmula 272 STJ)', E'A indenização permite recolher contribuições previdenciárias em atraso para reconhecer tempo de filiação que não foi recolhido na época. É essencial para contribuintes individuais com períodos sem GPS, segurados especiais que perderam a qualidade rural e situações de contagem recíproca com RPPS. Os juros e multa do art. 45-A da Lei 8.212/91 e do art. 59 do Decreto 10.410/2020 podem inviabilizar a indenização — calcule antes.\n\n🚨 Tempo rural anterior a novembro de 1991 NÃO exige indenização para cômputo (Súmula 272 STJ). O INSS frequentemente cobra indenização indevida — não pague antes de consultar seu advogado.\n\n⚠️ O cálculo de juros e multa pode tornar a indenização absurdamente cara. O Tema 1103 STJ permite questionar critérios. Faça simulação antes de qualquer pagamento.\n\nℹ️ Indenização é cabível para contribuinte individual sem recolhimento, segurado especial após 1991, contagem recíproca com RPPS (art. 96 IV Lei 8.213/91) e regularização de tempo de empregador rural pessoa física.\n\n✅ O Comunicado DIVBEN3 e o Enunciado 5 do CRPS reconhecem o direito à indenização para fins de cômputo de carência. Não confunda com complementação EC 103 (que tem regime diferente).'),
  (E'Revisão', E'RG, CNH ou CIN\nCPF\nComprovante de residência — Em nome do cliente, com no máximo 3 meses. Se estiver em nome do cônjuge, traga também a certidão de casamento\nBiometria — Verifique se está atualizada na Justiça Eleitoral\nCarta de Concessão do benefício — Documento principal — contém DIB, RMI, regra utilizada, salários-de-contribuição\nHistórico de Crédito (HISCRE) — Para verificar reajustes e cálculo histórico\nCNIS atualizado — Para confirmar todos os vínculos e remunerações', E'▸ Documentos básicos do benefício\nCarta de Concessão do benefício — peça central da revisão\nHistórico de Crédito (HISCRE) — atualizado\nMemorial de cálculo da concessão\nHistórico de Pagamentos (HISBEN)\nCNIS atualizado e completo\nExtrato CONBAS — se disponível\nDocumentos administrativos do PA — DER, DIB, DCB, decisões\n▸ Revisão da Vida Toda (RVT) — Tema 1102 STF\nSalários-de-contribuição anteriores a julho de 1994\nCarteira de Trabalho com remunerações antigas\nHolerites antigos\nMicroficha do CNIS\nConfirmação de que o PA original não usou esses salários\nAtenção à modulação do Tema 1102 — verificar se a tese cabe no caso\n▸ Revisão do art. 29, II — melhor benefício (Tema 334 STF)\nCarteira de Trabalho com vínculos anteriores\nDemonstração de que o cálculo deveria ter considerado regra mais vantajosa na DIB\nDocumentos que comprovem o requisito implementado em data anterior\nComparativo entre as regras aplicáveis no histórico contributivo\n▸ Revisão do teto — buraco negro e buraco verde (Tema 327 STF)\nCarta de concessão original\nHistórico de remunerações no PA\nECs 20/1998 e 41/2003 — verificação de incidência\nMemorial de cálculo demonstrando glosa pelo teto\nRevisão pelo art. 144 da Lei 8.213/91 — se DIB anterior a 04/1991\n▸ Revisão pelo IRSM 02/1994 (Tema 415 STJ)\nSalários-de-contribuição anteriores a 03/1994\nComprovantes da conversão para URV\nHistórico de pagamento do FGTS\nMemorial de cálculo do INSS comprovando ausência do IRSM 39,67%\n▸ Revisão por atividades concomitantes (Tema 1.070 STJ)\nCNIS demonstrando vínculos simultâneos\nComprovantes de remunerações nas duas atividades\nCarta de concessão com identificação da atividade principal\nMemorial de cálculo do INSS\nCálculo independente da contadoria — para confronto\n▸ Revisão de RMI — inclusão de remunerações ou tempo\nHolerites, contracheques ou recibos não computados\nTRCT com verbas integráveis ao salário-de-contribuição\nSentença trabalhista reconhecendo verbas\nComprovantes de adicionais não computados\nComprovação de tempo especial ou rural não considerado', E'Diversas revisões podem aumentar a renda mensal de benefício já concedido. O prazo decadencial é de 10 anos a contar do primeiro pagamento ou da decisão indeferitória de revisão. Sob pena de perda do direito, NÃO aguarde o último mês para acionar.\n\n🚨 DECADÊNCIA — O prazo do art. 103 da Lei 8.213/91 é de 10 anos do primeiro pagamento. Se faltam menos de 12 meses, ajuíze imediatamente. Tema 975 STJ e ADI 6096 STF confirmaram a constitucionalidade do prazo.\n\n⚠️ Revisão da Vida Toda (Tema 1102 STF) — modulação restringe o cabimento. Verifique se há ação anterior, se a coisa julgada permite repropositura e se a regra de transição da Lei 9.876/1999 foi efetivamente aplicada.\n\nℹ️ Principais revisões — art. 29 II (melhor benefício, Tema 334 STF), teto (Tema 327 STF), IRSM 39,67% (Tema 415 STJ), atividades concomitantes (Tema 1.070 STJ), buraco negro/verde (art. 144 e art. 26 Lei 8.870/94), revisão de RMI por inclusão de remunerações.\n\n✅ O direito à revisão dispensa retorno à via administrativa quando se tem documento e tese jurídica disponível ao INSS na concessão. Tema 350 STF e Tema 1124 STJ disciplinam o interesse de agir.')
on conflict (beneficio) do update
  set itens = excluded.itens, extras = excluded.extras, observacoes = excluded.observacoes;

-- ── Checklist-modelo por benefício (workflow padronizado) ─────────────────
-- Um item por linha; caso novo do benefício já nasce com estas subtarefas.
create table if not exists checklist_modelo (
  id        uuid primary key default gen_random_uuid(),
  beneficio text not null unique,
  itens     text not null
);

insert into checklist_modelo (beneficio, itens) values
  ('Apos. por Idade', E'Procuração e contrato assinados\nSenha gov.br/Meu INSS cadastrada\nCNIS emitido e conferido\nCarteiras de trabalho digitalizadas\nRequerimento protocolado no Meu INSS\nAcompanhar análise e possíveis exigências'),
  ('Rural', E'Procuração e contrato assinados\nDocumentos rurais reunidos e digitalizados\nCertidões que citem profissão de lavrador\nAutodeclaração rural preenchida\nCNIS conferido\nRequerimento protocolado\nPreparar cliente para entrevista rural'),
  ('Apos. Tempo de Contribuição', E'Procuração e contrato assinados\nCNIS emitido e conferido\nCarteiras digitalizadas\nVerificar períodos faltantes no CNIS\nSimulação de tempo/valor feita\nRequerimento protocolado'),
  ('Apos. Especial', E'Procuração e contrato assinados\nPPP solicitado a cada empresa\nLTCAT/laudos recebidos\nCNIS conferido\nRequerimento protocolado'),
  ('Aux. Incapacidade Temporária', E'Procuração e contrato assinados\nRelatórios e exames médicos digitalizados\nRelatório médico recente (menos de 90 dias)\nRequerimento protocolado\nPerícia agendada e cliente avisado\nResultado da perícia conferido'),
  ('BPC/LOAS', E'Procuração e contrato assinados\nCadÚnico atualizado no CRAS\nDocumentos de todos do grupo familiar\nRelatórios médicos com CID (se deficiência)\nRequerimento protocolado\nAvaliação social e perícia acompanhadas'),
  ('Pensão por Morte', E'Procuração e contrato assinados\nCertidão de óbito digitalizada\nProvas de dependência/união estável reunidas\nRequerimento protocolado'),
  ('Salário-Maternidade', E'Procuração e contrato assinados\nCertidão de nascimento digitalizada\nDocumentos da atividade (se rural)\nRequerimento protocolado')
on conflict (beneficio) do nothing;

-- ── Modelos de documentos (os "modelos ouro", com preenchimento) ──────────
-- {nome} {primeiro_nome} {cpf} {endereco} {telefone} {nb} {processo}
-- {beneficio} {data} são preenchidos com os dados do cliente/caso.
create table if not exists modelos_documento (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null unique,
  categoria text not null default 'geral',
  conteudo  text not null
);

insert into modelos_documento (titulo, categoria, conteudo) values
  ('Procuração ad judicia', 'geral',
E'PROCURAÇÃO AD JUDICIA ET EXTRA\n\nOUTORGANTE: {nome}, CPF {cpf}, residente e domiciliado(a) em {endereco}.\n\nOUTORGADO: PAULO R. TERCINI FILHO, advogado, inscrito na OAB/SP, com escritório profissional em Franca/SP.\n\nPODERES: por este instrumento, o(a) outorgante nomeia e constitui o outorgado seu procurador, conferindo-lhe os poderes das cláusulas ad judicia e extra judicia, para o foro em geral, podendo promover quaisquer medidas judiciais ou administrativas, especialmente perante o INSS, relativas a {beneficio}, com poderes para receber citações e intimações, confessar, transigir, desistir, firmar compromissos, receber e dar quitação, substabelecer com ou sem reserva de poderes.\n\nFranca/SP, {data}.\n\n_____________________________________\n{nome}'),
  ('Contrato de honorários', 'geral',
E'CONTRATO DE PRESTAÇÃO DE SERVIÇOS ADVOCATÍCIOS\n\nCONTRATANTE: {nome}, CPF {cpf}, residente em {endereco}, telefone {telefone}.\nCONTRATADO: PAULO R. TERCINI FILHO — Advocacia Previdenciária, Franca/SP.\n\nOBJETO: atuação administrativa e/ou judicial referente a {beneficio}.\n\nHONORÁRIOS: [definir percentual/valor e condições de pagamento].\n\nFranca/SP, {data}.\n\n_____________________________________\nCONTRATANTE\n\n_____________________________________\nCONTRATADO'),
  ('Declaração de hipossuficiência', 'geral',
E'DECLARAÇÃO DE HIPOSSUFICIÊNCIA\n\nEu, {nome}, CPF {cpf}, residente e domiciliado(a) em {endereco}, DECLARO, sob as penas da lei, que não possuo condições de arcar com as custas processuais e honorários advocatícios sem prejuízo do meu sustento e de minha família, requerendo os benefícios da justiça gratuita, nos termos da Lei 1.060/50 e do art. 98 do CPC.\n\nFranca/SP, {data}.\n\n_____________________________________\n{nome}'),
  ('Autodeclaração de atividade rural', 'Rural',
E'AUTODECLARAÇÃO DE EXERCÍCIO DE ATIVIDADE RURAL\n\nEu, {nome}, CPF {cpf}, residente em {endereco}, DECLARO, para fins de comprovação junto ao INSS, que exerci atividade rural em regime de economia familiar, como segurado(a) especial, nos períodos e propriedades que descrevo a seguir:\n\n[período] — [propriedade/município] — [condição: proprietário, arrendatário, comodatário, parceiro]\n\nDeclaro estar ciente de que a falsidade destas informações está sujeita às penas da lei.\n\nFranca/SP, {data}.\n\n_____________________________________\n{nome}')
on conflict (titulo) do nothing;

-- ── Conversas com clientes (fundação da integração do chatbot/WhatsApp) ───
-- O conector do chatbot grava aqui via webhook; mensagens com anexo geram
-- sugestão de andamento (ex.: "recebi relatório médico") na visão 🤖.
create table if not exists conversas (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid references clientes(id) on delete set null,
  telefone    text,
  plataforma  text,                 -- tawk | jivochat | chatwoot | whatsapp | outro
  externo_id  text unique,          -- id da mensagem na plataforma (dedupe)
  de_cliente  boolean not null default true,
  atendente   text,                 -- nome do colaborador na plataforma
  texto       text,
  anexo_nome  text,
  anexo_url   text,
  criado_em   timestamptz not null default now()
);
create index if not exists conversas_cliente on conversas (cliente_id, criado_em desc);

-- ══ WhatsApp do escritório ════════════════════════════════════════════════
-- Aqui mora a conversa de verdade: texto, áudio, foto, quem atendeu, para
-- quem transferiu. Quem põe e tira mensagem é a ponte (crm/fase2/ponte/),
-- um serviço que fica ligado com a sessão do WhatsApp do escritório.
--
-- Convive com `conversas` acima, que é o registro do SMBot: enquanto os dois
-- caminhos rodarem em paralelo, um não apaga o outro. Quando o nosso assumir
-- sozinho, `conversas` vira histórico e ninguém precisa migrar nada às pressas.
--
-- Uma conversa por número — não por caso, não por cliente. É assim que a
-- pessoa enxerga: ela tem UMA conversa com o escritório, mesmo tendo três
-- processos.
create table if not exists zap_conversas (
  id           uuid primary key default gen_random_uuid(),
  telefone     text not null,
  chave        text generated always as (fone_chave(telefone)) stored,
  nome_perfil  text,                      -- como a pessoa se chama no WhatsApp
  cliente_id   uuid references clientes(id) on delete set null,
  lead_id      uuid references leads(id) on delete set null,
  atendente_id uuid references colaboradores(id) on delete set null,
  status       text not null default 'aberta'
               check (status in ('aberta','pendente','resolvida')),
  nao_lidas    integer not null default 0,
  ultima_em    timestamptz,
  ultimo_texto text,                      -- prévia para a lista, sem abrir
  bot_ativo    boolean not null default true,
  fixada       boolean not null default false,
  criado_em    timestamptz not null default now()
);
-- foto de perfil do WhatsApp, guardada no nosso balde privado: a URL que o
-- WhatsApp entrega expira em horas, e a lista ficaria cheia de imagem quebrada
alter table zap_conversas add column if not exists foto_url text;
create unique index if not exists zap_conversas_chave on zap_conversas (chave);
create index if not exists zap_conversas_fila on zap_conversas (status, ultima_em desc);
create index if not exists zap_conversas_cli on zap_conversas (cliente_id);

create table if not exists zap_mensagens (
  id          uuid primary key default gen_random_uuid(),
  -- Ordem de verdade. Duas mensagens gravadas no mesmo instante — o bot
  -- mandando o aviso de fora do horário e o menu logo em seguida — empatam
  -- no relógio, e aí a ordem vira sorteio: o cliente podia receber o menu
  -- antes do "estamos fechados". Quem manda na ordem é este contador.
  seq         bigint generated always as identity,
  conversa_id uuid not null references zap_conversas(id) on delete cascade,
  externo_id  text unique,                -- id da mensagem no WhatsApp (dedupe)
  -- 'interna' é a nota que só a equipe vê: mora na conversa, junto do assunto,
  -- mas NUNCA sai. A trava está logo abaixo da tabela, e é de propósito que
  -- seja no banco: nota interna chegando ao cliente é o pior acidente possível
  -- neste sistema, e não pode depender de a tela estar certa.
  direcao     text not null check (direcao in ('entrada','saida','interna')),
  autor_id    uuid references colaboradores(id) on delete set null,  -- null: cliente ou bot
  por_bot     boolean not null default false,
  tipo        text not null default 'texto',   -- texto|imagem|audio|video|documento|figurinha|local|contato
  texto       text,
  midia_url   text, midia_nome text, midia_mime text,
  -- 'fila' é o pedido de envio: a ponte assume e leva até 'enviada'
  status      text not null default 'enviada'
              check (status in ('rascunho','fila','enviando','enviada','entregue','lida','erro','interna')),
  erro        text,
  tentativas  integer not null default 0,
  quando_wa   timestamptz,                -- o relógio do WhatsApp, não o nosso
  criado_em   timestamptz not null default now(),
  enviada_em  timestamptz
);
-- para quem já tinha a tabela antes de o contador existir
alter table zap_mensagens add column if not exists seq bigint generated always as identity;
create index if not exists zap_msg_conversa on zap_mensagens (conversa_id, seq);
-- índice só da fila: a ponte pergunta "tem o que enviar?" a cada 2 segundos
create index if not exists zap_msg_fila on zap_mensagens (seq) where status = 'fila';

create table if not exists zap_transferencias (
  id          uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references zap_conversas(id) on delete cascade,
  de_id       uuid references colaboradores(id) on delete set null,
  para_id     uuid references colaboradores(id) on delete set null,
  motivo      text,
  em          timestamptz not null default now()
);
create index if not exists zap_transf_conversa on zap_transferencias (conversa_id, em desc);

-- Toda mensagem mexe na conversa: a lista precisa mostrar a última linha e o
-- não-lidas sem varrer a tabela inteira. Como gatilho, vale para quem quer que
-- escreva — ponte, app ou bot — e não tem como alguém esquecer de atualizar.
create or replace function zap_toque() returns trigger
language plpgsql as $$
begin
  -- nota interna não mexe na prévia nem no não-lidas: a lista mostra a
  -- conversa com o CLIENTE, e não o bilhete que a equipe deixou
  if new.direcao = 'interna' then return new; end if;
  update zap_conversas set
    ultima_em    = coalesce(new.quando_wa, new.criado_em, now()),
    ultimo_texto = left(coalesce(nullif(trim(new.texto),''), '['||new.tipo||']'), 200),
    nao_lidas    = case when new.direcao='entrada' then nao_lidas + 1 else nao_lidas end,
    -- cliente que volta a escrever reabre a conversa: "resolvida" era a
    -- opinião do escritório, e ele acabou de discordar
    status       = case when new.direcao='entrada' and status='resolvida'
                        then 'aberta' else status end
  where id = new.conversa_id;
  return new;
end $$;
drop trigger if exists zap_toque_ins on zap_mensagens;
create trigger zap_toque_ins after insert on zap_mensagens
  for each row execute function zap_toque();

-- Acha (ou abre) a conversa daquele número e já a liga a quem for: cliente
-- primeiro, prospecto depois. É o mesmo casamento por 8 dígitos do resto do
-- sistema, para o número salvo com DDI e o digitado à mão serem a mesma pessoa.
create or replace function zap_abrir(p_telefone text, p_nome text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_chave text; v_id uuid; v_cli uuid; v_lead uuid;
begin
  v_chave := fone_chave(p_telefone);
  if v_chave is null or length(v_chave) < 8 then
    raise exception 'telefone inválido: %', p_telefone;
  end if;
  select id into v_id from zap_conversas where chave = v_chave;
  if v_id is not null then
    -- o nome do perfil muda quando a pessoa troca; e quem virou cliente
    -- depois de já ter conversado precisa ser religado à ficha
    update zap_conversas set
      nome_perfil = coalesce(nullif(trim(p_nome),''), nome_perfil),
      cliente_id  = coalesce(cliente_id,
                      (select id from clientes where fone_chave(telefone)=v_chave limit 1))
     where id = v_id;
    return v_id;
  end if;
  select id into v_cli from clientes where fone_chave(telefone) = v_chave limit 1;
  if v_cli is null then
    select id into v_lead from leads
     where fone_chave(telefone) = v_chave and etapa not in ('fechado','perdido')
     order by criado_em desc limit 1;
  end if;
  insert into zap_conversas (telefone, nome_perfil, cliente_id, lead_id)
  values (p_telefone, nullif(trim(p_nome),''), v_cli, v_lead)
  returning id into v_id;
  return v_id;
end $$;

-- Passar a conversa adiante deixa rastro: quem entregou, para quem, e por quê.
-- Sem isso, "eu achei que você ia responder" não tem como ser resolvido.
create or replace function zap_transferir(p_conversa uuid, p_para uuid, p_motivo text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare v_de uuid;
begin
  select atendente_id into v_de from zap_conversas where id = p_conversa;
  if not found then raise exception 'conversa inexistente'; end if;
  update zap_conversas set atendente_id = p_para, status = 'aberta' where id = p_conversa;
  insert into zap_transferencias (conversa_id, de_id, para_id, motivo)
  values (p_conversa, v_de, p_para, nullif(trim(p_motivo),''));
end $$;

-- ══ Quem atende, e como a conversa chega até a pessoa ═════════════════════
-- Atendente não é cadastro novo: é o colaborador que já existe, com um
-- interruptor. Quem não atende WhatsApp continua usando o CRM igual.
alter table colaboradores add column if not exists atende_zap boolean not null default false;
alter table colaboradores add column if not exists cargo text;
alter table colaboradores drop constraint if exists colaboradores_cargo_check;
alter table colaboradores add constraint colaboradores_cargo_check
  check (cargo is null or cargo in ('advogado','estagiario','recepcao','assistente'));   -- F220 · recepção
-- o quadro dito pelo escritório em 08.08.2026; só preenche quem está vazio,
-- então mudar depois pela tela de configurações não é desfeito por engano
update colaboradores set cargo='advogado'   where inicial in ('P','A','M') and cargo is null;
update colaboradores set cargo='estagiario' where inicial in ('I','D') and cargo is null;
update colaboradores set cargo='assistente' where inicial='C' and cargo is null;
alter table colaboradores add column if not exists setor text;   -- triagem|inss|judicial|financeiro

alter table zap_conversas add column if not exists bot_passo text;
alter table zap_conversas add column if not exists bot_erros integer not null default 0;
alter table zap_conversas add column if not exists setor text;
-- a menção é a caixa de entrada que o CRM já tem: conversa que cai para
-- alguém aparece no mesmo lugar onde já aparece "fulano te citou"
alter table mencoes add column if not exists conversa_id uuid references zap_conversas(id) on delete cascade;

-- Escolhe quem recebe. A ordem importa mais que o algoritmo:
--   1. quem já cuida daquele cliente — quem pergunta do processo quer falar
--      com quem conhece o processo, não com quem estiver livre;
--   2. quem é do setor certo;
--   3. qualquer um que atenda.
-- Dentro de cada faixa, ganha quem tem menos conversa aberta na mão.
create or replace function zap_escolher_atendente(p_conversa uuid, p_setor text default null)
returns uuid
language plpgsql stable security definer set search_path = public as $$
declare v_cli uuid; v_id uuid;
begin
  select cliente_id into v_cli from zap_conversas where id = p_conversa;

  if v_cli is not null then
    select co.id into v_id
      from colaboradores co
     where co.ativo and co.atende_zap
       and (exists (select 1 from atribuicoes a join casos k on k.id = a.caso_id
                     where a.colaborador_id = co.id and k.cliente_id = v_cli
                       and k.fase <> 'encerrado')
            -- tarefa aberta no caso também é "cuidar do cliente": a atribuição
            -- migrou para os comentários, e o WhatsApp acompanha
            or exists (select 1 from andamento_tarefas t join casos k2 on k2.id = t.caso_id
                        where t.colaborador_id = co.id and k2.cliente_id = v_cli
                          and t.concluida_em is null and k2.fase <> 'encerrado'))
     order by (select count(*) from zap_conversas z
                where z.atendente_id = co.id and z.status <> 'resolvida'), co.nome
     limit 1;
    if v_id is not null then return v_id; end if;
  end if;

  if p_setor is not null then
    select co.id into v_id from colaboradores co
     where co.ativo and co.atende_zap and co.setor = p_setor
     order by (select count(*) from zap_conversas z
                where z.atendente_id = co.id and z.status <> 'resolvida'), co.nome
     limit 1;
    if v_id is not null then return v_id; end if;
  end if;

  select co.id into v_id from colaboradores co
   where co.ativo and co.atende_zap
   order by (select count(*) from zap_conversas z
              where z.atendente_id = co.id and z.status <> 'resolvida'), co.nome
   limit 1;
  return v_id;      -- null = ninguém marcado para atender; fica sem dono na fila
end $$;

-- Entregar para humano é sempre a mesma coisa: desligar o bot, dar dono e
-- avisar. Um lugar só, para nenhum caminho esquecer de fazer as três.
create or replace function zap_entregar(p_conversa uuid, p_setor text default null,
                                        p_motivo text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_quem uuid; v_nome text;
begin
  v_quem := zap_escolher_atendente(p_conversa, p_setor);
  update zap_conversas
     set atendente_id = v_quem, setor = coalesce(p_setor, setor),
         bot_ativo = false, bot_erros = 0,
         status = case when status = 'resolvida' then 'aberta' else status end
   where id = p_conversa;
  if v_quem is not null then
    select coalesce(nullif(trim(nome_perfil),''), telefone) into v_nome
      from zap_conversas where id = p_conversa;
    insert into mencoes (para_id, conversa_id, texto)
    values (v_quem, p_conversa,
            '💬 ' || coalesce(v_nome,'Alguém') || ' está esperando no WhatsApp'
            || coalesce(' — ' || nullif(trim(p_motivo),''), ''));
  end if;
  return v_quem;
end $$;

-- ══ O chatbot ═════════════════════════════════════════════════════════════
-- Um passo por linha, editável sem programar. O bot NÃO responde pergunta
-- jurídica: ele cumprimenta, pergunta do que se trata e entrega para gente.
-- Escritório de advocacia não pode ter robô opinando sobre direito de
-- ninguém — o erro sai caro para o cliente e para o escritório.
create table if not exists zap_bot_passos (
  chave         text primary key,
  texto         text not null,             -- o que o bot escreve
  opcoes        jsonb not null default '[]',
  -- [{"tecla":"1","quando":"processo|andamento","vai":"processo"}]
  entrega_setor text,                      -- chegou aqui: passa para humano
  ordem         integer not null default 0,
  ativo         boolean not null default true
);

insert into zap_bot_passos (chave, texto, opcoes, entrega_setor, ordem) values
('inicio',
E'Olá! 👋 Aqui é o escritório *Paulo R. Tercini Filho — Advocacia Previdenciária*.\n\nPara eu encaminhar você para a pessoa certa, responda com um número:\n\n*1* — Saber como está o meu processo\n*2* — Quero saber se tenho direito a algum benefício\n*3* — Perícia médica ou audiência\n*4* — Enviar documentos\n*5* — Financeiro (pagamentos e honorários)\n*0* — Falar com alguém do escritório\n\nSe preferir, escreva com suas palavras que eu encaminho.',
'[{"tecla":"1","quando":"processo|andamento|meu caso|como esta|andou|novidade","vai":"processo"},
  {"tecla":"2","quando":"direito|posso me aposentar|tenho direito|consulta|orcamento|contratar","vai":"novo"},
  {"tecla":"3","quando":"pericia|audiencia|agendad|remarcar|medico do inss","vai":"pericia"},
  {"tecla":"4","quando":"document|enviar|mandar|foto|laudo|cnis|carteira","vai":"documentos"},
  {"tecla":"5","quando":"pagamento|honorario|boleto|pix|financeiro|parcela","vai":"financeiro"},
  {"tecla":"0","quando":"atendente|pessoa|humano|falar com","vai":"humano"}]'::jsonb,
 null, 1),

('processo',
E'Certo! Já estou chamando quem cuida do seu processo. 🙂\n\nPode adiantar sua dúvida por aqui que a pessoa lê tudo assim que assumir o atendimento.',
 '[]'::jsonb, 'inss', 2),

('novo',
E'Que bom que procurou a gente! 🙂\n\nPara analisar seu direito precisamos de algumas informações. Já vou chamar alguém do escritório para conversar com você.\n\nSe puder, adiante: seu nome completo e o que aconteceu (ficou doente, foi negado um pedido, quer se aposentar…).',
 '[]'::jsonb, 'triagem', 3),

('pericia',
E'Anotado — assunto de perícia ou audiência. 🩺\n\nJá estou chamando alguém. Se você tiver a data e o local em mãos, pode mandar aqui que ajuda bastante.',
 '[]'::jsonb, 'inss', 4),

('documentos',
E'Pode mandar os documentos por aqui mesmo — foto, PDF ou áudio. 📎\n\nEles vão direto para a sua pasta no escritório, e alguém confere assim que assumir o atendimento.',
 '[]'::jsonb, 'triagem', 5),

('financeiro',
E'Certo, assunto financeiro. 💰\n\nJá estou chamando quem cuida disso no escritório.',
 '[]'::jsonb, 'financeiro', 6),

('humano',
E'Claro! Já estou chamando alguém do escritório. 🙂\n\nPode escrever sua dúvida aqui que a pessoa lê tudo.',
 '[]'::jsonb, 'triagem', 7),

('nao_entendi',
E'Desculpe, não consegui entender. 😅\n\nVou chamar alguém do escritório para falar com você — é mais rápido assim.',
 '[]'::jsonb, 'triagem', 8),

('fora_horario',
E'Recebemos sua mensagem! 🌙\n\nO escritório atende de segunda a sexta, das 7h às 17h. Fora desse horário a gente responde no próximo dia útil — mas pode deixar sua mensagem aqui que já fica registrada.',
 '[]'::jsonb, null, 9)
on conflict (chave) do nothing;

insert into config_app (chave, valor) values
  ('zap_hora_inicio','07:00'), ('zap_hora_fim','17:00'), ('zap_dias_uteis','1,2,3,4,5'),
  -- segundos de silêncio do bot depois de falar: quem manda "oi", "bom dia" e
  -- "alguém aí?" em cinco segundos recebe um menu, não três
  ('zap_pausa_bot','15'), ('zap_bot_ligado','sim')
on conflict (chave) do nothing;

create or replace function zap_no_horario(p_quando timestamptz default now())
returns boolean
language sql stable security definer set search_path = public as $$
  with h as (
    select (select valor from config_app where chave='zap_hora_inicio') as ini,
           (select valor from config_app where chave='zap_hora_fim')    as fim,
           (select valor from config_app where chave='zap_dias_uteis')  as dias,
           (p_quando at time zone 'America/Sao_Paulo') as agora
  )
  select coalesce(
    extract(isodow from agora)::text = any (string_to_array(coalesce(dias,'1,2,3,4,5'), ','))
    and agora::time >= coalesce(ini,'07:00')::time
    and agora::time <  coalesce(fim,'17:00')::time, true)
  from h
$$;

-- O que o robô faz depois de saber a opção (achou), ou de não saber (null):
-- chamado pelo zap_bot e pela triagem por IA (F259), que decide depois.
create or replace function zap_bot_seguir(p_conversa uuid, p_vai text) returns void
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; p zap_bot_passos; achou text := p_vai; txt text;
begin
  select * into c from zap_conversas where id = p_conversa;
  select * into p from zap_bot_passos where chave=c.bot_passo and ativo;
  if not found then return; end if;

  if achou is null then
    -- ninguém fica preso no menu: na segunda vez sem entender, vai para gente
    update zap_conversas set bot_erros = bot_erros + 1 where id=p_conversa;
    if c.bot_erros + 1 >= 2 then achou := 'nao_entendi';
    else
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      values (p_conversa, 'saida', true,
              'Não entendi 🤔 — responda com o número da opção, por favor.' || E'\n\n' || p.texto,
              'fila');
      return;
    end if;
  end if;

  -- quem pergunta do processo recebe a etapa pública na hora (a mesma do
  -- portal) e só passa a uma pessoa se quiser; sem etapa, segue para a equipe
  if achou = 'processo' and c.bot_passo <> 'situacao'
     and coalesce((select valor from config_app where chave='zap_robo_novo'),'nao') = 'sim' then
    txt := zap_situacao(p_conversa);
    if txt is not null and exists (select 1 from zap_bot_passos where chave='situacao' and ativo) then
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      values (p_conversa, 'saida', true, txt, 'fila');
      update zap_conversas set bot_passo='situacao', bot_erros=0 where id=p_conversa;
      return;
    end if;
  end if;

  select * into p from zap_bot_passos where chave=achou and ativo;
  if not found then return; end if;
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
  values (p_conversa, 'saida', true, p.texto, 'fila');
  update zap_conversas set bot_passo=achou, bot_erros=0 where id=p_conversa;
  if p.entrega_setor is not null then
    perform zap_entregar(p_conversa, p.entrega_setor, p.chave);
  end if;
end $$;
revoke execute on function zap_bot_seguir(uuid, text) from public, anon, authenticated;

-- O bot em si. Roda no banco, e não na ponte, porque assim vale para qualquer
-- caminho de entrada — a ponte de hoje, o SMBot, ou a API oficial amanhã.
create or replace function zap_bot() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c zap_conversas; p zap_bot_passos; op jsonb; achou text; txt text; ultimo timestamptz;
  pausa integer;
begin
  if new.direcao <> 'entrada' then return new; end if;
  -- interruptor geral: dia de escritório cheio, ou robô dando problema, a
  -- equipe desliga tudo numa linha sem precisar de programador
  if coalesce((select valor from config_app where chave='zap_bot_ligado'),'sim') <> 'sim'
    then return new; end if;
  select * into c from zap_conversas where id = new.conversa_id;
  -- humano no comando: o bot cala a boca. Nada é pior que robô falando por
  -- cima do advogado.
  if c.atendente_id is not null or not c.bot_ativo then return new; end if;

  -- cliente que manda três mensagens seguidas não merece três menus
  pausa := coalesce((select valor from config_app where chave='zap_pausa_bot'), '15')::int;
  select max(criado_em) into ultimo from zap_mensagens
   where conversa_id = new.conversa_id and por_bot;
  if ultimo is not null and pausa > 0
     and ultimo > now() - make_interval(secs => pausa) then return new; end if;

  if c.bot_passo is null then                       -- primeiro contato
    if not zap_no_horario() then
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      select new.conversa_id, 'saida', true, texto, 'fila'
        from zap_bot_passos where chave='fora_horario' and ativo;
    end if;
    select * into p from zap_bot_passos where chave='inicio' and ativo;
    if not found then return new; end if;
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
    values (new.conversa_id, 'saida', true, p.texto, 'fila');
    update zap_conversas set bot_passo='inicio' where id=new.conversa_id;
    return new;
  end if;

  select * into p from zap_bot_passos where chave=c.bot_passo and ativo;
  if not found then return new; end if;

  txt := lower(translate(coalesce(new.texto,''),
    'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ',
    'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'));
  for op in select * from jsonb_array_elements(p.opcoes) loop
    if trim(txt) = lower(op->>'tecla')
       or (coalesce(op->>'quando','') <> '' and txt ~ (op->>'quando')) then
      achou := op->>'vai'; exit;
    end if;
  end loop;

  -- texto livre que nenhuma opção reconheceu: a IA lê e escolhe a opção do
  -- menu (F259). A resposta volta por zap_triagem_aplicar; se não voltar em
  -- 60 s, o zap_relogio segue o caminho de antes (zap_triagem_vencidas).
  if achou is null and trim(txt) <> '' and jsonb_array_length(p.opcoes) > 1
     and coalesce((select valor from config_app where chave='zap_robo_ia'),'nao') = 'sim'
     and coalesce((select valor from config_app where chave='zap_triagem_url'),'') <> '' then
    update zap_mensagens set bot_ia = 'pedida:' || c.bot_passo where id = new.id;
    begin
      perform net.http_post(
        url := (select valor from config_app where chave='zap_triagem_url'),
        body := jsonb_build_object('mensagem_id', new.id),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 20000);
    exception when others then null;   -- sem pg_net, a espera de 60 s resolve
    end;
    return new;
  end if;

  perform zap_bot_seguir(new.conversa_id, achou);
  return new;
end $$;

-- depois do zap_toque (t < z), para o bot ler a conversa já atualizada
drop trigger if exists zap_zbot_ins on zap_mensagens;
create trigger zap_zbot_ins after insert on zap_mensagens
  for each row execute function zap_bot();

-- Colaborador que responde cala o bot na mesma hora. F339: responder não assume a
-- conversa; assumir é o botão "Assumir a conversa" (zap_assumir).
create or replace function zap_humano_assumiu() returns trigger
language plpgsql as $$
begin
  if new.direcao='saida' and new.autor_id is not null and not new.por_bot then
    update zap_conversas set bot_ativo=false where id=new.conversa_id;
  end if;
  return new;
end $$;
drop trigger if exists zap_humano_ins on zap_mensagens;
create trigger zap_humano_ins after insert on zap_mensagens
  for each row execute function zap_humano_assumiu();

-- ══ O robô que responde, espera e pode ser conduzido (F258) ═══════════════
-- Três coisas do Kapso trazidas para a nossa ponte, sem a API oficial:
-- 1. quem pergunta do processo recebe a etapa pública na hora, a mesma do
--    portal (catálogo, fase atual e não desatualizada), e só se o número que
--    escreve é o telefone principal da ficha, com DDD: o da filha, o vinculado
--    à mão e o desconhecido seguem para a equipe, como antes;
-- 2. cada passo pode esperar: sem resposta em espera_min minutos, o robô vai
--    a espera_vai (um lembrete, uma pessoa) ou, sem destino, volta ao começo
--    calado, para a próxima mensagem receber o menu;
-- 3. a equipe vê em que passo a conversa está e leva o robô a outro passo
--    (zap_bot_ir), inclusive devolvendo ao robô a conversa que alguém assumiu.
alter table zap_bot_passos add column if not exists espera_min integer
  check (espera_min is null or espera_min > 0);
alter table zap_bot_passos add column if not exists espera_vai text;
alter table zap_conversas add column if not exists bot_desde timestamptz;
-- nasce desligado: o Paulo liga pelo CRM (Configurações › WhatsApp) quando quiser
insert into config_app (chave, valor) values ('zap_robo_novo','nao') on conflict (chave) do nothing;

create or replace function zap_bot_desde() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.bot_passo is distinct from old.bot_passo then
    new.bot_desde := case when new.bot_passo is null then null else now() end;
  end if;
  return new;
end $$;
drop trigger if exists zap_bot_desde on zap_conversas;
create trigger zap_bot_desde before insert or update on zap_conversas
  for each row execute function zap_bot_desde();

do $$ begin
  if not exists (select 1 from zap_bot_passos where chave='situacao') then
    insert into zap_bot_passos (chave, texto, opcoes, entrega_setor, ordem, espera_min) values
    ('situacao',
     E'Se quiser falar com alguém do escritório, é só responder aqui que eu chamo quem cuida do seu processo.',
     -- qualquer resposta, até foto ou áudio, vai para quem cuida do processo
     '[{"tecla":"","quando":"^","vai":"processo"}]'::jsonb, null, 10, 1440);
  end if;
  if not exists (select 1 from zap_bot_passos where chave='lembrete') then
    insert into zap_bot_passos (chave, texto, opcoes, entrega_setor, ordem, espera_min)
    select 'lembrete',
           E'Olá! Ainda podemos ajudar? Responda com o número de uma das opções acima, ou *0* para falar com alguém do escritório.',
           opcoes, null, 11, 1440
      from zap_bot_passos where chave='inicio';
    update zap_bot_passos set espera_min=120, espera_vai='lembrete' where chave='inicio';
  end if;
end $$;

-- DDD + 8 últimos dígitos: o WhatsApp de conta antiga não tem o nono dígito,
-- e só os 8 últimos (fone_chave) confundem números de DDDs diferentes
create or replace function fone_ddd8(p text) returns text
language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p,''), '\D', '', 'g');
begin
  if length(d) >= 12 and left(d, 2) = '55' then d := substr(d, 3); end if;
  d := ltrim(d, '0');
  if length(d) < 10 then return null; end if;
  return left(d, 2) || right(d, 8);
end $$;

-- espelho do ETAPAS_POR_FASE do portal_common.py e do app.html (o teste
-- tests/test_etapa_portal.py confere que são iguais)
create or replace function zap_etapas_publicas() returns table (fase text, etapa text)
language sql immutable as $$
  values
  -- etapas:inicio
  ('escritorio','em atendimento'), ('escritorio','reunindo documentos'),
  ('escritorio','análise de direito'), ('escritorio','aguardando o cliente'),
  ('inss','requerimento protocolado'), ('inss','aguardando perícia'), ('inss','perícia realizada'),
  ('inss','em exigência'), ('inss','aguardando análise'), ('inss','decidido'),
  ('conselho','recurso protocolado'), ('conselho','aguardando distribuição'), ('conselho','em diligência'),
  ('conselho','em pauta'), ('conselho','julgado'),
  ('judicial','ação distribuída'), ('judicial','aguardando citação'), ('judicial','contestação apresentada'),
  ('judicial','perícia designada'), ('judicial','perícia realizada'), ('judicial','aguardando sentença'),
  ('judicial','sentença publicada'), ('judicial','em recurso'),
  ('peticao_inicial','a redigir'), ('peticao_inicial','redigida'), ('peticao_inicial','a protocolar'),
  ('pagamento','aguardando implantação'), ('pagamento','benefício implantado'), ('pagamento','aguardando RPV'),
  ('pagamento','RPV expedida'), ('pagamento','recebido'),
  ('aposentadoria_futura','monitorando'), ('aposentadoria_futura','documentação em dia'),
  ('aposentadoria_futura','pronto para protocolar')
  -- etapas:fim
$$;

-- a etapa que pode sair para o cliente: a mesma regra do etapa_publicavel()
-- do portal_common.py (fase atual, no Judicial também a da execução, e não a
-- marcada como desatualizada em casos.trilha.velha)
create or replace function zap_etapa_publica(k casos) returns text
language plpgsql stable set search_path = public as $$
declare v_fase text := k.fase; v_de text; v_etapa text := trim(coalesce(k.etapa, ''));
begin
  if v_fase = 'outro' then
    v_de := coalesce(k.ronda->>'prazo_de', k.origem_lista, '');
    v_fase := case when v_de like '%INSS%' then 'inss' when v_de like '%Conselho%' then 'conselho'
                   when v_de like '%Judicial%' then 'judicial' when v_de like '%Peti%' then 'peticao_inicial'
                   when v_de like '%Escrit%' then 'escritorio' end;
  end if;
  if v_etapa = '' or not exists (select 1 from zap_etapas_publicas() e
       where e.etapa = v_etapa and (e.fase = v_fase or (v_fase = 'judicial' and e.fase = 'pagamento'))) then
    return null;
  end if;
  if jsonb_typeof(k.trilha->'velha') = 'object' and k.trilha->'velha'->>'etapa' = v_etapa then return null; end if;
  return v_etapa;
end $$;

-- o texto da situação, ou null quando não há o que dizer com segurança
create or replace function zap_situacao(p_conversa uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare c zap_conversas; v_tel text; v_linhas text := ''; v_n integer := 0; k casos; e text;
begin
  select * into c from zap_conversas where id = p_conversa;
  if not found or c.cliente_id is null then return null; end if;
  select telefone into v_tel from clientes where id = c.cliente_id;
  if fone_ddd8(c.telefone) is null or fone_ddd8(c.telefone) is distinct from fone_ddd8(v_tel) then
    return null;
  end if;
  for k in select * from casos
            where cliente_id = c.cliente_id and fase <> 'encerrado' and not coalesce(pre_caso, false)
            order by criado_em loop
    e := zap_etapa_publica(k);
    if e is null then continue; end if;
    v_n := v_n + 1;
    exit when v_n > 3;
    v_linhas := v_linhas || E'\n• ' || coalesce(nullif(trim(k.beneficio), ''), k.titulo) || ': *' || e || '*';
  end loop;
  if v_linhas = '' then return null; end if;
  return 'A situação atual ' || case when v_n > 1 then 'dos seus processos' else 'do seu processo' end
         || ' no escritório:' || v_linhas || E'\n\n'
         || (select texto from zap_bot_passos where chave = 'situacao');
end $$;

-- a espera de cada passo; roda no zap_relogio (a ponte chama a cada 30 s)
create or replace function zap_bot_esperas() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; q zap_bot_passos; n integer := 0;
begin
  if coalesce((select valor from config_app where chave='zap_bot_ligado'),'sim') <> 'sim'
     or coalesce((select valor from config_app where chave='zap_robo_novo'),'nao') <> 'sim' then return 0; end if;
  for r in select c.id, p.espera_vai from zap_conversas c join zap_bot_passos p on p.chave = c.bot_passo
            where c.bot_ativo and c.atendente_id is null and c.status <> 'resolvida'
              and p.espera_min is not null and c.bot_desde < now() - make_interval(mins => p.espera_min)
              and not exists (select 1 from zap_mensagens m where m.conversa_id = c.id
                                and m.direcao = 'entrada' and m.criado_em > c.bot_desde) loop
    if r.espera_vai is null then
      update zap_conversas set bot_passo = null, bot_erros = 0 where id = r.id;
      continue;
    end if;
    -- lembrete de madrugada é pior do que lembrete nenhum: espera o expediente
    if not zap_no_horario() then continue; end if;
    select * into q from zap_bot_passos where chave = r.espera_vai and ativo;
    if not found then
      update zap_conversas set bot_passo = null, bot_erros = 0 where id = r.id;
      continue;
    end if;
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
    values (r.id, 'saida', true, q.texto, 'fila');
    update zap_conversas set bot_passo = q.chave, bot_erros = 0, bot_desde = now() where id = r.id;
    if q.entrega_setor is not null then perform zap_entregar(r.id, q.entrega_setor, q.chave); end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- levar o robô a um passo: manda o texto do passo, devolve a conversa ao robô
-- e deixa a nota de quem fez. Mesma permissão de transferir.
create or replace function zap_bot_ir(p_conversa uuid, p_passo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_eu uuid := eu_colab(); v_dono uuid; q zap_bot_passos;
begin
  select atendente_id into v_dono from zap_conversas where id = p_conversa;
  if not found then raise exception 'conversa inexistente'; end if;
  if v_eu is not null and not zap_gestor() and v_dono is not null and v_dono <> v_eu then
    raise exception 'Só quem atende a conversa (ou o gestor) pode devolver ao robô.';
  end if;
  select * into q from zap_bot_passos where chave = p_passo and ativo;
  if not found then raise exception 'passo do robô inexistente ou desligado: %', p_passo; end if;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas
     set atendente_id = null, bot_ativo = true, bot_passo = q.chave, bot_erros = 0, bot_desde = now(),
         status = case when status = 'resolvida' then 'aberta' else status end
   where id = p_conversa;
  perform zap_nota_sistema(p_conversa, v_eu, '↺ ' || zap_nome_colab(v_eu) || ' levou o robô ao passo "' || q.chave || '"');
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
  values (p_conversa, 'saida', true, q.texto, 'fila');
  if q.entrega_setor is not null then perform zap_entregar(p_conversa, q.entrega_setor, q.chave); end if;
end $$;

-- ══ A triagem do texto livre por IA (F259, o nó "decide" do Kapso) ════════
-- O menu reconhece o número e as palavras de cada opção (quando). O que sobra,
-- como "minha aposentadoria saiu?", ia para "não entendi". Com zap_robo_ia
-- ligado, o zap_bot marca a mensagem (bot_ia = 'pedida:<passo>') e chama a
-- Edge Function zap_triagem, que pede ao Claude só a ESCOLHA de uma opção do
-- menu (nunca uma resposta ao cliente) e devolve por zap_triagem_aplicar.
-- Sem resposta em 60 s (função fora do ar, sem chave), o relógio segue o
-- caminho de antes. Nasce desligado.
alter table zap_mensagens add column if not exists bot_ia text;
insert into config_app (chave, valor) values ('zap_robo_ia','nao') on conflict (chave) do nothing;
insert into config_app (chave, valor)
values ('zap_triagem_url','https://bhdyatqaebpzufridwkh.supabase.co/functions/v1/zap_triagem')
on conflict (chave) do nothing;

-- a função pega a mensagem uma vez só (a chamada repetida não gasta IA)
create or replace function zap_triagem_pegar(p_msg uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; p zap_bot_passos;
begin
  update zap_mensagens set bot_ia = 'lendo:' || substr(bot_ia, 8)
   where id = p_msg and bot_ia like 'pedida:%' and criado_em > now() - interval '5 minutes'
  returning * into m;
  if not found then return null; end if;
  select * into p from zap_bot_passos where chave = substr(m.bot_ia, 7);
  if not found then return null; end if;
  return jsonb_build_object('texto', m.texto, 'passo', p.chave, 'menu', p.texto, 'opcoes', p.opcoes);
end $$;

create or replace function zap_triagem_aplicar(p_msg uuid, p_vai text) returns void
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; v_passo text; v_vai text;
begin
  select * into m from zap_mensagens where id = p_msg and (bot_ia like 'pedida:%' or bot_ia like 'lendo:%')
    for update;
  if not found then return; end if;
  v_passo := split_part(m.bot_ia, ':', 2);
  -- só vale opção que o passo tem: a IA não inventa destino
  select o->>'vai' into v_vai from zap_bot_passos p, jsonb_array_elements(p.opcoes) o
   where p.chave = v_passo and o->>'vai' = p_vai limit 1;
  update zap_mensagens set bot_ia = 'ia:' || coalesce(v_vai, 'nenhuma') where id = p_msg;
  select * into c from zap_conversas where id = m.conversa_id;
  -- a conversa andou enquanto a IA lia (gente assumiu, outra mensagem veio): não mexe
  if not c.bot_ativo or c.atendente_id is not null or c.bot_passo is distinct from v_passo
     or exists (select 1 from zap_mensagens x where x.conversa_id = m.conversa_id
                  and x.direcao = 'entrada' and x.seq > m.seq) then
    return;
  end if;
  if v_vai is not null then
    perform zap_nota_sistema(m.conversa_id, null, 'Robô: a IA leu "' || left(coalesce(m.texto, ''), 80)
            || '" como a opção "' || v_vai || '"');
  end if;
  perform zap_bot_seguir(m.conversa_id, v_vai);
end $$;

create or replace function zap_triagem_vencidas() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in select id from zap_mensagens
            where (bot_ia like 'pedida:%' or bot_ia like 'lendo:%') and criado_em < now() - interval '60 seconds'
            order by criado_em loop
    perform zap_triagem_aplicar(r.id, null);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function zap_triagem_pegar(uuid) from public, anon, authenticated;
revoke execute on function zap_triagem_aplicar(uuid, text) from public, anon, authenticated;
revoke execute on function zap_triagem_vencidas() from public, anon, authenticated;
grant execute on function zap_triagem_pegar(uuid) to service_role;
grant execute on function zap_triagem_aplicar(uuid, text) to service_role;

-- ══ Da conversa para o processo ═══════════════════════════════════════════
-- A conversa é do CLIENTE; o andamento é do PROCESSO. São coisas diferentes,
-- e por isso a mensagem NÃO vira andamento sozinha: se virasse, o histórico
-- do processo encheria de "bom dia" e "obrigado", e a linha do tempo que a
-- gente leva para o cliente ver deixaria de valer alguma coisa.
--
-- Quem decide é o atendente: leu, achou que importa, escolhe em qual processo
-- entra e promove. O texto vai marcado com a origem, para todo mundo saber
-- que aquilo saiu da boca do cliente e não da conclusão do escritório.
alter table andamentos add column if not exists zap_mensagem_id uuid
  references zap_mensagens(id) on delete set null;
-- o banco que já existe não aprendeu 'whatsapp' só porque o create mudou
alter table andamentos drop constraint if exists andamentos_origem_check;
alter table andamentos add constraint andamentos_origem_check
  check (origem in ('app','todo','dou','whatsapp'));
-- a mesma mensagem não vira dois andamentos no mesmo processo
create unique index if not exists andamentos_de_zap
  on andamentos (caso_id, zap_mensagem_id) where zap_mensagem_id is not null;

create or replace function zap_virar_andamento(p_mensagem uuid, p_caso uuid,
                                               p_autor uuid default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; v_id uuid; v_quem text; v_txt text;
begin
  select * into m from zap_mensagens where id = p_mensagem;
  if not found then raise exception 'mensagem inexistente'; end if;
  select coalesce(nullif(trim(c.nome_perfil),''), c.telefone) into v_quem
    from zap_conversas c where c.id = m.conversa_id;

  v_txt := case m.direcao
                when 'entrada' then 'Cliente pelo WhatsApp'
                when 'interna' then 'Nota interna do atendimento'
                else 'Enviado ao cliente pelo WhatsApp' end
        || coalesce(' (' || v_quem || ')', '') || ': '
        || coalesce(nullif(trim(m.texto),''), '[' || m.tipo || ']')
        || coalesce(' 📎 ' || m.midia_nome, '');

  insert into andamentos (caso_id, autor_id, texto, origem, zap_mensagem_id, criado_em)
  values (p_caso, p_autor, v_txt, 'whatsapp', p_mensagem,
          coalesce(m.quando_wa, m.criado_em))
  on conflict (caso_id, zap_mensagem_id) where zap_mensagem_id is not null
  do nothing
  returning id into v_id;
  if v_id is null then      -- já tinha sido promovida antes
    select id into v_id from andamentos
     where caso_id = p_caso and zap_mensagem_id = p_mensagem;
  end if;
  return v_id;
end $$;

-- ══ Avisos automáticos ════════════════════════════════════════════════════
-- Lembrar o cliente da perícia é a mensagem que mais evita estrago: quem
-- falta à perícia perde o benefício. Cada regra diz quantos dias antes avisar
-- e com que texto; o gerador roda de hora em hora e enfileira o que vence.
--
-- Três travas, todas por causa de como isso dá errado na vida real:
--   1. nunca duas vezes  — chave única por (regra, evento, dia);
--   2. nunca fora do horário — ninguém quer WhatsApp do advogado às 6h;
--   3. nunca sem conferir, quando a regra pedir — modo 'revisar' cria a
--      mensagem como rascunho, e alguém aperta enviar.
create table if not exists zap_avisos (
  chave      text primary key,          -- 'pericia_3d', 'audiencia_1d'…
  descricao  text not null,
  sobre      text not null check (sobre in ('evento','cadunico','dcb','aniversario')),
  tipo_ev    text,                      -- 'Perícia', 'Audiência'… null = todos
  dias_antes integer not null,
  texto      text not null,             -- {nome} {data} {hora} {local} {tipo} {beneficio}
  revisar    boolean not null default false,
  ativo      boolean not null default true,
  ordem      integer not null default 0
);

-- 'rascunho' não é enviado pela ponte: espera alguém apertar enviar
alter table zap_mensagens drop constraint if exists zap_mensagens_status_check;
alter table zap_mensagens add constraint zap_mensagens_status_check
  check (status in ('rascunho','fila','enviando','enviada','entregue','lida','erro','interna'));
alter table zap_mensagens drop constraint if exists zap_mensagens_direcao_check;
alter table zap_mensagens add constraint zap_mensagens_direcao_check
  check (direcao in ('entrada','saida','interna'));
-- A trava: nota interna não entra na fila de envio, aconteça o que acontecer
-- na tela. A ponte só lê status='fila', e o banco garante que nota nenhuma
-- chegue lá.
alter table zap_mensagens drop constraint if exists zap_interna_nao_sai;
alter table zap_mensagens add constraint zap_interna_nao_sai
  check (direcao <> 'interna' or status = 'interna');
alter table zap_mensagens add column if not exists aviso_chave text;
alter table zap_mensagens add column if not exists aviso_ref uuid;
-- a trava de "nunca duas vezes": mesma regra, mesma perícia, uma vez só
create unique index if not exists zap_msg_aviso_unico
  on zap_mensagens (aviso_chave, aviso_ref) where aviso_chave is not null;

insert into zap_avisos (chave, descricao, sobre, tipo_ev, dias_antes, texto, revisar, ordem) values
('pericia_3d','Perícia — 3 dias antes','evento','Perícia',3,
E'Olá, {nome}! Aqui é do escritório Paulo R. Tercini Filho. 🙂\n\nPassando para lembrar que sua *perícia médica* está marcada para *{data} às {hora}*{local}.\n\nLeve documento com foto, e TODOS os seus exames, laudos e receitas — inclusive os antigos. Chegue com 30 minutos de antecedência.\n\nSe não puder comparecer, avise a gente o quanto antes: faltar sem justificar faz o pedido ser negado.',
 false, 1),
('pericia_1d','Perícia — véspera','evento','Perícia',1,
E'Oi, {nome}! Sua *perícia é amanhã, {data}, às {hora}*{local}. 🩺\n\nNão esqueça o documento com foto e a pasta com os exames e laudos.\n\nQualquer imprevisto, fale com a gente.',
 false, 2),
('audiencia_7d','Audiência — 7 dias antes','evento','Audiência',7,
E'Olá, {nome}! Aqui é do escritório Paulo R. Tercini Filho.\n\nSua *audiência* foi marcada para *{data} às {hora}*{local}.\n\nNos próximos dias vamos combinar com você como será. Guarde a data. 🗓️',
 false, 3),
('audiencia_1d','Audiência — véspera','evento','Audiência',1,
E'Oi, {nome}! Sua *audiência é amanhã, {data}, às {hora}*{local}. ⚖️\n\nLeve documento com foto e chegue com antecedência. Estamos à disposição.',
 false, 4),
('social_3d','Avaliação social — 3 dias antes','evento','Avaliação social',3,
E'Olá, {nome}! Sua *avaliação social* está marcada para *{data} às {hora}*{local}.\n\nLeve documento com foto e comprovante de residência. Se alguém da família puder acompanhar, melhor.',
 false, 5),
('cadunico_60d','CadÚnico do LOAS — 60 dias antes de vencer','cadunico',null,60,
E'Olá, {nome}! Aqui é do escritório Paulo R. Tercini Filho.\n\nSeu benefício de BPC/LOAS exige o *Cadastro Único (CadÚnico) atualizado a cada 2 anos*, e o seu vence em *{data}*.\n\nProcure o CRAS do seu bairro com RG, CPF, comprovante de residência e os documentos de quem mora com você, e peça a ATUALIZAÇÃO CADASTRAL. Sem isso o INSS pode bloquear o pagamento.\n\nQualquer dúvida, fale com a gente. 🙏',
 false, 6)
on conflict (chave) do nothing;

-- bancos que nasceram antes do 'dcb' precisam do check novo
alter table zap_avisos drop constraint if exists zap_avisos_sobre_check;
alter table zap_avisos add constraint zap_avisos_sobre_check
  check (sobre in ('evento','cadunico','dcb','aniversario'));
insert into zap_avisos (chave, descricao, sobre, tipo_ev, dias_antes, texto, revisar, ordem) values
('dcb_15d','DCB — 15 dias antes da cessação','dcb',null,15,
E'Olá, {nome}! Aqui é do escritório Paulo R. Tercini Filho.\n\nSeu benefício tem *cessação programada para {data}* (a DCB). Se você ainda não tem condições de voltar ao trabalho, é hora de *pedir a prorrogação* — o escritório cuida do pedido, mas precisamos de um *atestado ou laudo médico atualizado*.\n\nPode mandar a foto do documento por aqui mesmo. 🙏',
 false, 7)
on conflict (chave) do nothing;

insert into zap_avisos (chave, descricao, sobre, tipo_ev, dias_antes, texto, revisar, ordem) values
('aniversario','Aniversário do cliente 🎂','aniversario',null,0,
E'Feliz aniversário, {nome}! 🎂\n\nO escritório Paulo R. Tercini Filho deseja um dia muito feliz, com saúde e ao lado de quem você gosta.\n\nConte sempre com a gente. 🤝',
 false, 8)
on conflict (chave) do nothing;

insert into config_app (chave, valor) values ('zap_avisos_ligado','sim')
on conflict (chave) do nothing;

-- Monta o texto trocando {nome}, {data}, {hora}… O primeiro nome, e não o
-- nome inteiro: "Olá, Maria das Dores Ferreira" não é como gente fala.
create or replace function zap_texto_aviso(p_modelo text, p_nome text,
  p_quando timestamptz, p_local text default null, p_tipo text default null,
  p_beneficio text default null) returns text
language sql immutable as $$
  select replace(replace(replace(replace(replace(replace(p_modelo,
    '{nome}',      coalesce(split_part(trim(p_nome), ' ', 1), '')),
    '{data}',      coalesce(to_char(p_quando at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'), '')),
    '{hora}',      coalesce(to_char(p_quando at time zone 'America/Sao_Paulo', 'HH24:MI'), '')),
    '{local}',     coalesce(', em ' || nullif(trim(p_local),''), '')),
    '{tipo}',      coalesce(p_tipo, '')),
    '{beneficio}', coalesce(p_beneficio, ''))
$$;

-- Roda de hora em hora (a ponte chama). Idempotente de propósito: chamar dez
-- vezes no mesmo dia não manda dez mensagens.
create or replace function zap_gerar_avisos(p_hoje date default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare r record; v_conv uuid; v_txt text; v_st text; n integer := 0; v_hoje date;
begin
  if coalesce((select valor from config_app where chave='zap_avisos_ligado'),'sim') <> 'sim'
    then return 0; end if;
  -- fora do expediente ninguém dispara nada: a mensagem espera o dia começar
  if p_hoje is null and not zap_no_horario() then return 0; end if;
  v_hoje := coalesce(p_hoje, (now() at time zone 'America/Sao_Paulo')::date);

  for r in
    -- perícias, audiências e avaliações que caem na data da regra
    select a.chave, a.texto, a.revisar, e.id as ref, c.id as cliente_id, c.nome, c.telefone,
           e.data_hora as quando, e.local, e.tipo, k.beneficio
      from zap_avisos a
      join eventos e on a.sobre='evento'
                    and (a.tipo_ev is null or e.tipo = a.tipo_ev)
                    and e.status = 'agendada'
                    and (e.data_hora at time zone 'America/Sao_Paulo')::date
                        = v_hoje + a.dias_antes
      join casos k on k.id = e.caso_id and k.fase <> 'encerrado'
      join clientes c on c.id = k.cliente_id
     where a.ativo and coalesce(c.telefone,'') <> ''
    union all
    -- CadÚnico do LOAS idoso: vence dois anos depois da última atualização
    select a.chave, a.texto, a.revisar, k.id as ref, c.id, c.nome, c.telefone,
           ((k.cadunico + interval '2 years') at time zone 'America/Sao_Paulo') as quando,
           null, null, k.beneficio
      from zap_avisos a
      join casos k on a.sobre='cadunico' and k.cadunico is not null
                  and (k.cadunico + interval '2 years')::date = v_hoje + a.dias_antes
      join clientes c on c.id = k.cliente_id
     where a.ativo and coalesce(c.telefone,'') <> ''
    union all
    -- DCB: só enquanto a prorrogação NÃO foi pedida — pedida, o alarme cala
    select a.chave, a.texto, a.revisar, k.id as ref, c.id, c.nome, c.telefone,
           (k.dcb::timestamp at time zone 'America/Sao_Paulo') as quando,
           null, null, k.beneficio
      from zap_avisos a
      join casos k on a.sobre='dcb' and k.dcb is not null
                  and not k.dcb_prorrogacao_pedida and k.fase <> 'encerrado'
                  and k.dcb = v_hoje + a.dias_antes
                  -- F1533 · honorários do mesmo NB e da mesma DCB de caso em andamento: um aviso só
                  and not (k.fase = 'pagamento' and exists (select 1 from casos x where x.cliente_id = k.cliente_id and x.id <> k.id
                    and x.fase not in ('pagamento','encerrado') and x.dcb = k.dcb
                    and regexp_replace(x.nb,'\D','','g') = regexp_replace(k.nb,'\D','','g')))
      join clientes c on c.id = k.cliente_id
     where a.ativo and coalesce(c.telefone,'') <> ''
    union all
    -- aniversário: dia e mês do nascimento (DDMMAAAA). A chave leva o ANO,
    -- para o parabéns repetir ano que vem sem repetir hoje.
    select a.chave || ':' || to_char(v_hoje,'YYYY') as chave, a.texto, a.revisar,
           c.id as ref, c.id, c.nome, c.telefone,
           (v_hoje::timestamp at time zone 'America/Sao_Paulo') as quando,
           null, null, null
      from zap_avisos a
      join clientes c on a.sobre='aniversario'
                     and length(regexp_replace(coalesce(c.dn,''),'\D','','g')) = 8
                     and substr(regexp_replace(c.dn,'\D','','g'),1,4) = to_char(v_hoje,'DDMM')
     where a.ativo and coalesce(c.telefone,'') <> ''
  loop
    v_conv := zap_abrir(r.telefone, r.nome);
    v_txt  := zap_texto_aviso(r.texto, r.nome, r.quando, r.local, r.tipo, r.beneficio);
    v_st   := case when r.revisar then 'rascunho' else 'fila' end;
    begin
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status,
                                 aviso_chave, aviso_ref)
      values (v_conv, 'saida', true, v_txt, v_st, r.chave, r.ref);
      n := n + 1;
    exception when unique_violation then
      null;      -- já foi avisado: é para isso que a chave única existe
    end;
  end loop;
  return n;
end $$;
revoke all on function zap_gerar_avisos(date) from public;
grant execute on function zap_gerar_avisos(date) to anon, authenticated;

-- ══ Calendário de pagamento do INSS ═══════════════════════════════════════
-- Quando o benefício cai na conta, pelo último algarismo do NB ANTES do
-- traço (o dígito depois do hífen é verificador e não conta): 0104-7 é
-- final 4.
--
-- São duas tabelas, e a diferença importa: quem recebe até um salário mínimo
-- é pago ainda dentro do mês de competência; quem recebe acima recebe nos
-- primeiros dias do mês seguinte.
--
-- ⚠ ESTA TABELA É DE 2026, e vai até a competência dez/26 (paga em jan/27).
-- Fora desse intervalo o sistema NÃO adivinha: ele avisa que a tabela do ano
-- novo precisa ser cadastrada. Chutar data de pagamento para cliente é pior
-- que não informar nada.
--
-- Para atualizar em 2027: pegue a tabela nova no site do INSS e substitua o
-- bloco de INSERT abaixo. Nada mais no sistema precisa mudar.
create table if not exists inss_calendario (
  competencia date     not null,          -- 1º dia do mês de referência
  faixa       text     not null check (faixa in ('ate','acima')),
  final       smallint not null check (final between 0 and 9),
  pagamento   date     not null,
  primary key (competencia, faixa, final)
);
insert into inss_calendario (competencia, faixa, final, pagamento) values
  ('2025-12-01','ate',1,'2025-12-22'),
  ('2025-12-01','acima',1,'2026-01-02'),
  ('2025-12-01','ate',2,'2025-12-23'),
  ('2025-12-01','acima',2,'2026-01-05'),
  ('2025-12-01','ate',3,'2025-12-26'),
  ('2025-12-01','acima',3,'2026-01-06'),
  ('2025-12-01','ate',4,'2025-12-29'),
  ('2025-12-01','acima',4,'2026-01-07'),
  ('2025-12-01','ate',5,'2025-12-30'),
  ('2025-12-01','acima',5,'2026-01-08'),
  ('2025-12-01','ate',6,'2026-01-02'),
  ('2025-12-01','acima',6,'2026-01-02'),
  ('2025-12-01','ate',7,'2026-01-05'),
  ('2025-12-01','acima',7,'2026-01-05'),
  ('2025-12-01','ate',8,'2026-01-06'),
  ('2025-12-01','acima',8,'2026-01-06'),
  ('2025-12-01','ate',9,'2026-01-07'),
  ('2025-12-01','acima',9,'2026-01-07'),
  ('2025-12-01','ate',0,'2026-01-08'),
  ('2025-12-01','acima',0,'2026-01-08'),
  ('2026-01-01','ate',1,'2026-01-26'),
  ('2026-01-01','acima',1,'2026-02-02'),
  ('2026-01-01','ate',2,'2026-01-27'),
  ('2026-01-01','acima',2,'2026-02-03'),
  ('2026-01-01','ate',3,'2026-01-28'),
  ('2026-01-01','acima',3,'2026-02-04'),
  ('2026-01-01','ate',4,'2026-01-29'),
  ('2026-01-01','acima',4,'2026-02-05'),
  ('2026-01-01','ate',5,'2026-01-30'),
  ('2026-01-01','acima',5,'2026-02-06'),
  ('2026-01-01','ate',6,'2026-02-02'),
  ('2026-01-01','acima',6,'2026-02-02'),
  ('2026-01-01','ate',7,'2026-02-03'),
  ('2026-01-01','acima',7,'2026-02-03'),
  ('2026-01-01','ate',8,'2026-02-04'),
  ('2026-01-01','acima',8,'2026-02-04'),
  ('2026-01-01','ate',9,'2026-02-05'),
  ('2026-01-01','acima',9,'2026-02-05'),
  ('2026-01-01','ate',0,'2026-02-06'),
  ('2026-01-01','acima',0,'2026-02-06'),
  ('2026-02-01','ate',1,'2026-02-23'),
  ('2026-02-01','acima',1,'2026-03-02'),
  ('2026-02-01','ate',2,'2026-02-24'),
  ('2026-02-01','acima',2,'2026-03-03'),
  ('2026-02-01','ate',3,'2026-02-25'),
  ('2026-02-01','acima',3,'2026-03-04'),
  ('2026-02-01','ate',4,'2026-02-26'),
  ('2026-02-01','acima',4,'2026-03-05'),
  ('2026-02-01','ate',5,'2026-02-27'),
  ('2026-02-01','acima',5,'2026-03-06'),
  ('2026-02-01','ate',6,'2026-03-02'),
  ('2026-02-01','acima',6,'2026-03-02'),
  ('2026-02-01','ate',7,'2026-03-03'),
  ('2026-02-01','acima',7,'2026-03-03'),
  ('2026-02-01','ate',8,'2026-03-04'),
  ('2026-02-01','acima',8,'2026-03-04'),
  ('2026-02-01','ate',9,'2026-03-05'),
  ('2026-02-01','acima',9,'2026-03-05'),
  ('2026-02-01','ate',0,'2026-03-06'),
  ('2026-02-01','acima',0,'2026-03-06'),
  ('2026-03-01','ate',1,'2026-03-25'),
  ('2026-03-01','acima',1,'2026-04-01'),
  ('2026-03-01','ate',2,'2026-03-26'),
  ('2026-03-01','acima',2,'2026-04-02'),
  ('2026-03-01','ate',3,'2026-03-27'),
  ('2026-03-01','acima',3,'2026-04-06'),
  ('2026-03-01','ate',4,'2026-03-30'),
  ('2026-03-01','acima',4,'2026-04-07'),
  ('2026-03-01','ate',5,'2026-03-31'),
  ('2026-03-01','acima',5,'2026-04-08'),
  ('2026-03-01','ate',6,'2026-04-01'),
  ('2026-03-01','acima',6,'2026-04-01'),
  ('2026-03-01','ate',7,'2026-04-02'),
  ('2026-03-01','acima',7,'2026-04-02'),
  ('2026-03-01','ate',8,'2026-04-06'),
  ('2026-03-01','acima',8,'2026-04-06'),
  ('2026-03-01','ate',9,'2026-04-07'),
  ('2026-03-01','acima',9,'2026-04-07'),
  ('2026-03-01','ate',0,'2026-04-08'),
  ('2026-03-01','acima',0,'2026-04-08'),
  ('2026-04-01','ate',1,'2026-04-24'),
  ('2026-04-01','acima',1,'2026-05-04'),
  ('2026-04-01','ate',2,'2026-04-27'),
  ('2026-04-01','acima',2,'2026-05-05'),
  ('2026-04-01','ate',3,'2026-04-28'),
  ('2026-04-01','acima',3,'2026-05-06'),
  ('2026-04-01','ate',4,'2026-04-29'),
  ('2026-04-01','acima',4,'2026-05-07'),
  ('2026-04-01','ate',5,'2026-04-30'),
  ('2026-04-01','acima',5,'2026-05-08'),
  ('2026-04-01','ate',6,'2026-05-04'),
  ('2026-04-01','acima',6,'2026-05-04'),
  ('2026-04-01','ate',7,'2026-05-05'),
  ('2026-04-01','acima',7,'2026-05-05'),
  ('2026-04-01','ate',8,'2026-05-06'),
  ('2026-04-01','acima',8,'2026-05-06'),
  ('2026-04-01','ate',9,'2026-05-07'),
  ('2026-04-01','acima',9,'2026-05-07'),
  ('2026-04-01','ate',0,'2026-05-08'),
  ('2026-04-01','acima',0,'2026-05-08'),
  ('2026-05-01','ate',1,'2026-05-25'),
  ('2026-05-01','acima',1,'2026-06-01'),
  ('2026-05-01','ate',2,'2026-05-26'),
  ('2026-05-01','acima',2,'2026-06-02'),
  ('2026-05-01','ate',3,'2026-05-27'),
  ('2026-05-01','acima',3,'2026-06-03'),
  ('2026-05-01','ate',4,'2026-05-28'),
  ('2026-05-01','acima',4,'2026-06-05'),
  ('2026-05-01','ate',5,'2026-05-29'),
  ('2026-05-01','acima',5,'2026-06-08'),
  ('2026-05-01','ate',6,'2026-06-01'),
  ('2026-05-01','acima',6,'2026-06-01'),
  ('2026-05-01','ate',7,'2026-06-02'),
  ('2026-05-01','acima',7,'2026-06-02'),
  ('2026-05-01','ate',8,'2026-06-03'),
  ('2026-05-01','acima',8,'2026-06-03'),
  ('2026-05-01','ate',9,'2026-06-05'),
  ('2026-05-01','acima',9,'2026-06-05'),
  ('2026-05-01','ate',0,'2026-06-08'),
  ('2026-05-01','acima',0,'2026-06-08'),
  ('2026-06-01','ate',1,'2026-06-24'),
  ('2026-06-01','acima',1,'2026-07-01'),
  ('2026-06-01','ate',2,'2026-06-25'),
  ('2026-06-01','acima',2,'2026-07-02'),
  ('2026-06-01','ate',3,'2026-06-26'),
  ('2026-06-01','acima',3,'2026-07-03'),
  ('2026-06-01','ate',4,'2026-06-29'),
  ('2026-06-01','acima',4,'2026-07-06'),
  ('2026-06-01','ate',5,'2026-06-30'),
  ('2026-06-01','acima',5,'2026-07-07'),
  ('2026-06-01','ate',6,'2026-07-01'),
  ('2026-06-01','acima',6,'2026-07-01'),
  ('2026-06-01','ate',7,'2026-07-02'),
  ('2026-06-01','acima',7,'2026-07-02'),
  ('2026-06-01','ate',8,'2026-07-03'),
  ('2026-06-01','acima',8,'2026-07-03'),
  ('2026-06-01','ate',9,'2026-07-06'),
  ('2026-06-01','acima',9,'2026-07-06'),
  ('2026-06-01','ate',0,'2026-07-07'),
  ('2026-06-01','acima',0,'2026-07-07'),
  ('2026-07-01','ate',1,'2026-07-27'),
  ('2026-07-01','acima',1,'2026-08-03'),
  ('2026-07-01','ate',2,'2026-07-28'),
  ('2026-07-01','acima',2,'2026-08-04'),
  ('2026-07-01','ate',3,'2026-07-29'),
  ('2026-07-01','acima',3,'2026-08-05'),
  ('2026-07-01','ate',4,'2026-07-30'),
  ('2026-07-01','acima',4,'2026-08-06'),
  ('2026-07-01','ate',5,'2026-07-31'),
  ('2026-07-01','acima',5,'2026-08-07'),
  ('2026-07-01','ate',6,'2026-08-03'),
  ('2026-07-01','acima',6,'2026-08-03'),
  ('2026-07-01','ate',7,'2026-08-04'),
  ('2026-07-01','acima',7,'2026-08-04'),
  ('2026-07-01','ate',8,'2026-08-05'),
  ('2026-07-01','acima',8,'2026-08-05'),
  ('2026-07-01','ate',9,'2026-08-06'),
  ('2026-07-01','acima',9,'2026-08-06'),
  ('2026-07-01','ate',0,'2026-08-07'),
  ('2026-07-01','acima',0,'2026-08-07'),
  ('2026-08-01','ate',1,'2026-08-25'),
  ('2026-08-01','acima',1,'2026-09-01'),
  ('2026-08-01','ate',2,'2026-08-26'),
  ('2026-08-01','acima',2,'2026-09-02'),
  ('2026-08-01','ate',3,'2026-08-27'),
  ('2026-08-01','acima',3,'2026-09-03'),
  ('2026-08-01','ate',4,'2026-08-28'),
  ('2026-08-01','acima',4,'2026-09-04'),
  ('2026-08-01','ate',5,'2026-08-31'),
  ('2026-08-01','acima',5,'2026-09-08'),
  ('2026-08-01','ate',6,'2026-09-01'),
  ('2026-08-01','acima',6,'2026-09-01'),
  ('2026-08-01','ate',7,'2026-09-02'),
  ('2026-08-01','acima',7,'2026-09-02'),
  ('2026-08-01','ate',8,'2026-09-03'),
  ('2026-08-01','acima',8,'2026-09-03'),
  ('2026-08-01','ate',9,'2026-09-04'),
  ('2026-08-01','acima',9,'2026-09-04'),
  ('2026-08-01','ate',0,'2026-09-08'),
  ('2026-08-01','acima',0,'2026-09-08'),
  ('2026-09-01','ate',1,'2026-09-24'),
  ('2026-09-01','acima',1,'2026-10-01'),
  ('2026-09-01','ate',2,'2026-09-25'),
  ('2026-09-01','acima',2,'2026-10-02'),
  ('2026-09-01','ate',3,'2026-09-28'),
  ('2026-09-01','acima',3,'2026-10-05'),
  ('2026-09-01','ate',4,'2026-09-29'),
  ('2026-09-01','acima',4,'2026-10-06'),
  ('2026-09-01','ate',5,'2026-09-30'),
  ('2026-09-01','acima',5,'2026-10-07'),
  ('2026-09-01','ate',6,'2026-10-01'),
  ('2026-09-01','acima',6,'2026-10-01'),
  ('2026-09-01','ate',7,'2026-10-02'),
  ('2026-09-01','acima',7,'2026-10-02'),
  ('2026-09-01','ate',8,'2026-10-05'),
  ('2026-09-01','acima',8,'2026-10-05'),
  ('2026-09-01','ate',9,'2026-10-06'),
  ('2026-09-01','acima',9,'2026-10-06'),
  ('2026-09-01','ate',0,'2026-10-07'),
  ('2026-09-01','acima',0,'2026-10-07'),
  ('2026-10-01','ate',1,'2026-10-26'),
  ('2026-10-01','acima',1,'2026-11-03'),
  ('2026-10-01','ate',2,'2026-10-27'),
  ('2026-10-01','acima',2,'2026-11-04'),
  ('2026-10-01','ate',3,'2026-10-28'),
  ('2026-10-01','acima',3,'2026-11-05'),
  ('2026-10-01','ate',4,'2026-10-29'),
  ('2026-10-01','acima',4,'2026-11-06'),
  ('2026-10-01','ate',5,'2026-10-30'),
  ('2026-10-01','acima',5,'2026-11-09'),
  ('2026-10-01','ate',6,'2026-11-03'),
  ('2026-10-01','acima',6,'2026-11-03'),
  ('2026-10-01','ate',7,'2026-11-04'),
  ('2026-10-01','acima',7,'2026-11-04'),
  ('2026-10-01','ate',8,'2026-11-05'),
  ('2026-10-01','acima',8,'2026-11-05'),
  ('2026-10-01','ate',9,'2026-11-06'),
  ('2026-10-01','acima',9,'2026-11-06'),
  ('2026-10-01','ate',0,'2026-11-09'),
  ('2026-10-01','acima',0,'2026-11-09'),
  ('2026-11-01','ate',1,'2026-11-24'),
  ('2026-11-01','acima',1,'2026-12-01'),
  ('2026-11-01','ate',2,'2026-11-25'),
  ('2026-11-01','acima',2,'2026-12-02'),
  ('2026-11-01','ate',3,'2026-11-26'),
  ('2026-11-01','acima',3,'2026-12-03'),
  ('2026-11-01','ate',4,'2026-11-27'),
  ('2026-11-01','acima',4,'2026-12-04'),
  ('2026-11-01','ate',5,'2026-11-30'),
  ('2026-11-01','acima',5,'2026-12-07'),
  ('2026-11-01','ate',6,'2026-12-01'),
  ('2026-11-01','acima',6,'2026-12-01'),
  ('2026-11-01','ate',7,'2026-12-02'),
  ('2026-11-01','acima',7,'2026-12-02'),
  ('2026-11-01','ate',8,'2026-12-03'),
  ('2026-11-01','acima',8,'2026-12-03'),
  ('2026-11-01','ate',9,'2026-12-04'),
  ('2026-11-01','acima',9,'2026-12-04'),
  ('2026-11-01','ate',0,'2026-12-07'),
  ('2026-11-01','acima',0,'2026-12-07'),
  ('2026-12-01','ate',1,'2026-12-22'),
  ('2026-12-01','acima',1,'2027-01-04'),
  ('2026-12-01','ate',2,'2026-12-23'),
  ('2026-12-01','acima',2,'2027-01-05'),
  ('2026-12-01','ate',3,'2026-12-28'),
  ('2026-12-01','acima',3,'2027-01-06'),
  ('2026-12-01','ate',4,'2026-12-29'),
  ('2026-12-01','acima',4,'2027-01-07'),
  ('2026-12-01','ate',5,'2026-12-30'),
  ('2026-12-01','acima',5,'2027-01-08'),
  ('2026-12-01','ate',6,'2027-01-04'),
  ('2026-12-01','acima',6,'2027-01-04'),
  ('2026-12-01','ate',7,'2027-01-05'),
  ('2026-12-01','acima',7,'2027-01-05'),
  ('2026-12-01','ate',8,'2027-01-06'),
  ('2026-12-01','acima',8,'2027-01-06'),
  ('2026-12-01','ate',9,'2027-01-07'),
  ('2026-12-01','acima',9,'2027-01-07'),
  ('2026-12-01','ate',0,'2027-01-08'),
  ('2026-12-01','acima',0,'2027-01-08')
on conflict (competencia, faixa, final) do nothing;

-- a maioria dos clientes do escritório recebe um salário mínimo; quem recebe
-- mais é a exceção, e por isso é marcado à mão no processo
alter table casos add column if not exists renda_acima_minimo boolean not null default false;

-- ══ Tarefas por comentário ════════════════════════════════════════════════
-- A tarefa nasce no comentário, não no benefício: "Amanda, pedir CNIS até
-- sexta" sempre foi assim no To Do — isto dá estrutura ao hábito. Cada
-- comentário registrado escolhe, OBRIGATORIAMENTE, para quem é (uma ou mais
-- pessoas, ou ninguém) e quando lembrar. Escolheu gente, a data é exigida:
-- tarefa sem prazo é promessa sem cobrança. Escolheu data sem gente, o
-- atribuído é o próprio autor. Ninguém e sem data = registro puro.
--
-- Concluir é POR PESSOA: com dois atribuídos, cada um dá baixa na sua parte.
-- lembrar_em é NOT NULL de propósito — não existe tarefa sem data.
create table if not exists andamento_tarefas (
  id             uuid primary key default gen_random_uuid(),
  andamento_id   uuid not null references andamentos(id) on delete cascade,
  caso_id        uuid not null references casos(id) on delete cascade,
  colaborador_id uuid not null references colaboradores(id),
  atribuido_por  uuid references colaboradores(id),   -- "P → A" resolve o
                                                      -- "achei que você ia fazer"
  lembrar_em     date not null,
  concluida_em   timestamptz,
  criado_em      timestamptz not null default now(),
  unique (andamento_id, colaborador_id)
);
create index if not exists atarefas_minhas on andamento_tarefas (colaborador_id, lembrar_em)
  where concluida_em is null;
create index if not exists atarefas_caso on andamento_tarefas (caso_id, lembrar_em)
  where concluida_em is null;
-- hora opcional do aviso na data (schema_funcoes_todo.sql)
alter table andamento_tarefas add column if not exists lembrar_hora time;
-- etapas da tarefa (schema_funcoes_todo.sql)
alter table andamento_tarefas add column if not exists etapas jsonb not null default '[]'::jsonb;
-- tarefa em andamento (schema_funcoes_todo.sql)
alter table andamento_tarefas add column if not exists iniciada_em timestamptz;
-- data de início do prazo fatal (schema_funcoes_todo.sql)
alter table casos add column if not exists prazo_inicio date;

-- Tarefa para alguém cai na caixa de menções DELE — a caixa que já existe,
-- não uma segunda. Para si mesmo não avisa: ninguém precisa ser notificado
-- do que acabou de escrever.
create or replace function atarefa_avisar() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_txt text;
begin
  if new.atribuido_por is null or new.colaborador_id = new.atribuido_por then
    return new;
  end if;
  select left(texto, 140) into v_txt from andamentos where id = new.andamento_id;
  insert into mencoes (de_id, para_id, caso_id, andamento_id, texto)
  values (new.atribuido_por, new.colaborador_id, new.caso_id, new.andamento_id,
          '📌 Tarefa para ' || to_char(new.lembrar_em, 'DD/MM') || ': ' || coalesce(v_txt,''));
  return new;
end $$;
drop trigger if exists atarefa_avisar_ins on andamento_tarefas;
create trigger atarefa_avisar_ins after insert on andamento_tarefas
  for each row execute function atarefa_avisar();

-- ══ Esteira de revisão do acervo ══════════════════════════════════════════
-- A mineração das fichas mostrou a mediana de 114 dias sem registro novo, e
-- 82 processos passando de 6 meses. A regra: todo processo revisado a cada
-- N dias (config), servido em doses no Meu Dia, os mais antigos primeiro.
-- "Revisado" = qualquer comentário registrado — o gatilho abaixo carimba.
alter table casos add column if not exists revisado_em date;

create or replace function caso_tocado() returns trigger
language plpgsql as $$
begin
  update casos set revisado_em = greatest(coalesce(revisado_em, date '1900-01-01'),
                                          (new.criado_em at time zone 'America/Sao_Paulo')::date)
   where id = new.caso_id;
  return new;
end $$;
drop trigger if exists caso_tocado_ins on andamentos;
create trigger caso_tocado_ins after insert on andamentos
  for each row execute function caso_tocado();

-- ponto de partida: o último comentário que cada caso já tem
update casos k set revisado_em = s.d
  from (select caso_id, (max(criado_em) at time zone 'America/Sao_Paulo')::date as d
          from andamentos group by caso_id) s
 where s.caso_id = k.id and k.revisado_em is null;

insert into config_app (chave, valor) values
  ('revisao_dias','90'), ('revisao_dose','5')
on conflict (chave) do nothing;

-- ── Segurança (RLS) ───────────────────────────────────────────────────────
-- Regra geral: só usuário logado acessa; anônimo não vê NADA.
-- Tarefas particulares: só o dono. Credenciais: leitura logada + log no app.
do $$
declare t text;
begin
  foreach t in array array['colaboradores','clientes','credenciais','credencial_vis',
                           'casos','andamentos','eventos','pagamentos','tarefas',
                           'atribuicoes','meu_dia','modelos_mensagem','sugestoes',
                           'mencoes','leads','documentos_beneficio','conversas',
                           'checklist_modelo','modelos_documento',
                           'vinculos','frases_prontas','lembrar_motivos',
                           'inss_fila','orgao_producao',
                           'rotinas','rotinas_feitas','andamentos_lidos','anexos',
                           'aposentadorias','lista_pref','config_app',
                           'zap_conversas','zap_mensagens','zap_transferencias',
                           'zap_bot_passos','zap_avisos','inss_calendario',
                           'andamento_tarefas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists autenticados on %I', t);
    if t <> 'tarefas' then
      execute format(
        'create policy autenticados on %I for all to authenticated using (true) with check (true)', t);
    end if;
  end loop;
end $$;

drop policy if exists tarefas_visiveis on tarefas;
create policy tarefas_visiveis on tarefas for select to authenticated
  using (particular_de is null
         or particular_de = (select id from colaboradores where auth_id = auth.uid()));
drop policy if exists tarefas_escrita on tarefas;
create policy tarefas_escrita on tarefas for insert to authenticated with check (true);
drop policy if exists tarefas_update on tarefas;
create policy tarefas_update on tarefas for update to authenticated
  using (particular_de is null
         or particular_de = (select id from colaboradores where auth_id = auth.uid()));
drop policy if exists tarefas_delete on tarefas;
create policy tarefas_delete on tarefas for delete to authenticated
  using (particular_de is null
         or particular_de = (select id from colaboradores where auth_id = auth.uid()));

-- ── Colaboradores do escritório ───────────────────────────────────────────
insert into colaboradores (inicial, nome, cor) values
  ('P', 'Paulo',  '#2564cf'),
  ('A', 'Amanda', '#e6a700'),
  ('M', 'Marcos', '#0b8043'),
  ('D', 'André',  '#00838f'),
  ('I', 'Ingrid', '#c2185b'),
  ('C', 'Claude', '#d97757')
on conflict (inicial) do nothing;

-- Paleta oficial (a mesma lógica do Google Agenda do escritório):
-- Paulo azul, Amanda amarelo, Marcos verde, André azul-petróleo,
-- Ingrid rosa, Claude laranja (cor padrão do Claude).
-- Os updates garantem que re-rodar o schema aplica a paleta em bancos já criados.
update colaboradores set cor='#2564cf' where inicial='P';
update colaboradores set cor='#e6a700' where inicial='A';
update colaboradores set cor='#0b8043' where inicial='M';
update colaboradores set cor='#00838f' where inicial='D';
update colaboradores set cor='#c2185b' where inicial='I';
update colaboradores set cor='#d97757' where inicial='C';

-- ══════════════════════════════════════════════════════════════════════════
-- Recurso administrativo (CRPS / e-Recursos)
--
-- O robô (crm/fase2/robo-crps) consulta o e-Recursos do INSS pelo número do
-- processo e grava aqui o histórico traduzido, igual ao que o DataJud faz com
-- o CNJ. O login do gov.br NÃO pode ser automatizado (captcha), então o robô
-- roda com um "crachá" (token) que o Paulo cola no CRM quando a sessão cai.
-- ══════════════════════════════════════════════════════════════════════════

-- número do processo de recurso a consultar (o NUP da URL do e-Recursos);
-- entra pela importação dos favoritos ou digitado na ficha
alter table casos add column if not exists crps_nup text;
-- resultado da última consulta: {nup, num_proc, orgao_atual, status, recorrentes,
--   consultado_em, eventos:[{data, tipo, icone, resumo, bruto, docs}]}
alter table casos add column if not exists crps jsonb;

-- O crachá do gov.br é sensível: dá acesso a tudo do procurador. Fica numa
-- tabela que a API NÃO devolve (RLS sem policy de select) — só o robô, com a
-- service_role, lê. Assim o token de um não vaza para a tela de outro.
create table if not exists crps_segredo (
  id           int primary key default 1,
  cracha       text not null,
  atualizado_em timestamptz not null default now(),
  constraint crps_segredo_unico check (id = 1)
);
alter table crps_segredo enable row level security;   -- ninguém lê pela API

-- o app cola o crachá por aqui, sem nunca poder LER de volta
create or replace function crps_guardar_cracha(p_cracha text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(btrim(p_cracha),'') = '' then
    raise exception 'crachá vazio';
  end if;
  insert into crps_segredo (id, cracha, atualizado_em)
    values (1, p_cracha, now())
    on conflict (id) do update set cracha = excluded.cracha, atualizado_em = now();
  insert into config_app (chave, valor) values ('crps_estado','ok')
    on conflict (chave) do update set valor = 'ok';
  insert into config_app (chave, valor) values ('crps_cracha_em', now()::text)
    on conflict (chave) do update set valor = now()::text;
end $$;
grant execute on function crps_guardar_cracha(text) to authenticated;

-- estado que o app LÊ (nunca o token): sem_cracha | ok | vencido
insert into config_app (chave, valor) values
  ('crps_estado','sem_cracha'),
  ('crps_cracha_em',''),
  ('crps_visto_em',''),          -- último "sinal de vida" do robô
  ('crps_sync_em','')            -- última varredura completa
on conflict (chave) do nothing;

-- Um caso pode ter MAIS DE UM recurso (embargos, recurso especial geram novos
-- números). Guardamos a lista de números a consultar e a lista de resultados.
alter table casos add column if not exists crps_nups jsonb not null default '[]';
-- migra o número único antigo (crps_nup) para dentro da lista
update casos set crps_nups = jsonb_build_array(crps_nup)
  where crps_nup is not null and btrim(crps_nup) <> '' and crps_nups = '[]'::jsonb;
-- migra o resultado único (objeto) para uma lista de resultados
update casos set crps = jsonb_build_array(crps)
  where crps is not null and jsonb_typeof(crps) = 'object';

-- ══════════════════════════════════════════════════════════════════════════
-- Fatos do benefício: as siglas que a equipe realmente usa.
--
-- A escolha veio de contar o que o escritório escreve (8.228 blocos do To Do):
-- DER 418, RMI 96, DIB 66, DCB 49, DII 44. Ficaram de FORA de propósito:
-- PPP/CTPS/CNIS/LTCAT/CAT (são documentos → checklist), JR/CRPS/JEF/TRF/PA
-- (são onde o processo está → fase), NIT (é do cliente → cadastro) e
-- RMI/DIP/RMA (interessam ao honorário → aba Pagamentos).
-- ══════════════════════════════════════════════════════════════════════════
alter table casos add column if not exists especie text;      -- B31, B41, B87…
alter table casos add column if not exists der date;          -- entrada do requerimento
alter table casos add column if not exists dib date;          -- início do benefício
alter table casos add column if not exists dii date;          -- início da incapacidade
alter table casos add column if not exists dat date;          -- acidente de trabalho
-- data em que a decisão foi proferida. O escritório adota SEMPRE essa data
-- como a da ciência, então o prazo de recurso (30 dias) conta a partir dela.
alter table casos add column if not exists decisao_em date;
-- a partir de quando pedir a prorrogação (padrão: 15 dias antes da DCB)
alter table casos add column if not exists dcb_prorrogar_em date;
-- quem já tem DCB e não tem a data de prorrogação ganha o padrão de 15 dias
update casos set dcb_prorrogar_em = dcb - 15
 where dcb is not null and dcb_prorrogar_em is null;

-- ══════════════════════════════════════════════════════════════════════════
-- A conclusão da tarefa vira RESPOSTA do comentário que a pediu.
--
-- Antes, "✔ Cumpri a exigência" nascia como comentário solto no topo da
-- ficha. Num processo com três tarefas abertas, ninguém sabia de qual delas
-- era aquele "feito" — a conclusão perdia o assunto pelo caminho. Com
-- responde_a, ela fica pendurada embaixo do comentário original, e a linha
-- do tempo mostra "o que foi pedido → o que foi feito" no mesmo lugar.
-- ══════════════════════════════════════════════════════════════════════════
-- set null, não cascade: apagar o comentário que PEDIU não pode apagar o
-- "feito" de quem cumpriu. Sem o pai, a resposta volta a ser comentário de
-- primeiro nível — a tela já sabe mostrar assim.
alter table andamentos add column if not exists responde_a uuid
  references andamentos(id) on delete set null;
create index if not exists andamentos_resposta on andamentos (responde_a)
  where responde_a is not null;

-- ══════════════════════════════════════════════════════════════════════════
-- Ronda dos processos judiciais.
--
-- No PJe e no e-SAJ o painel lista as movimentações em ordem de data. Quem
-- leu às 9h, ao voltar às 13h vê só o intervalo — e os processos que não se
-- mexeram ninguém abre. É por isso que o método é rápido e ganha da
-- publicação, que chega dias ou meses depois.
--
-- Então a unidade registrada NÃO é o processo: é a LEITURA. Um carimbo por
-- painel (config_app.ronda_leituras) vale para o acervo inteiro, e o que
-- aconteceu entra por uma colagem só, virando comentário nas fichas certas.
-- Pedir um clique por processo seria cobrar trabalho onde não há trabalho.
--
-- processo_link guarda o endereço direto do processo no sistema do tribunal,
-- para quem quiser abrir um caso específico sem procurar pelo número.
-- casos.ronda fica reservado para marcação por processo, que hoje a tela não
-- usa — a leitura por painel resolve sem ela.
-- ══════════════════════════════════════════════════════════════════════════
alter table casos add column if not exists ronda jsonb not null default '{}'::jsonb;
alter table casos add column if not exists processo_link text;

-- ══════════════════════════════════════════════════════════════════════════
-- O que estamos pedindo, de fato.
--
-- "B42 — aposentadoria por tempo de contribuição" é o que o INSS registra, e
-- não diz nada para quem trabalha com isso o dia inteiro. Debaixo do mesmo
-- B42 o escritório pede reconhecimento de tempo rural, de tempo especial, de
-- magistério, redução por deficiência — e com frequência mais de um ao mesmo
-- tempo.
--
-- Por que uma LISTA de marcadores e não uma sub-espécie: porque eles se
-- somam. Rural + especial existe; rural + especial + deficiência existe. Uma
-- lista fechada precisaria de um item para cada combinação (quinze só com
-- quatro marcadores) e ainda erraria na décima sexta.
--
-- Não substitui a espécie: o B42 continua B42. Muda o que a ficha diz de
-- relance, e o que o checklist pede de documento.
-- ══════════════════════════════════════════════════════════════════════════
alter table casos add column if not exists marcadores jsonb not null default '[]'::jsonb;
create index if not exists casos_marcadores on casos using gin (marcadores);

-- ══════════════════════════════════════════════════════════════════════════
-- A situação do requerimento no INSS, como o PAT/GERID a devolve.
--
-- É a MEMÓRIA da última importação, e existe por um motivo só: saber o que
-- MUDOU. Sem ela, a importação diária ou não escreve nada (e o escritório
-- não fica sabendo), ou escreve "Em análise" todo dia na ficha de cem
-- clientes — que é exatamente o ruído que o André produzia à mão e que este
-- sistema nasceu para acabar.
--
-- Guarda o rótulo já traduzido ("Em análise", "Em exigência", "Concluído"),
-- não o código cru: o PAT devolve o mesmo estado em duas caixas diferentes,
-- e normalizar na entrada evita duas verdades para a mesma coisa.
-- ══════════════════════════════════════════════════════════════════════════
alter table casos add column if not exists situacao_inss text;

-- ══════════════════════════════════════════════════════════════════════════
-- A FILA DAS COLETAS.
--
-- A extensão do navegador coleta e ENTREGA. Ela não decide nada: o que vira
-- caso, o que atualiza e o que é possível duplicado continua sendo decidido
-- na tela do CRM, onde está testado. Cada rodada da extensão vira uma linha
-- aqui; a tela 📥 Importar lê a fila, monta o plano e só grava com o seu
-- aval — o mesmo caminho do arquivo solto, sem o arquivo.
--
-- `aplicada_em` marca a que já foi usada, para a mesma coleta não aparecer
-- duas vezes. As antigas ficam: são o histórico do que cada portal devolveu
-- no dia, e ocupam pouco.
-- ══════════════════════════════════════════════════════════════════════════
create table if not exists coletas (
  id          uuid primary key default gen_random_uuid(),
  fonte       text not null,                  -- 'pat' | 'crps'
  dados       jsonb not null,
  criado_em   timestamptz not null default now(),
  aplicada_em timestamptz
);
create index if not exists coletas_pendentes on coletas (fonte, criado_em desc)
  where aplicada_em is null;
alter table coletas enable row level security;
-- só para quem entrou: uma coleta do PAT carrega nome, protocolo e comentário
-- de dezenas de clientes, e a política sem papel valia também para a chave
-- anônima — a que fica visível no app.html
drop policy if exists coletas_tudo on coletas;
drop policy if exists coletas_autenticados on coletas;
create policy coletas_autenticados on coletas for all to authenticated
  using (true) with check (true);

-- ══════════════════════════════════════════════════════════════════════════
-- De onde veio o andamento, e qual é ele lá na origem.
--
-- `origem` já existia com quatro valores. Entram 'pat' (INSS) e 'crps'
-- (recursos), que é o que os robôs escrevem — e é por esse campo que a lista
-- 📣 Novidades separa "o que os portais trouxeram" do que a equipe digitou.
--
-- `origem_id` é a chave do item no sistema de origem: o id do comentário no
-- PAT, o do movimento no e-Recursos. A importação roda TODO DIA e o portal
-- devolve sempre a lista inteira — sem esta coluna, os mesmos comentários
-- virariam andamento novo a cada manhã, e em uma semana a ficha teria sete
-- cópias de cada um.
-- ══════════════════════════════════════════════════════════════════════════
alter table andamentos drop constraint if exists andamentos_origem_check;
alter table andamentos add constraint andamentos_origem_check
  check (origem in ('app','todo','dou','whatsapp','pat','crps'));
alter table andamentos add column if not exists origem_id text;
create unique index if not exists andamentos_origem_unica
  on andamentos (caso_id, origem, origem_id) where origem_id is not null;

-- ══ WhatsApp: número da lista da ficha também acha o cliente ══════════════
-- O cliente que escreve de um número da lista da ficha (o da filha, o segundo
-- WhatsApp) também cai na ficha certa. O telefone principal tem preferência.
-- (substitui o zap_abrir acima; a lista veio do checklist do To Do,
-- crm/fase2/telefones_todo.py)
create or replace function cliente_do_fone(p_chave text) returns uuid
language sql stable set search_path = public as $$
  select coalesce(
    (select id from clientes where fone_chave(telefone) = p_chave limit 1),
    (select c.id from clientes c
      where jsonb_typeof(c.telefones) = 'array'
        and exists (select 1 from jsonb_array_elements(c.telefones) t
                     where fone_chave(t->>'numero') = p_chave)
      limit 1))
$$;

create or replace function zap_abrir(p_telefone text, p_nome text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_chave text; v_id uuid; v_cli uuid; v_lead uuid;
begin
  v_chave := fone_chave(p_telefone);
  if v_chave is null or length(v_chave) < 8 then
    raise exception 'telefone inválido: %', p_telefone;
  end if;
  select id into v_id from zap_conversas where chave = v_chave;
  if v_id is not null then
    update zap_conversas set
      nome_perfil = coalesce(nullif(trim(p_nome),''), nome_perfil),
      cliente_id  = coalesce(cliente_id, cliente_do_fone(v_chave))
     where id = v_id;
    return v_id;
  end if;
  v_cli := cliente_do_fone(v_chave);
  if v_cli is null then
    select id into v_lead from leads
     where fone_chave(telefone) = v_chave and etapa not in ('fechado','perdido')
     order by criado_em desc limit 1;
  end if;
  insert into zap_conversas (telefone, nome_perfil, cliente_id, lead_id)
  values (p_telefone, nullif(trim(p_nome),''), v_cli, v_lead)
  returning id into v_id;
  return v_id;
end $$;

-- ══ Atendimento pelo CRM (o que o escritório usava no SMBot) ══════════════
-- Setores com vários atendentes, etiquetas, retornos ("responder depois"),
-- mensagem agendada, citação, reação, encaminhamento, protocolo por
-- atendimento e encerramento com observação. Tudo idempotente.

-- setores (departamentos do SMBot): uma pessoa pode estar em vários
create table if not exists zap_setores (
  id     uuid primary key default gen_random_uuid(),
  nome   text not null unique,
  cor    text not null default '#5b7fd6',
  ordem  integer not null default 0,
  ativo  boolean not null default true
);
create table if not exists colaborador_setores (
  colaborador_id uuid not null references colaboradores(id) on delete cascade,
  setor_id       uuid not null references zap_setores(id) on delete cascade,
  primary key (colaborador_id, setor_id)
);
alter table zap_conversas add column if not exists setor_id uuid references zap_setores(id) on delete set null;

-- etiquetas da conversa (várias por conversa, coloridas)
create table if not exists zap_etiquetas (
  id     uuid primary key default gen_random_uuid(),
  texto  text not null unique,
  cor    text not null default '#64748b',
  ordem  integer not null default 0
);
create table if not exists zap_conversa_etiquetas (
  conversa_id uuid not null references zap_conversas(id) on delete cascade,
  etiqueta_id uuid not null references zap_etiquetas(id) on delete cascade,
  criado_em   timestamptz not null default now(),
  primary key (conversa_id, etiqueta_id)
);

-- retorno: "responder depois", com data, hora e quem
create table if not exists zap_retornos (
  id             uuid primary key default gen_random_uuid(),
  conversa_id    uuid not null references zap_conversas(id) on delete cascade,
  quando         timestamptz not null,
  colaborador_id uuid references colaboradores(id) on delete set null,
  nota           text,
  criado_por     uuid references colaboradores(id) on delete set null,
  criado_em      timestamptz not null default now(),
  avisado_em     timestamptz,                -- a menção "chegou a hora" já saiu
  feito_em       timestamptz
);
create index if not exists zap_retornos_abertos on zap_retornos (quando) where feito_em is null;

-- reação (do cliente, que antes era descartada, e da equipe, que a ponte envia)
create table if not exists zap_reacoes (
  id          uuid primary key default gen_random_uuid(),
  mensagem_id uuid not null references zap_mensagens(id) on delete cascade,
  de          text not null check (de in ('cliente','escritorio')),
  autor_id    uuid references colaboradores(id) on delete set null,
  emoji       text not null,                 -- vazio = reação retirada
  status      text not null default 'enviada' check (status in ('fila','enviada','erro')),
  criado_em   timestamptz not null default now()
);
create unique index if not exists zap_reacoes_uma on zap_reacoes (mensagem_id, de);

-- atendimento: cada abertura até o encerramento, com número de protocolo
create table if not exists zap_atendimentos (
  id             uuid primary key default gen_random_uuid(),
  numero         bigint generated always as identity unique,
  conversa_id    uuid not null references zap_conversas(id) on delete cascade,
  aberto_em      timestamptz not null default now(),
  encerrado_em   timestamptz,
  encerrado_por  uuid references colaboradores(id) on delete set null,
  observacao     text,
  avaliacao      integer check (avaliacao between 1 and 5)
);
create index if not exists zap_atend_conversa on zap_atendimentos (conversa_id, aberto_em desc);
alter table zap_conversas add column if not exists atendimento_id uuid references zap_atendimentos(id) on delete set null;

-- mensagem: citação, agendamento e encaminhamento
alter table zap_mensagens add column if not exists responde_a uuid references zap_mensagens(id) on delete set null;
alter table zap_mensagens add column if not exists responde_externo text;   -- citação de mensagem que não está no CRM
alter table zap_mensagens add column if not exists enviar_em timestamptz;
alter table zap_mensagens add column if not exists encaminhada_de uuid references zap_mensagens(id) on delete set null;
alter table zap_mensagens drop constraint if exists zap_mensagens_status_check;
alter table zap_mensagens add constraint zap_mensagens_status_check
  check (status in ('rascunho','agendada','fila','enviando','enviada','entregue','lida','erro','interna'));

-- mensagem pronta com atalho ("/pericia") e setor, como no SMBot
alter table modelos_mensagem add column if not exists atalho text;
alter table modelos_mensagem add column if not exists setor_id uuid references zap_setores(id) on delete set null;

-- o atendimento abre com a conversa e reabre quando a resolvida volta
create or replace function zap_atendimento_ciclo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if tg_op = 'INSERT' or (old.status = 'resolvida' and new.status <> 'resolvida') then
    insert into zap_atendimentos (conversa_id) values (new.id) returning id into v;
    update zap_conversas set atendimento_id = v where id = new.id;
  elsif new.status = 'resolvida' and old.status <> 'resolvida' then
    update zap_atendimentos set encerrado_em = coalesce(encerrado_em, now())
     where id = new.atendimento_id;
  end if;
  return null;
end $$;
drop trigger if exists zap_atendimento_ins on zap_conversas;
create trigger zap_atendimento_ins after insert on zap_conversas
  for each row execute function zap_atendimento_ciclo();
drop trigger if exists zap_atendimento_upd on zap_conversas;
create trigger zap_atendimento_upd after update of status on zap_conversas
  for each row when (old.status is distinct from new.status) execute function zap_atendimento_ciclo();

-- conversas que já existiam ganham o atendimento corrente
with novos as (
  insert into zap_atendimentos (conversa_id, aberto_em, encerrado_em)
  select c.id, c.criado_em, case when c.status = 'resolvida' then coalesce(c.ultima_em, now()) end
    from zap_conversas c where c.atendimento_id is null
  returning id, conversa_id)
update zap_conversas c set atendimento_id = n.id from novos n where n.conversa_id = c.id;

-- encerrar com observação (o botão do CRM)
create or replace function zap_encerrar(p_conversa uuid, p_obs text default null, p_autor uuid default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_at uuid; v_num bigint;
begin
  select atendimento_id into v_at from zap_conversas where id = p_conversa;
  update zap_atendimentos set observacao = nullif(trim(p_obs), ''), encerrado_por = p_autor,
         encerrado_em = coalesce(encerrado_em, now())
   where id = v_at returning numero into v_num;
  update zap_conversas set status = 'resolvida', nao_lidas = 0 where id = p_conversa;
  update zap_retornos set feito_em = now() where conversa_id = p_conversa and feito_em is null;
  return v_num;
end $$;

-- a ponte chama a cada volta: agendadas que venceram vão para a fila e
-- retornos que chegaram viram menção para quem vai responder
create or replace function zap_relogio() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer := 0; r record;
begin
  update zap_mensagens set status = 'fila'
   where status = 'agendada' and enviar_em <= now();
  get diagnostics n = row_count;
  for r in select z.id, z.conversa_id, coalesce(z.colaborador_id, c.atendente_id) quem, z.nota,
                  coalesce(nullif(trim(c.nome_perfil), ''), c.telefone) nome
             from zap_retornos z join zap_conversas c on c.id = z.conversa_id
            where z.feito_em is null and z.avisado_em is null and z.quando <= now() loop
    if r.quem is not null then
      insert into mencoes (para_id, conversa_id, texto)
      values (r.quem, r.conversa_id, '⏰ Retorno: responder ' || coalesce(r.nome, 'o contato')
              || coalesce(' — ' || nullif(trim(r.nota), ''), ''));
    end if;
    update zap_retornos set avisado_em = now() where id = r.id;
  end loop;
  perform zap_bot_esperas();
  perform zap_triagem_vencidas();
  return n;
end $$;

-- o atendente do setor: quem é membro do setor (vários), depois o setor antigo
create or replace function zap_escolher_atendente(p_conversa uuid, p_setor text default null)
returns uuid
language plpgsql stable security definer set search_path = public as $$
declare v_cli uuid; v_id uuid;
begin
  select cliente_id into v_cli from zap_conversas where id = p_conversa;
  if v_cli is not null then
    select co.id into v_id from colaboradores co
     where co.ativo and co.atende_zap
       and (exists (select 1 from atribuicoes a join casos k on k.id = a.caso_id
                     where a.colaborador_id = co.id and k.cliente_id = v_cli and k.fase <> 'encerrado')
            or exists (select 1 from andamento_tarefas t join casos k2 on k2.id = t.caso_id
                        where t.colaborador_id = co.id and k2.cliente_id = v_cli
                          and t.concluida_em is null and k2.fase <> 'encerrado'))
     order by (select count(*) from zap_conversas z where z.atendente_id = co.id and z.status <> 'resolvida'), co.nome
     limit 1;
    if v_id is not null then return v_id; end if;
  end if;
  if p_setor is not null then
    select co.id into v_id from colaboradores co
     where co.ativo and co.atende_zap
       and (co.setor = p_setor
            or exists (select 1 from colaborador_setores cs join zap_setores s on s.id = cs.setor_id
                        where cs.colaborador_id = co.id and (s.nome = p_setor or s.id::text = p_setor)))
     order by (select count(*) from zap_conversas z where z.atendente_id = co.id and z.status <> 'resolvida'), co.nome
     limit 1;
    if v_id is not null then return v_id; end if;
  end if;
  select co.id into v_id from colaboradores co
   where co.ativo and co.atende_zap
   order by (select count(*) from zap_conversas z where z.atendente_id = co.id and z.status <> 'resolvida'), co.nome
   limit 1;
  return v_id;
end $$;

grant execute on function zap_encerrar(uuid, text, uuid) to authenticated;
grant execute on function zap_relogio() to authenticated;

do $$ declare t text;
begin
  foreach t in array array['zap_setores','colaborador_setores','zap_etiquetas','zap_conversa_etiquetas',
                           'zap_retornos','zap_reacoes','zap_atendimentos'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists autenticados on %I', t);
    execute format('create policy autenticados on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ══ F187 · Gestor e equipe no WhatsApp (como o SMBot) ═════════════════════
-- Gestor (papel 'admin') vê e mexe em tudo; atendente responde só o que é seu
-- ou o que ainda não tem dono. A LEITURA continua aberta (a ficha do cliente
-- mostra o histórico a toda a equipe); quem muda é a ESCRITA, conferida aqui.
-- Sem usuário logado (ponte, conector do Claude, chave de serviço) não há
-- conferência: eles agem em nome do escritório.
create or replace function eu_colab() returns uuid
language sql stable security definer set search_path = public as $$
  select id from colaboradores where auth_id = auth.uid() limit 1;
$$;
-- autor e data da atribuição (schema_funcoes_todo.sql)
alter table atribuicoes add column if not exists atribuido_por uuid
  references colaboradores(id) on delete set null default eu_colab();
alter table atribuicoes add column if not exists atribuido_em timestamptz default now();

-- gestor do WhatsApp: o admin e o assistente (o conector do Claude age em
-- nome do escritório, como o gestor)
create or replace function zap_gestor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from colaboradores where auth_id = auth.uid() and papel in ('admin','assistente_ia'));
$$;

alter table zap_transferencias add column if not exists tipo text not null default 'pessoa';
alter table zap_transferencias add column if not exists setor_id uuid references zap_setores(id) on delete set null;
alter table zap_transferencias add column if not exists por uuid references colaboradores(id) on delete set null;
alter table colaboradores add column if not exists online_em timestamptz;

-- dono da conversa: troca de atendente só pelas funções (ou pelo gestor, ou
-- quem pega a pendente para si); setor muda quem é dono, gestor ou pendente
create or replace function zap_guarda_conversa() returns trigger
language plpgsql as $$
declare v_eu uuid := eu_colab();
begin
  if v_eu is null or zap_gestor() or current_setting('zap.via_funcao', true) = '1' then return new; end if;
  if new.atendente_id is distinct from old.atendente_id
     and not (old.atendente_id is null and new.atendente_id = v_eu) then
    raise exception 'Só o gestor muda o atendente de uma conversa que já tem dono. Use Transferir.';
  end if;
  if new.setor_id is distinct from old.setor_id
     and not (old.atendente_id is null or old.atendente_id = v_eu) then
    raise exception 'Só quem atende a conversa (ou o gestor) muda o setor dela.';
  end if;
  return new;
end $$;
drop trigger if exists zap_guarda_conv on zap_conversas;
create trigger zap_guarda_conv before update on zap_conversas
  for each row execute function zap_guarda_conversa();

-- ATENDIMENTO COMPARTILHADO NO WHATSAPP (decisão do Paulo, 24.10.2026): quem não é o atendente também
-- responde ao cliente; a conversa continua com o atendente, que recebe uma menção dizendo quem respondeu.
-- O cliente vê quem escreveu pela assinatura (F188). Substitui a trava de "só o dono ou o gestor responde".
create or replace function zap_guarda_mensagem() returns trigger
language plpgsql as $$
begin
  return new;   -- responder é de todos; quem atende continua sendo o dono (zap_guarda_conversa segue valendo)
end $$;

create or replace function zap_avisa_resposta_compartilhada() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_dono uuid; v_nome text;
begin
  if new.direcao <> 'saida' or new.autor_id is null then return new; end if;
  select atendente_id, coalesce(nullif(trim(nome_perfil),''), telefone) into v_dono, v_nome
    from zap_conversas where id = new.conversa_id;
  if v_dono is null or v_dono = new.autor_id then return new; end if;
  -- uma menção por pessoa e conversa enquanto o atendente não a lê: dez respostas não viram dez avisos
  if exists (select 1 from mencoes where para_id = v_dono and de_id = new.autor_id
               and conversa_id = new.conversa_id and lida_em is null) then return new; end if;
  insert into mencoes (de_id, para_id, conversa_id, texto)
  values (new.autor_id, v_dono, new.conversa_id,
          '💬 ' || zap_nome_colab(new.autor_id) || ' respondeu a ' || coalesce(v_nome, 'o cliente') || ' na conversa que está com você');
  return new;
end $$;
drop trigger if exists zap_avisa_resposta on zap_mensagens;
create trigger zap_avisa_resposta after insert on zap_mensagens
  for each row execute function zap_avisa_resposta_compartilhada();
drop trigger if exists zap_guarda_msg on zap_mensagens;
create trigger zap_guarda_msg before insert on zap_mensagens
  for each row execute function zap_guarda_mensagem();

-- nome curto para as notas ("Paulo transferiu para Amanda")
create or replace function zap_nome_colab(p uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nome from colaboradores where id = p), 'Claude');
$$;

create or replace function zap_nota_sistema(p_conversa uuid, p_autor uuid, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into zap_mensagens (conversa_id, direcao, tipo, texto, status, autor_id)
  values (p_conversa, 'interna', 'texto', p_texto, 'interna', p_autor);
end $$;

-- assumir: a pendente, qualquer um; a de outro, só o gestor (com aviso a ele)
create or replace function zap_assumir(p_conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_eu uuid := eu_colab(); v_dono uuid; v_nome text;
begin
  if v_eu is null then raise exception 'sem colaborador logado'; end if;
  select atendente_id, coalesce(nullif(trim(nome_perfil),''), telefone) into v_dono, v_nome
    from zap_conversas where id = p_conversa;
  if not found then raise exception 'conversa inexistente'; end if;
  if v_dono = v_eu then return; end if;
  if v_dono is not null and not zap_gestor() then
    raise exception 'Esta conversa está com %. Só o gestor pode tirar dela.', zap_nome_colab(v_dono);
  end if;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set atendente_id = v_eu, bot_ativo = false where id = p_conversa;
  insert into zap_transferencias (conversa_id, de_id, para_id, tipo, por)
  values (p_conversa, v_dono, v_eu, 'assumiu', v_eu);
  if v_dono is not null then
    insert into mencoes (de_id, para_id, conversa_id, texto)
    values (v_eu, v_dono, p_conversa, '💬 ' || zap_nome_colab(v_eu) || ' assumiu a conversa com ' || coalesce(v_nome,'o cliente'));
    perform zap_nota_sistema(p_conversa, v_eu, '↪ ' || zap_nome_colab(v_eu) || ' assumiu a conversa (estava com ' || zap_nome_colab(v_dono) || ')');
  end if;
end $$;

-- transferir para pessoa ou setor: quem atende ou o gestor; registra, avisa
-- quem recebe e deixa uma nota na conversa. p_por só vale sem usuário logado
-- (o conector do Claude).
drop function if exists zap_transferir(uuid, uuid, text);
create or replace function zap_transferir(p_conversa uuid, p_para uuid default null, p_setor uuid default null,
                                          p_motivo text default null, p_por uuid default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_logado boolean := eu_colab() is not null; v_eu uuid := coalesce(eu_colab(), p_por);
        v_dono uuid; v_nome text; v_setor_nome text; v_quem uuid; v_mot text := nullif(trim(p_motivo),'');
        v_destino text;
begin
  if p_para is null and p_setor is null then raise exception 'escolha a pessoa ou o setor'; end if;
  select atendente_id, coalesce(nullif(trim(nome_perfil),''), telefone) into v_dono, v_nome
    from zap_conversas where id = p_conversa;
  if not found then raise exception 'conversa inexistente'; end if;
  if v_logado and not zap_gestor() and v_dono is not null and v_dono <> v_eu then
    raise exception 'Só quem atende a conversa (ou o gestor) pode transferir.';
  end if;
  if p_setor is not null then select nome into v_setor_nome from zap_setores where id = p_setor; end if;
  v_quem := coalesce(p_para, zap_escolher_atendente(p_conversa, v_setor_nome));
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas
     set atendente_id = v_quem,
         setor_id = coalesce(p_setor, setor_id), setor = coalesce(v_setor_nome, setor),
         bot_ativo = false, bot_erros = 0,
         status = case when status = 'resolvida' then 'aberta' else status end
   where id = p_conversa;
  insert into zap_transferencias (conversa_id, de_id, para_id, motivo, tipo, setor_id, por)
  values (p_conversa, v_dono, v_quem, v_mot, case when p_para is null then 'setor' else 'pessoa' end, p_setor, v_eu);
  v_destino := case when v_quem is not null then zap_nome_colab(v_quem) else 'o setor ' || v_setor_nome end
               || case when v_quem is not null and v_setor_nome is not null then ' (' || v_setor_nome || ')' else '' end;
  if v_quem is not null then
    insert into mencoes (de_id, para_id, conversa_id, texto)
    values (v_eu, v_quem, p_conversa, '💬 ' || zap_nome_colab(v_eu) || ' transferiu para você a conversa com '
            || coalesce(v_nome,'o cliente') || coalesce(' — ' || v_mot, ''));
  else
    -- setor sem ninguém livre: avisa todo o setor, a conversa fica pendente nele
    insert into mencoes (de_id, para_id, conversa_id, texto)
    select v_eu, cs.colaborador_id, p_conversa, '💬 Conversa com ' || coalesce(v_nome,'o cliente')
           || ' esperando no setor ' || v_setor_nome || coalesce(' — ' || v_mot, '')
      from colaborador_setores cs join colaboradores co on co.id = cs.colaborador_id and co.ativo
     where cs.setor_id = p_setor;
  end if;
  perform zap_nota_sistema(p_conversa, v_eu, '↪ ' || zap_nome_colab(v_eu) || ' transferiu para ' || v_destino
                           || coalesce(': ' || v_mot, ''));
  return v_quem;
end $$;

-- o robô ainda entrega por setor (zap_entregar): agora deixa rastro também
create or replace function zap_registra_entrega() returns trigger
language plpgsql as $$
begin
  if new.atendente_id is distinct from old.atendente_id
     and current_setting('zap.via_funcao', true) is distinct from '1' then
    insert into zap_transferencias (conversa_id, de_id, para_id, tipo, setor_id, por)
    values (new.id, old.atendente_id, new.atendente_id,
            case when eu_colab() is null then 'robo' when new.atendente_id = eu_colab() then 'assumiu' else 'pessoa' end,
            new.setor_id, eu_colab());
  end if;
  return new;
end $$;
drop trigger if exists zap_registra_ent on zap_conversas;
create trigger zap_registra_ent after update on zap_conversas
  for each row execute function zap_registra_entrega();

-- encerrar: quem encerra é quem está logado (não o que a tela manda)
create or replace function zap_encerrar(p_conversa uuid, p_obs text default null, p_autor uuid default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_at uuid; v_num bigint; v_dono uuid; v_eu uuid := eu_colab();
begin
  select atendimento_id, atendente_id into v_at, v_dono from zap_conversas where id = p_conversa;
  if v_eu is not null and not zap_gestor() and v_dono is not null and v_dono <> v_eu then
    raise exception 'Só quem atende a conversa (ou o gestor) pode encerrar.';
  end if;
  update zap_atendimentos set observacao = nullif(trim(p_obs), ''), encerrado_por = coalesce(v_eu, p_autor),
         encerrado_em = coalesce(encerrado_em, now())
   where id = v_at returning numero into v_num;
  update zap_conversas set status = 'resolvida', nao_lidas = 0 where id = p_conversa;
  update zap_retornos set feito_em = now() where conversa_id = p_conversa and feito_em is null;
  return v_num;
end $$;

-- "operadores online": o CRM aberto bate ponto a cada minuto
create or replace function zap_presenca() returns void
language sql security definer set search_path = public as $$
  update colaboradores set online_em = now() where auth_id = auth.uid();
$$;

-- painel do gestor: totais, por setor e por atendente (como o SMBot)
create or replace function zap_painel() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
        v_hoje timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if eu_colab() is not null and not zap_gestor() then raise exception 'painel só para o gestor'; end if;
  with ab as (select * from zap_conversas where status <> 'resolvida'),
  ret as (select distinct conversa_id from zap_retornos where feito_em is null),
  enc as (select encerrado_por, count(*) n from zap_atendimentos where encerrado_em >= v_hoje group by 1),
  turnos as (            -- cada vez que o cliente volta a falar, hoje
    select m.conversa_id, m.seq, m.criado_em
      from (select conversa_id, seq, criado_em, direcao,
                   lag(direcao) over (partition by conversa_id order by seq) ant
              from zap_mensagens where criado_em >= v_hoje and direcao in ('entrada','saida')) m
     where m.direcao = 'entrada' and m.ant is distinct from 'entrada'),
  resp as (
    select r.autor_id, avg(extract(epoch from r.criado_em - t.criado_em) / 60.0) minutos
      from turnos t cross join lateral (
        select autor_id, criado_em from zap_mensagens s
         where s.conversa_id = t.conversa_id and s.seq > t.seq and s.direcao = 'saida'
           and s.autor_id is not null and not coalesce(s.por_bot, false)
         order by s.seq limit 1) r
     group by 1)
  select jsonb_build_object(
    'totais', jsonb_build_object(
      'online', (select count(*) from colaboradores where ativo and online_em > now() - interval '3 minutes'),
      'novas', (select count(*) from ab where nao_lidas > 0),
      'ativos', (select count(*) from ab),
      'pendentes', (select count(*) from ab where atendente_id is null),
      'retornos', (select count(*) from ret),
      'encerrados_hoje', (select coalesce(sum(n),0) from enc)),
    'setores', (select coalesce(jsonb_agg(x order by (x->>'ordem')::int, x->>'nome'), '[]'::jsonb) from (
      select jsonb_build_object('id', s.id, 'nome', s.nome, 'cor', s.cor, 'ordem', s.ordem,
        'novas', count(*) filter (where ab.nao_lidas > 0),
        'ativos', count(ab.id),
        'pendentes', count(*) filter (where ab.id is not null and ab.atendente_id is null),
        'retornos', count(*) filter (where ab.id in (select conversa_id from ret))) x
        from zap_setores s left join ab on ab.setor_id = s.id
       where s.ativo group by s.id) q),
    'atendentes', (select coalesce(jsonb_agg(x order by x->>'nome'), '[]'::jsonb) from (
      select jsonb_build_object('id', co.id, 'nome', co.nome, 'cor', co.cor,
        'online', coalesce(co.online_em > now() - interval '3 minutes', false),
        'novas', count(*) filter (where ab.nao_lidas > 0),
        'ativos', count(ab.id),
        'retornos', count(*) filter (where ab.id in (select conversa_id from ret)),
        'encerrados_hoje', coalesce((select n from enc where enc.encerrado_por = co.id), 0),
        'resposta_min', (select round(minutos::numeric, 1) from resp where resp.autor_id = co.id)) x
        from colaboradores co left join ab on ab.atendente_id = co.id
       where co.ativo and (co.atende_zap or exists (select 1 from ab a2 where a2.atendente_id = co.id))
       group by co.id) q)
  ) into v;
  return v;
end $$;

grant execute on function eu_colab(), zap_assumir(uuid), zap_transferir(uuid, uuid, uuid, text, uuid),
  zap_presenca(), zap_painel(), zap_nome_colab(uuid), zap_gestor() to authenticated;

-- F188 · assinatura no WhatsApp, como no SMBot: o cliente vê quem respondeu
-- ("*Dr. Paulo Tercini:*" em cima da mensagem). A ponte põe na hora de enviar;
-- no CRM o texto fica limpo. Vazio = usa o nome.
alter table colaboradores add column if not exists assinatura_zap text;

-- F189 · a ordem da conversa é a hora da mensagem, não a da gravação: o
-- histórico que o celular manda depois de cada reconexão entra com seq maior
-- e aparecia abaixo das mensagens de hoje
alter table zap_mensagens add column if not exists momento timestamptz
  generated always as (coalesce(quando_wa, criado_em)) stored;
create index if not exists zap_msg_momento on zap_mensagens (conversa_id, momento, seq);

-- F190 · alarme da ponte: sem sinal de vida há mais de 5 minutos, o gestor
-- recebe uma menção (uma por queda); quando volta, outra dizendo que voltou.
-- Roda no próprio banco (pg_cron), que não depende da ponte nem do computador.
create or replace function zap_alarme_ponte() returns void
language plpgsql security definer set search_path = public as $$
declare v_visto timestamptz; v_alarme text; v_morta boolean;
begin
  select nullif(valor,'')::timestamptz into v_visto from config_app where chave = 'zap_visto_em';
  select valor into v_alarme from config_app where chave = 'zap_alarme_em';
  v_morta := v_visto is null or v_visto < now() - interval '5 minutes';
  if v_morta and coalesce(v_alarme,'') = '' then
    insert into mencoes (para_id, texto)
    select id, '⚠ WhatsApp: a ponte está sem sinal desde '
           || coalesce(to_char(v_visto at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), 'agora')
           || '. Mensagens não estão entrando no CRM. Veja WhatsApp › Corrigir conexão.'
      from colaboradores where ativo and papel = 'admin';
    insert into config_app (chave, valor) values ('zap_alarme_em', now()::text)
      on conflict (chave) do update set valor = excluded.valor, atualizado = now();
  elsif not v_morta and coalesce(v_alarme,'') <> '' then
    insert into mencoes (para_id, texto)
    select id, '✔ WhatsApp: a ponte voltou às '
           || to_char(v_visto at time zone 'America/Sao_Paulo', 'HH24:MI')
           || '. O que chegou no meio entra pelo histórico do celular.'
      from colaboradores where ativo and papel = 'admin';
    update config_app set valor = '', atualizado = now() where chave = 'zap_alarme_em';
  end if;
end $$;
select cron.unschedule('zap-alarme-ponte') where exists (select 1 from cron.job where jobname = 'zap-alarme-ponte');
select cron.schedule('zap-alarme-ponte', '*/5 * * * *', 'select zap_alarme_ponte()');

-- F191 · busca dentro das mensagens (sem acento) e a marca de "já foi para o
-- Drive" (o transcrever.py, no computador do escritório, leva foto e documento
-- do cliente à pasta dele no Drive, em PDF)
alter table zap_mensagens add column if not exists drive_em timestamptz;
create or replace function zap_buscar(p_q text, p_limite int default 40)
returns table (mensagem_id uuid, conversa_id uuid, direcao text, tipo text, texto text, momento timestamptz)
language sql stable security definer set search_path = public, extensions as $$
  select m.id, m.conversa_id, m.direcao, m.tipo, left(m.texto, 400), m.momento
    from zap_mensagens m
   where length(trim(p_q)) >= 3 and m.texto is not null
     and extensions.unaccent(lower(m.texto)) like '%' || extensions.unaccent(lower(trim(p_q))) || '%'
   order by m.momento desc
   limit least(coalesce(p_limite, 40), 100);
$$;
grant execute on function zap_buscar(text, int) to authenticated;

-- F192 · quem CONVERSA nem sempre é o cliente (a mãe fala pelo filho): a conversa
-- guarda quem fala e a relação; o cliente continua em cliente_id
alter table zap_conversas add column if not exists contato_nome text;
alter table zap_conversas add column if not exists contato_relacao text;

-- F193 · foto do cliente novo: gravar ou mudar o telefone pede a foto do
-- WhatsApp (zap_pedidos_foto); a ponte busca devagar e grava clientes.foto_url
alter table clientes add column if not exists foto_url text;
create table if not exists zap_pedidos_foto (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id) on delete cascade,
  telefone text not null,
  pedido_em timestamptz not null default now(),
  feito_em timestamptz,
  resultado text
);
create index if not exists zap_pedidos_foto_fila on zap_pedidos_foto (pedido_em) where feito_em is null;
alter table zap_pedidos_foto enable row level security;
drop policy if exists autenticados on zap_pedidos_foto;
create policy autenticados on zap_pedidos_foto for all to authenticated using (true) with check (true);
create or replace function zap_pedir_foto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if length(regexp_replace(coalesce(new.telefone,''), '\D', '', 'g')) >= 10
     and (tg_op = 'INSERT' or new.telefone is distinct from old.telefone) then
    insert into zap_pedidos_foto (cliente_id, telefone) values (new.id, new.telefone);
  end if;
  return new;
end $$;
drop trigger if exists zap_pedir_foto on clientes;
create trigger zap_pedir_foto after insert or update of telefone on clientes
  for each row execute function zap_pedir_foto();

-- F194 · ligação no WhatsApp: o escritório não atende ligação, então quem liga
-- recebe uma mensagem dizendo para escrever ou mandar áudio (uma a cada 6 h por
-- conversa, para quem liga oito vezes não receber oito). O texto é editável e o
-- "ativo" do passo desliga a resposta sem programador.
insert into zap_bot_passos (chave, texto, opcoes, entrega_setor, ordem) values
('ligacao',
E'Olá! 📞 Vimos sua ligação.\n\nO escritório não atende ligações pelo WhatsApp, mas responde por mensagem. Escreva aqui ou mande um áudio contando o que precisa, que a equipe responde no horário de atendimento (segunda a sexta, das 7h às 17h). Caso prefira ligar, estamos disponíveis no telefone fixo (16)3242-2908.',
 '[]'::jsonb, null, 10)
on conflict (chave) do nothing;

create or replace function zap_ligacao(p_telefone text, p_nome text default null, p_video boolean default false)
returns text
language plpgsql security definer set search_path = public as $$
declare v_conv uuid; v_txt text;
begin
  v_conv := zap_abrir(p_telefone, p_nome);
  if exists (select 1 from zap_mensagens where conversa_id = v_conv and aviso_chave = 'ligacao'
                and criado_em > now() - interval '6 hours') then return 'ja_avisado'; end if;
  select texto into v_txt from zap_bot_passos where chave = 'ligacao' and ativo;
  if v_txt is null then return 'desligado'; end if;
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, aviso_chave, aviso_ref)
  values (v_conv, 'saida', true, v_txt, 'fila', 'ligacao', gen_random_uuid());
  perform zap_nota_sistema(v_conv, null, '📞 Ligou por ' || case when p_video then 'vídeo' else 'voz' end
    || ' às ' || to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI')
    || '. Foi a resposta automática pedindo para escrever ou mandar áudio.');
  return 'avisado';
end $$;

-- F194 · conversa parada: cliente escreveu e ninguém respondeu. Depois de 2 h
-- avisa quem atende (o dono, ou o setor, ou a equipe do WhatsApp); depois de
-- 1 dia avisa o gestor. Um aviso por espera e por nível; "ok", "obrigado" e
-- emoji não pedem resposta. Só no expediente.
alter table zap_conversas add column if not exists alerta_nivel smallint not null default 0;
alter table zap_conversas add column if not exists alerta_de timestamptz;

create or replace function zap_esperas() returns table
  (id uuid, atendente_id uuid, setor_id uuid, alerta_nivel smallint, alerta_de timestamptz, nome text, espera timestamptz)
language sql stable security definer set search_path = public as $$
  with w as (
    select z.id, z.atendente_id, z.setor_id, z.alerta_nivel, z.alerta_de,
           coalesce(nullif(trim(z.contato_nome),''), k.nome, nullif(trim(z.nome_perfil),''), z.telefone) as nome,
           -- a resposta automática (por_bot) não conta como resposta de gente
           (select min(m.momento) from zap_mensagens m where m.conversa_id = z.id and m.direcao = 'entrada'
               and m.momento > coalesce((select max(s.momento) from zap_mensagens s
                                          where s.conversa_id = z.id and s.direcao = 'saida'
                                            and not coalesce(s.por_bot, false)), '-infinity')) as espera,
           (select m.texto from zap_mensagens m where m.conversa_id = z.id and m.direcao in ('entrada','saida')
             order by m.momento desc, m.seq desc limit 1) as ultimo
      from zap_conversas z left join clientes k on k.id = z.cliente_id
     where z.status = 'aberta')
  select id, atendente_id, setor_id, alerta_nivel, alerta_de, nome, espera from w
   where espera is not null and espera > now() - interval '7 days'
     and coalesce(ultimo,'') !~* '^\s*(ok|okay|obrigad[oa]s?|muito obrigad[oa]s?|valeu|blz|beleza|certo|ta|tá|sim|amém|amem|de nada|👍|🙏|❤️)[\s!.]*$'
$$;

create or replace function zap_alerta_parada() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0; v_quando text;
begin
  if not zap_no_horario() then return 0; end if;
  for r in select * from zap_esperas() loop
    if r.alerta_de is distinct from r.espera then r.alerta_nivel := 0; end if;   -- espera nova
    v_quando := to_char(r.espera at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24:MI');
    if r.alerta_nivel < 2 and r.espera < now() - interval '24 hours' then
      insert into mencoes (para_id, conversa_id, texto)
      select c.id, r.id, '⏰ WhatsApp: ' || r.nome || ' espera resposta desde ' || v_quando || ' (mais de 1 dia).'
        from colaboradores c where c.ativo and c.papel = 'admin';
      update zap_conversas set alerta_nivel = 2, alerta_de = r.espera where zap_conversas.id = r.id;
      n := n + 1;
    elsif r.alerta_nivel < 1 and r.espera < now() - interval '2 hours' then
      insert into mencoes (para_id, conversa_id, texto)
      select c.id, r.id, '⏰ WhatsApp: ' || r.nome || ' escreveu ' || v_quando || ' e ainda não teve resposta.'
        from colaboradores c
       where c.ativo and (
             c.id = r.atendente_id
          or (r.atendente_id is null and r.setor_id is not null
              and exists (select 1 from colaborador_setores s where s.colaborador_id = c.id and s.setor_id = r.setor_id))
          or (r.atendente_id is null and r.setor_id is null and c.atende_zap and c.papel <> 'admin'));
      update zap_conversas set alerta_nivel = 1, alerta_de = r.espera where zap_conversas.id = r.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
select cron.unschedule('zap-alerta-parada') where exists (select 1 from cron.job where jobname = 'zap-alerta-parada');
select cron.schedule('zap-alerta-parada', '*/15 * * * *', 'select zap_alerta_parada()');

-- F194 · cadastrou o cliente (ou o telefone dele)? A conversa que já existe com
-- aquele número passa a ser dele, sem ninguém vincular à mão
create or replace function zap_vincular_cliente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update zap_conversas z set cliente_id = new.id
   where z.cliente_id is null
     and z.chave in (select fone_chave(new.telefone)
                     union select fone_chave(t->>'numero')
                       from jsonb_array_elements(case when jsonb_typeof(new.telefones) = 'array'
                                                      then new.telefones else '[]'::jsonb end) t);
  return new;
end $$;
drop trigger if exists zap_vincular_cliente on clientes;
create trigger zap_vincular_cliente after insert or update of telefone, telefones on clientes
  for each row execute function zap_vincular_cliente();

-- ══ A IA no WhatsApp, ondas 2 a 5 (F272): cópia de migracoes/f272_ia_whatsapp.sql ══
-- ══ A IA no WhatsApp, ondas 2 a 5 (F272) ══════════════════════════════════
-- Planejamento: Claude Doc "IA no WhatsApp do escritório: planejamento".
-- A onda 1 (triagem do texto livre e situação do processo) é a F258/F259.
-- Tudo nasce DESLIGADO, cada onda numa caixa das Configurações do WhatsApp:
--   zap_filtro_auto  onda 2  mensagem automática de outra empresa sai da fila
--                            (a triagem do áudio transcrito segue a caixa da IA, zap_robo_ia)
--   zap_ia_equipe    onda 3  resumo e rascunho no CRM (Edge Function zap_assistente)
--   zap_robo_agenda  onda 4  o robô oferece as vagas da agenda e marca (Edge Function zap_agenda)
--   zap_robo_noturno onda 5  fora do expediente, o robô colhe o relato do caso novo
-- A juntada do documento ao caso (onda 4) é botão do CRM e segue zap_ia_equipe.
insert into config_app (chave, valor) values
  ('zap_filtro_auto','nao'), ('zap_ia_equipe','nao'), ('zap_robo_agenda','nao'), ('zap_robo_noturno','nao'),
  ('zap_agenda_url','https://bhdyatqaebpzufridwkh.supabase.co/functions/v1/zap_agenda'), ('zap_agenda_profs','marcos,amanda')
  on conflict (chave) do nothing;

alter table zap_conversas add column if not exists automatica boolean not null default false;
-- o que o robô guarda no meio de um fluxo (vagas oferecidas, nome, relato) e o
-- pedido de uso único que a Edge Function zap_agenda apresenta para ler isso
alter table zap_conversas add column if not exists bot_dados jsonb;

-- ── Onda 2 · a mensagem automática de outra empresa ───────────────────────
-- Robô de banco, de concessionária, de loja: ele responde ao nosso menu com o
-- menu dele, e os dois conversam sozinhos (houve conversa com 223 mensagens).
-- Só vale para conversa SEM cliente na ficha: cliente nunca é filtrado.
create or replace function zap_eh_automatica(p text) returns boolean
language sql immutable as $$
  select lower(translate(coalesce(p, ''),
    'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'))
    ~ ('(este canal (e|eh) (utilizado|usado) exclusivamente|esta e uma mensagem automatica|mensagem automatica'
       '|nao responda (a )?esta mensagem|utilize as opcoes|digite (o numero da opcao|uma das opcoes|a opcao)'
       '|opcao invalida|selecione uma das opcoes|escolha uma das opcoes abaixo|sou (o|a) assistente virtual'
       '|(nosso|seu) atendimento virtual|numero nao recebe mensagens|este numero nao (e|eh) monitorado)')
$$;

create or replace function zap_filtro() returns trigger
language plpgsql security definer set search_path = public as $$
declare c zap_conversas;
begin
  if new.direcao <> 'entrada' then return new; end if;
  select * into c from zap_conversas where id = new.conversa_id;
  if c.cliente_id is not null then return new; end if;
  if not c.automatica then
    if coalesce((select valor from config_app where chave='zap_filtro_auto'),'nao') <> 'sim'
       or not zap_eh_automatica(new.texto) then return new; end if;
    perform zap_nota_sistema(c.id, null,
      'Mensagem automática de outra empresa: a conversa saiu da fila e o robô não responde. '
      || 'Para desfazer, use "Não é automática" no topo da conversa.');
  end if;
  -- a conversa marcada fica fora da fila, sem não lidas e sem alerta
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set automatica = true, status = 'resolvida', nao_lidas = 0, alerta_nivel = 0
   where id = c.id;
  return new;
end $$;
-- depois de zap_toque_ins (que reabre e soma não lidas) e antes de zap_zbot_ins
drop trigger if exists zap_v_filtro_ins on zap_mensagens;
create trigger zap_v_filtro_ins after insert on zap_mensagens
  for each row execute function zap_filtro();

-- ── O menu com as opções das ondas 4 e 5 ──────────────────────────────────
-- A opção 6 só aparece no texto do menu com a agenda ligada; desligada, quem
-- escreve "6" ou "quero agendar" vai para uma pessoa, como antes.
do $$ begin
  if not exists (select 1 from zap_bot_passos where chave='agendar') then
    insert into zap_bot_passos (chave, texto, opcoes, entrega_setor, ordem) values
    ('agendar', E'Vou consultar os horários livres do escritório. Um momento, por favor.', '[]', null, 20),
    ('agendar_nome', E'Para marcar o horário, escreva o seu *nome completo*, por favor.',
     '[{"tecla":"","quando":"^","vai":"agendar"}]', null, 21),
    ('agendar_escolha', E'Responda com o número do horário escolhido, ou *0* para falar com alguém do escritório.',
     '[]', null, 22),
    ('novo_relato', E'O escritório está fora do horário de atendimento, mas já posso adiantar o seu caso.\n\n'
       || E'Conte em poucas palavras o que aconteceu e qual benefício procura. Pode escrever ou mandar um áudio.',
     '[{"tecla":"","quando":"^","vai":"novo_relato_fim"}]', null, 23);
    update zap_bot_passos set espera_min = 30, espera_vai = null where chave = 'agendar_nome';
    update zap_bot_passos set espera_min = 120, espera_vai = null where chave = 'novo_relato';
    insert into zap_bot_passos (chave, texto, opcoes, entrega_setor, ordem) values
    ('novo_relato_fim', E'Obrigado! Anotei o seu relato. Alguém do escritório responde no próximo dia útil.',
     '[]', 'triagem', 24);
    update zap_bot_passos set opcoes = opcoes || '[{"vai":"agendar","tecla":"6","quando":"agendar|agendamento|marcar (um )?horario|marcar atendimento|horario livre"}]'::jsonb
     where chave in ('inicio','lembrete')
       and not opcoes @> '[{"vai":"agendar"}]'::jsonb;
  end if;
end $$;

create or replace function zap_menu_texto(p_chave text) returns text
language sql stable security definer set search_path = public as $$
  select p.texto || case when p.chave in ('inicio','lembrete')
                          and coalesce((select valor from config_app where chave='zap_robo_agenda'),'nao') = 'sim'
                          and coalesce((select valor from config_app where chave='zap_agenda_url'),'') <> ''
                     then E'\n*6* — Agendar um horário no escritório' else '' end
    from zap_bot_passos p where p.chave = p_chave and p.ativo
$$;

-- ── O robô (zap_bot) com as ondas 2, 4 e 5 ────────────────────────────────
create or replace function public.zap_bot() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare
  c zap_conversas; p zap_bot_passos; ultimo timestamptz; pausa integer;
begin
  if new.direcao <> 'entrada' then return new; end if;
  -- interruptor geral: dia de escritório cheio, ou robô dando problema, a
  -- equipe desliga tudo numa linha sem precisar de programador
  if coalesce((select valor from config_app where chave='zap_bot_ligado'),'sim') <> 'sim'
    then return new; end if;
  select * into c from zap_conversas where id = new.conversa_id;
  -- humano no comando: o bot cala a boca. Nada é pior que robô falando por
  -- cima do advogado. Robô de outra empresa (onda 2) também não recebe menu.
  if c.atendente_id is not null or not c.bot_ativo or c.automatica then return new; end if;

  -- cliente que manda três mensagens seguidas não merece três menus; no meio
  -- de um fluxo (nome, relato, escolha do horário) a resposta é esperada
  pausa := coalesce((select valor from config_app where chave='zap_pausa_bot'), '15')::int;
  select max(criado_em) into ultimo from zap_mensagens
   where conversa_id = new.conversa_id and por_bot;
  if ultimo is not null and pausa > 0 and coalesce(c.bot_passo,'') not in ('agendar_nome','agendar_escolha','novo_relato')
     and ultimo > now() - make_interval(secs => pausa) then return new; end if;

  if c.bot_passo is null then                       -- primeiro contato
    if not zap_no_horario() then
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      select new.conversa_id, 'saida', true, texto, 'fila'
        from zap_bot_passos where chave='fora_horario' and ativo;
    end if;
    select * into p from zap_bot_passos where chave='inicio' and ativo;
    if not found then return new; end if;
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
    values (new.conversa_id, 'saida', true, zap_menu_texto('inicio'), 'fila');
    update zap_conversas set bot_passo='inicio' where id=new.conversa_id;
    return new;
  end if;

  select * into p from zap_bot_passos where chave=c.bot_passo and ativo;
  if not found then return new; end if;

  -- áudio ainda sem transcrição num passo de menu (onda 2): o robô espera o
  -- texto do transcrever.py em vez de dizer que não entendeu; sem texto em
  -- 10 minutos, o relógio segue o caminho de antes (zap_triagem_vencidas)
  if new.tipo = 'audio' and trim(coalesce(new.texto,'')) = '' and jsonb_array_length(p.opcoes) > 1
     and coalesce((select valor from config_app where chave='zap_robo_ia'),'nao') = 'sim' then
    update zap_mensagens set bot_ia = 'audio:' || c.bot_passo where id = new.id;
    return new;
  end if;

  perform zap_bot_ler(new.id);
  return new;
end $function$;

-- o miolo do robô: ler a mensagem no passo em que a conversa está e decidir.
-- Separado do gatilho para valer também quando a transcrição do áudio chega.
create or replace function zap_bot_ler(p_msg uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m zap_mensagens; c zap_conversas; p zap_bot_passos; op jsonb; achou text; txt text; n integer;
  v_vagas jsonb;
begin
  select * into m from zap_mensagens where id = p_msg;
  select * into c from zap_conversas where id = m.conversa_id;
  select * into p from zap_bot_passos where chave=c.bot_passo and ativo;
  if not found then return; end if;
  -- esperando a agenda responder: o que o cliente escrever agora não é escolha
  if c.bot_passo = 'agendar' or coalesce(c.bot_dados ? 'pedido_em', false) then return; end if;

  txt := lower(translate(coalesce(m.texto,''),
    'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ',
    'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'));

  -- escolha do horário oferecido (onda 4): o número da vaga, ou 0
  if c.bot_passo = 'agendar_escolha' then
    v_vagas := coalesce(c.bot_dados->'vagas', '[]'::jsonb);
    n := case when trim(txt) ~ '^\*?\d{1,2}\*?[.)]?$' then regexp_replace(txt, '\D', '', 'g')::int end;
    if n = 0 then perform zap_bot_seguir(c.id, 'humano'); return; end if;
    if n between 1 and jsonb_array_length(v_vagas) then
      perform zap_agenda_chamar(c.id, 'marcar', jsonb_build_object('escolha', n));
      return;
    end if;
    perform zap_bot_seguir(c.id, null);
    return;
  end if;

  -- nome completo para o primeiro atendimento (onda 4)
  if c.bot_passo = 'agendar_nome' then
    if array_length(regexp_split_to_array(trim(regexp_replace(coalesce(m.texto,''), '[^[:alpha:] ]', '', 'g')), '\s+'), 1) >= 2
       and length(trim(m.texto)) between 5 and 80 then
      update zap_conversas set bot_dados = coalesce(bot_dados,'{}'::jsonb) || jsonb_build_object('nome', initcap(trim(m.texto)))
       where id = c.id;
      perform zap_agenda_chamar(c.id, 'oferecer', '{}'::jsonb);
    else
      perform zap_bot_seguir(c.id, null);
    end if;
    return;
  end if;

  -- relato do caso novo fora do expediente (onda 5): qualquer resposta vale
  if c.bot_passo = 'novo_relato' then
    if m.tipo = 'audio' and trim(coalesce(m.texto,'')) = '' then
      update zap_mensagens set bot_ia = 'audio:novo_relato' where id = m.id;
      return;
    end if;
    perform zap_nota_sistema(c.id, null, 'Relato do caso novo, colhido pelo robô fora do expediente: '
            || coalesce(nullif(trim(m.texto),''), '[' || m.tipo || ']'));
    update zap_conversas set bot_dados = coalesce(bot_dados,'{}'::jsonb) || jsonb_build_object('relato', left(m.texto, 1000))
     where id = c.id;
    if zap_agenda_ligada() then
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      values (c.id, 'saida', true, 'Obrigado! Anotei o seu relato. Se quiser, já posso marcar o seu primeiro atendimento no escritório.', 'fila');
      perform zap_bot_seguir(c.id, 'agendar');
    else
      perform zap_bot_seguir(c.id, 'novo_relato_fim');
    end if;
    return;
  end if;

  for op in select * from jsonb_array_elements(p.opcoes) loop
    if trim(txt) = lower(op->>'tecla')
       or (coalesce(op->>'quando','') <> '' and txt ~ (op->>'quando')) then
      achou := op->>'vai'; exit;
    end if;
  end loop;

  -- texto livre que nenhuma opção reconheceu: a IA lê e escolhe a opção do
  -- menu (F259). A resposta volta por zap_triagem_aplicar; se não voltar em
  -- 60 s, o zap_relogio segue o caminho de antes (zap_triagem_vencidas).
  if achou is null and trim(txt) <> '' and jsonb_array_length(p.opcoes) > 1
     and coalesce((select valor from config_app where chave='zap_robo_ia'),'nao') = 'sim'
     and coalesce((select valor from config_app where chave='zap_triagem_url'),'') <> '' then
    update zap_mensagens set bot_ia = 'pedida:' || c.bot_passo where id = m.id;
    begin
      perform net.http_post(
        url := (select valor from config_app where chave='zap_triagem_url'),
        body := jsonb_build_object('mensagem_id', m.id),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 20000);
    exception when others then null;   -- sem pg_net, a espera de 60 s resolve
    end;
    return;
  end if;

  perform zap_bot_seguir(c.id, achou);
end $$;

-- a transcrição do áudio chegou (transcrever.py grava em texto): o robô lê
create or replace function zap_audio_transcrito() returns trigger
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_passo text := substr(new.bot_ia, 7);
begin
  if new.bot_ia is null or new.bot_ia not like 'audio:%' or v_passo = 'vencido'
     or trim(coalesce(new.texto,'')) = '' or new.texto like '[áudio%' then return new; end if;
  update zap_mensagens set bot_ia = null where id = new.id;
  select * into c from zap_conversas where id = new.conversa_id;
  -- a conversa andou enquanto o áudio era transcrito: não mexe
  if not c.bot_ativo or c.atendente_id is not null or c.bot_passo is distinct from v_passo
     or exists (select 1 from zap_mensagens x where x.conversa_id = new.conversa_id
                  and x.direcao = 'entrada' and x.seq > new.seq) then
    return new;
  end if;
  perform zap_bot_ler(new.id);
  return new;
end $$;
drop trigger if exists zap_audio_transcrito on zap_mensagens;
create trigger zap_audio_transcrito after update of texto on zap_mensagens
  for each row when (new.bot_ia like 'audio:%') execute function zap_audio_transcrito();

-- a continuação do robô, com a agenda (onda 4) e o relato noturno (onda 5)
create or replace function public.zap_bot_seguir(p_conversa uuid, p_vai text) returns void
language plpgsql security definer set search_path to 'public' as $function$
declare c zap_conversas; p zap_bot_passos; achou text := p_vai; txt text;
begin
  select * into c from zap_conversas where id = p_conversa;
  select * into p from zap_bot_passos where chave=c.bot_passo and ativo;
  if not found then return; end if;

  if achou is null then
    -- ninguém fica preso no menu: na segunda vez sem entender, vai para gente
    update zap_conversas set bot_erros = bot_erros + 1 where id=p_conversa;
    if c.bot_erros + 1 >= 2 then achou := 'nao_entendi';
    else
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      values (p_conversa, 'saida', true,
              case when c.bot_passo in ('agendar_nome','agendar_escolha') then 'Não entendi 🤔' || E'\n\n' || p.texto
                   else 'Não entendi 🤔 — responda com o número da opção, por favor.' || E'\n\n'
                        || coalesce(zap_menu_texto(c.bot_passo), p.texto) end,
              'fila');
      return;
    end if;
  end if;

  -- quem pergunta do processo recebe a etapa pública na hora (a mesma do
  -- portal) e só passa a uma pessoa se quiser; sem etapa, segue para a equipe
  if achou = 'processo' and c.bot_passo <> 'situacao'
     and coalesce((select valor from config_app where chave='zap_robo_novo'),'nao') = 'sim' then
    txt := zap_situacao(p_conversa);
    if txt is not null and exists (select 1 from zap_bot_passos where chave='situacao' and ativo) then
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
      values (p_conversa, 'saida', true, txt, 'fila');
      update zap_conversas set bot_passo='situacao', bot_erros=0 where id=p_conversa;
      return;
    end if;
  end if;

  -- caso novo fora do expediente (onda 5): o robô colhe o relato antes
  if achou = 'novo' and not zap_no_horario()
     and coalesce((select valor from config_app where chave='zap_robo_noturno'),'nao') = 'sim'
     and exists (select 1 from zap_bot_passos where chave='novo_relato' and ativo) then
    achou := 'novo_relato';
  end if;

  -- agenda (onda 4): desligada, quem pede horário vai para uma pessoa
  if achou = 'agendar' then
    if not zap_agenda_ligada() then achou := 'humano';
    elsif zap_cliente_do_numero(p_conversa) is null and coalesce(c.bot_dados->>'nome','') = '' then
      achou := 'agendar_nome';
    else
      perform zap_agenda_chamar(p_conversa, 'oferecer', '{}'::jsonb);
      return;
    end if;
  end if;

  select * into p from zap_bot_passos where chave=achou and ativo;
  if not found then return; end if;
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
  values (p_conversa, 'saida', true, coalesce(zap_menu_texto(achou), p.texto), 'fila');
  update zap_conversas set bot_passo=achou, bot_erros=0 where id=p_conversa;
  if p.entrega_setor is not null then
    perform zap_entregar(p_conversa, p.entrega_setor, p.chave);
  end if;
end $function$;

-- o áudio sem transcrição em 10 minutos segue como texto não entendido
create or replace function public.zap_triagem_vencidas() returns integer
language plpgsql security definer set search_path to 'public' as $function$
declare r record; n integer := 0; c zap_conversas;
begin
  for r in select id from zap_mensagens
            where (bot_ia like 'pedida:%' or bot_ia like 'lendo:%') and criado_em < now() - interval '60 seconds'
            order by criado_em loop
    perform zap_triagem_aplicar(r.id, null);
    n := n + 1;
  end loop;
  for r in select id, conversa_id, seq, substr(bot_ia, 7) passo from zap_mensagens
            where bot_ia like 'audio:%' and bot_ia <> 'audio:vencido' and criado_em < now() - interval '10 minutes'
            order by criado_em loop
    update zap_mensagens set bot_ia = 'audio:vencido' where id = r.id;
    select * into c from zap_conversas where id = r.conversa_id;
    if c.bot_ativo and c.atendente_id is null and c.bot_passo = r.passo
       and not exists (select 1 from zap_mensagens x where x.conversa_id = r.conversa_id
                         and x.direcao = 'entrada' and x.seq > r.seq) then
      if r.passo = 'novo_relato' then
        perform zap_nota_sistema(c.id, null, 'Relato do caso novo: o cliente mandou áudio, ainda sem transcrição.');
        perform zap_bot_seguir(c.id, 'novo_relato_fim');
      else
        perform zap_bot_seguir(c.id, null);
      end if;
    end if;
    n := n + 1;
  end loop;
  -- a agenda que não respondeu em 2 minutos: a conversa vai para uma pessoa
  for r in select id from zap_conversas
            where bot_dados ? 'pedido_em' and (bot_dados->>'pedido_em')::timestamptz < now() - interval '2 minutes'
              and bot_ativo and atendente_id is null loop
    perform zap_agenda_falhou(r.id, null, 'a agenda não respondeu');
    n := n + 1;
  end loop;
  return n;
end $function$;

-- o lembrete do menu (F258) também mostra a opção 6 quando a agenda está ligada
CREATE OR REPLACE FUNCTION public.zap_bot_esperas()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; q zap_bot_passos; n integer := 0;
begin
  if coalesce((select valor from config_app where chave='zap_bot_ligado'),'sim') <> 'sim'
     or coalesce((select valor from config_app where chave='zap_robo_novo'),'nao') <> 'sim' then return 0; end if;
  for r in select c.id, p.espera_vai from zap_conversas c join zap_bot_passos p on p.chave = c.bot_passo
            where c.bot_ativo and c.atendente_id is null and c.status <> 'resolvida'
              and p.espera_min is not null and c.bot_desde < now() - make_interval(mins => p.espera_min)
              and not exists (select 1 from zap_mensagens m where m.conversa_id = c.id
                                and m.direcao = 'entrada' and m.criado_em > c.bot_desde) loop
    if r.espera_vai is null then
      update zap_conversas set bot_passo = null, bot_erros = 0 where id = r.id;
      continue;
    end if;
    -- lembrete de madrugada é pior do que lembrete nenhum: espera o expediente
    if not zap_no_horario() then continue; end if;
    select * into q from zap_bot_passos where chave = r.espera_vai and ativo;
    if not found then
      update zap_conversas set bot_passo = null, bot_erros = 0 where id = r.id;
      continue;
    end if;
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
    values (r.id, 'saida', true, coalesce(zap_menu_texto(q.chave), q.texto), 'fila');
    update zap_conversas set bot_passo = q.chave, bot_erros = 0, bot_desde = now() where id = r.id;
    if q.entrega_setor is not null then perform zap_entregar(r.id, q.entrega_setor, q.chave); end if;
    n := n + 1;
  end loop;
  return n;
end $function$;

-- ── Onda 4 · a agenda pelo robô ───────────────────────────────────────────
create or replace function zap_agenda_ligada() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select valor from config_app where chave='zap_robo_agenda'),'nao') = 'sim'
     and coalesce((select valor from config_app where chave='zap_agenda_url'),'') <> ''
$$;

-- o cliente da ficha só quando quem escreve é o telefone principal dela (a
-- mesma regra da situação do processo); a filha que escreve é primeiro atendimento
create or replace function zap_cliente_do_numero(p_conversa uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select k.id from zap_conversas c join clientes k on k.id = c.cliente_id
   where c.id = p_conversa and fone_ddd8(c.telefone) is not null and fone_ddd8(c.telefone) = fone_ddd8(k.telefone)
$$;

-- pede à Edge Function zap_agenda; o pedido de uso único vai em bot_dados
create or replace function zap_agenda_chamar(p_conversa uuid, p_acao text, p_extra jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_pedido text := gen_random_uuid()::text;
begin
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas
     set bot_passo = case when p_acao = 'oferecer' then 'agendar' else bot_passo end, bot_erros = 0,
         bot_dados = coalesce(bot_dados,'{}'::jsonb) || p_extra
                     || jsonb_build_object('pedido', v_pedido, 'pedido_em', now(), 'acao', p_acao)
   where id = p_conversa;
  if p_acao = 'oferecer' then
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
    select p_conversa, 'saida', true, texto, 'fila' from zap_bot_passos where chave = 'agendar' and ativo;
  end if;
  begin
    perform net.http_post(
      url := (select valor from config_app where chave='zap_agenda_url'),
      body := jsonb_build_object('conversa_id', p_conversa, 'pedido', v_pedido),
      headers := '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds := 30000);
  exception when others then null;    -- o relógio dá a conversa a uma pessoa em 2 minutos
  end;
end $$;

-- a Edge Function lê o pedido UMA vez: devolve o que ela precisa e apaga o
-- pedido; pedido_em fica até a resposta, para o relógio socorrer a conversa
create or replace function zap_agenda_pegar(p_conversa uuid, p_pedido text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_cli uuid; v_nome text; v_out jsonb;
begin
  select * into c from zap_conversas where id = p_conversa for update;
  if not found or c.bot_dados->>'pedido' is distinct from p_pedido
     or (c.bot_dados->>'pedido_em')::timestamptz < now() - interval '2 minutes' then return null; end if;
  v_cli := zap_cliente_do_numero(p_conversa);
  if v_cli is not null then select nome into v_nome from clientes where id = v_cli; end if;
  v_out := jsonb_build_object('acao', c.bot_dados->>'acao', 'telefone', c.telefone,
             'cliente_id', v_cli, 'nome', coalesce(v_nome, c.bot_dados->>'nome'),
             'relato', c.bot_dados->>'relato', 'vagas', c.bot_dados->'vagas', 'tipo', c.bot_dados->>'tipo',
             'escolha', c.bot_dados->'escolha',
             'profissionais', (select valor from config_app where chave='zap_agenda_profs'));
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set bot_dados = bot_dados - 'pedido' where id = p_conversa;
  return v_out;
end $$;

-- as vagas achadas viram a mensagem numerada; sem vaga, a conversa vai para gente
create or replace function zap_agenda_oferecer(p_conversa uuid, p_tipo text, p_vagas jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_txt text := ''; v jsonb; i integer := 0; c zap_conversas;
begin
  select * into c from zap_conversas where id = p_conversa;
  -- resposta atrasada (o relógio já entregou a conversa) não volta a oferecer
  if not found or c.atendente_id is not null or not coalesce(c.bot_dados ? 'pedido_em', false) then return; end if;
  if jsonb_array_length(coalesce(p_vagas,'[]'::jsonb)) = 0 then
    perform zap_agenda_falhou(p_conversa, null, 'nenhuma vaga livre na agenda');
    return;
  end if;
  for v in select * from jsonb_array_elements(p_vagas) loop
    i := i + 1;
    v_txt := v_txt || E'\n*' || i || '* — ' || (v->>'rotulo');
  end loop;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set bot_passo = 'agendar_escolha', bot_erros = 0,
         bot_dados = (coalesce(bot_dados,'{}'::jsonb) - 'pedido_em' - 'acao')
                     || jsonb_build_object('vagas', p_vagas, 'tipo', p_tipo)
   where id = p_conversa;
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
  values (p_conversa, 'saida', true, 'Estes são os próximos horários livres:' || v_txt || E'\n*0* — nenhum destes, falar com alguém'
          || E'\n\nResponda com o número do horário.', 'fila');
end $$;

-- marcado: confirma ao cliente com as orientações e deixa a nota à equipe
create or replace function zap_agenda_marcado(p_conversa uuid, p_rotulo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
  values (p_conversa, 'saida', true,
    'Pronto! ✅ Seu atendimento está marcado para ' || p_rotulo || '.' || E'\n\n'
    || 'Traga um documento com foto e a senha do Meu INSS (gov.br) atualizada. O atendimento é individual: '
    || 'se outra pessoa da família também precisa, peça um horário para ela.' || E'\n\n'
    || 'Se precisar remarcar, é só escrever aqui.', 'fila');
  perform zap_nota_sistema(p_conversa, null, '📅 O robô marcou na agenda: ' || p_rotulo);
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set bot_passo = null, bot_erros = 0,
         bot_dados = bot_dados - 'vagas' - 'escolha' - 'pedido' - 'pedido_em' - 'acao'
   where id = p_conversa;
end $$;

-- qualquer falha da agenda: o cliente é avisado e a conversa vai para gente
create or replace function zap_agenda_falhou(p_conversa uuid, p_pedido text, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare c zap_conversas;
begin
  select * into c from zap_conversas where id = p_conversa;
  -- só age com um pedido em curso: a resposta atrasada não entrega duas vezes
  if not found or c.atendente_id is not null or not coalesce(c.bot_dados ? 'pedido_em', false) then return; end if;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set bot_dados = bot_dados - 'pedido' - 'pedido_em' - 'acao' where id = p_conversa;
  perform zap_nota_sistema(p_conversa, null, 'Robô: não consegui marcar pela agenda (' || coalesce(p_motivo,'erro') || ').');
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
  values (p_conversa, 'saida', true, 'Não consegui ver os horários agora. Já chamei alguém do escritório para marcar com você.', 'fila');
  update zap_conversas set bot_passo = 'humano' where id = p_conversa;
  perform zap_entregar(p_conversa, 'triagem', 'marcar horário na agenda');
end $$;

-- as portas da Edge Function só abrem para service_role
revoke all on function zap_agenda_pegar(uuid, text) from public, anon, authenticated;
revoke all on function zap_agenda_oferecer(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function zap_agenda_marcado(uuid, text) from public, anon, authenticated;
revoke all on function zap_agenda_falhou(uuid, text, text) from public, anon, authenticated;
revoke all on function zap_agenda_chamar(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function zap_bot_ler(uuid) from public, anon, authenticated;
grant execute on function zap_agenda_pegar(uuid, text), zap_agenda_oferecer(uuid, text, jsonb),
  zap_agenda_marcado(uuid, text), zap_agenda_falhou(uuid, text, text) to service_role;

-- F273 · o robô volta depois do encerramento (decisão do Paulo de 25.10.2026)
-- Encerrar só marcava a conversa como resolvida, e o atendente e o robô calado
-- ficavam: o cliente que voltava a escrever caía no mesmo atendente e nunca
-- mais via o menu. Agora a conversa reaberta pelo cliente recomeça como no
-- primeiro contato: sem atendente, sem setor e com o robô no início. Quem
-- escreve até 1 hora depois do encerramento (config_app.zap_volta_min) ainda
-- é a mesma conversa e fica com o atendente. A conversa de robô de outra
-- empresa (F272, onda 2) continua calada.

insert into config_app (chave, valor) values ('zap_volta_min', '60') on conflict (chave) do nothing;

create or replace function zap_toque() returns trigger
language plpgsql as $$
declare volta boolean;
begin
  -- nota interna não mexe na prévia nem no não-lidas: a lista mostra a
  -- conversa com o CLIENTE, e não o bilhete que a equipe deixou
  if new.direcao = 'interna' then return new; end if;
  select new.direcao = 'entrada' and c.status = 'resolvida' and not c.automatica
         and coalesce(a.encerrado_em, '-infinity') < now()
             - make_interval(mins => coalesce((select valor from config_app where chave='zap_volta_min'),'60')::int)
    into volta
    from zap_conversas c left join zap_atendimentos a on a.id = c.atendimento_id
   where c.id = new.conversa_id;
  update zap_conversas set
    ultima_em    = coalesce(new.quando_wa, new.criado_em, now()),
    ultimo_texto = left(coalesce(nullif(trim(new.texto),''), '['||new.tipo||']'), 200),
    nao_lidas    = case when new.direcao='entrada' then nao_lidas + 1 else nao_lidas end,
    -- cliente que volta a escrever reabre a conversa: "resolvida" era a
    -- opinião do escritório, e ele acabou de discordar
    status       = case when new.direcao='entrada' and status='resolvida'
                        then 'aberta' else status end,
    -- e o assunto novo começa pelo robô (F273)
    atendente_id = case when volta then null else atendente_id end,
    setor        = case when volta then null else setor end,
    setor_id     = case when volta then null else setor_id end,
    bot_ativo    = case when volta then true else bot_ativo end,
    bot_passo    = case when volta then null else bot_passo end,
    bot_desde    = case when volta then null else bot_desde end,
    bot_erros    = case when volta then 0 else bot_erros end,
    bot_dados    = case when volta then null else bot_dados end
  where id = new.conversa_id;
  return new;
end $$;

-- ══ O plantão da IA no WhatsApp (F274): cópia de migracoes/f274_plantao_ia.sql ══
-- ══ O plantão da IA no WhatsApp (F274) ═════════════════════════════════════
-- Pedido do Paulo, 25.10.2026: a demora da resposta é o que mais faz o cliente
-- ligar ou ir ao escritório. No histórico (desde 10/2025), de 3.519 vezes em que
-- o cliente escreveu, 946 esperaram mais de 1 hora e 442 mais de um dia.
-- O robô do menu está desligado (a equipe responde do celular), por isso o
-- plantão é independente dele:
--   · a mensagem do cliente que fica sem resposta da equipe por zap_plantao_min
--     minutos (zap_plantao_fora_min fora do expediente) vai à IA (Edge Function
--     zap_plantao), que lê o histórico da conversa e o caso e decide: não
--     responder (agradecimento, "ok", conversa pessoal ou entre colegas),
--     tranquilizar dizendo qual advogado vai responder, ou atender o caso novo;
--   · o advogado (Paulo, Marcos ou Amanda) recebe a menção no CRM: o da ficha,
--     senão o último que assinou na conversa, senão o do caso, senão o padrão;
--   · o caso novo segue em modo "lead": a IA acolhe, colhe o relato e, com o
--     nome e o assunto, oferece os horários da agenda (onda 4, zap_agenda);
--   · uma resposta só por espera: depois que a IA tranquilizou, ela só volta a
--     falar quando a equipe tiver respondido;
--   · sem resposta da IA em 90 s, sai uma mensagem fixa de recebimento.
-- Nasce DESLIGADO (zap_ia_plantao = 'nao'), e cada conversa pode ficar fora
-- da IA (zap_conversas.sem_ia, no ⋯ da conversa).
insert into config_app (chave, valor) values
  ('zap_ia_plantao','nao'), ('zap_plantao_min','20'), ('zap_plantao_fora_min','5'),
  ('zap_plantao_lead','todos'),
  ('zap_plantao_url','https://bhdyatqaebpzufridwkh.supabase.co/functions/v1/zap_plantao')
  on conflict (chave) do nothing;

alter table zap_conversas add column if not exists sem_ia boolean not null default false;
-- modo (lead), n (respostas no modo lead), nome, relato, pedido_msg, pedido_em
alter table zap_conversas add column if not exists plantao jsonb;

-- os advogados que recebem o cliente (cargo advogado, com assinatura no WhatsApp)
create or replace function zap_advogados() returns setof colaboradores
language sql stable security definer set search_path = public as $$
  select * from colaboradores
   where ativo and cargo = 'advogado' and coalesce(trim(assinatura_zap), '') <> '' order by nome
$$;

-- quem responde a conversa: o advogado da ficha (F245), senão o último que
-- assinou na conversa, senão o atribuído a um caso aberto, senão o padrão
create or replace function zap_advogado_da_conversa(p_conversa uuid) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare c zap_conversas; v uuid;
begin
  select * into c from zap_conversas where id = p_conversa;
  if c.cliente_id is not null then
    select a.id into v from clientes cl join zap_advogados() a on a.id::text = cl.campos->>'advogado_id'
     where cl.id = c.cliente_id;
    if v is not null then return v; end if;
  end if;
  select a.id into v from zap_mensagens m join zap_advogados() a on m.texto like '*' || a.assinatura_zap || ':*%'
   where m.conversa_id = p_conversa and m.direcao = 'saida' and m.momento > now() - interval '180 days'
   order by m.momento desc limit 1;
  if v is not null then return v; end if;
  if c.cliente_id is not null then
    select a.id into v from atribuicoes t join casos k on k.id = t.caso_id join zap_advogados() a on a.id = t.colaborador_id
     where k.cliente_id = c.cliente_id and k.fase <> 'encerrado' order by k.criado_em desc limit 1;
    if v is not null then return v; end if;
  end if;
  -- 'todos' (decisão do Paulo, 25.10.2026): sem advogado definido, nulo, e todos os advogados são avisados
  if coalesce((select valor from config_app where chave = 'zap_plantao_lead'), 'todos') = 'todos' then return null; end if;
  select a.id into v from zap_advogados() a
   where a.nome = coalesce((select valor from config_app where chave = 'zap_plantao_lead'), '');
  return coalesce(v, (select id from colaboradores where ativo and papel = 'admin' order by nome limit 1));
end $$;

create or replace function zap_plantao_chamar(p_msg uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens;
begin
  update zap_mensagens set bot_ia = 'plantao:pedida' where id = p_msg returning * into m;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb)
         || jsonb_build_object('pedido_msg', p_msg, 'pedido_em', now())
   where id = m.conversa_id;
  begin
    perform net.http_post(
      url := (select valor from config_app where chave = 'zap_plantao_url'),
      body := jsonb_build_object('mensagem_id', p_msg),
      headers := '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds := 55000);
  exception when others then null;   -- sem pg_net, a mensagem fixa sai em 90 s
  end;
end $$;

-- a mensagem do cliente entra na espera do plantão
create or replace function zap_plantao_gatilho() returns trigger
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_bot boolean;
begin
  if new.direcao <> 'entrada'
     or coalesce((select valor from config_app where chave = 'zap_ia_plantao'), 'nao') <> 'sim' then return new; end if;
  -- o histórico que o celular reenvia na reconexão não é mensagem nova
  if coalesce(new.quando_wa, now()) < now() - interval '10 minutes' then return new; end if;
  select * into c from zap_conversas where id = new.conversa_id;
  if c.automatica or c.sem_ia then return new; end if;
  v_bot := coalesce((select valor from config_app where chave = 'zap_bot_ligado'), 'sim') = 'sim';
  if v_bot and c.bot_ativo and c.atendente_id is null then return new; end if;   -- o menu cuida
  -- escolha do horário oferecido com o robô desligado: lê aqui o que o zap_bot leria
  if c.bot_passo in ('agendar', 'agendar_nome', 'agendar_escolha') or coalesce(c.bot_dados ? 'pedido_em', false) then
    perform zap_bot_ler(new.id);
    return new;
  end if;
  if c.plantao->>'modo' = 'lead' then
    -- o caso novo é respondido na hora; o áudio espera a transcrição (relógio)
    if new.tipo = 'audio' and trim(coalesce(new.texto, '')) = '' then
      update zap_mensagens set bot_ia = 'plantao:agora' where id = new.id;
    else
      perform zap_plantao_chamar(new.id);
    end if;
  else
    update zap_mensagens set bot_ia = 'plantao:espera' where id = new.id;
  end if;
  return new;
end $$;
-- depois do filtro de mensagem automática (zap_v_filtro_ins), que marca a conversa
drop trigger if exists zap_w_plantao_ins on zap_mensagens;
create trigger zap_w_plantao_ins after insert on zap_mensagens
  for each row execute function zap_plantao_gatilho();

-- o relógio do plantão (zap_relogio, a cada 30 s)
create or replace function zap_plantao_vencidas() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0; v_min integer; v_fim timestamptz;
begin
  if coalesce((select valor from config_app where chave = 'zap_ia_plantao'), 'nao') <> 'sim' then return 0; end if;
  v_min := case when zap_no_horario()
                then coalesce(nullif((select valor from config_app where chave = 'zap_plantao_min'), ''), '20')::int
                else coalesce(nullif((select valor from config_app where chave = 'zap_plantao_fora_min'), ''), '5')::int end;
  for r in select m.id, m.conversa_id, m.seq, m.momento, m.bot_ia from zap_mensagens m
            where (m.bot_ia = 'plantao:espera' and m.criado_em < now() - make_interval(mins => v_min))
               or (m.bot_ia = 'plantao:agora' and (trim(coalesce(m.texto, '')) not in ('') and m.texto not like '[áudio%'
                                                   or m.criado_em < now() - interval '3 minutes'))
            order by m.criado_em loop
    if exists (select 1 from zap_mensagens x where x.conversa_id = r.conversa_id and x.direcao = 'entrada' and x.seq > r.seq) then
      update zap_mensagens set bot_ia = 'plantao:junto' where id = r.id;           -- a mais nova responde por todas
    elsif exists (select 1 from zap_mensagens x where x.conversa_id = r.conversa_id and x.direcao = 'saida'
                    and not x.por_bot and x.momento >= r.momento) then
      update zap_mensagens set bot_ia = 'plantao:respondida' where id = r.id;
    elsif r.bot_ia = 'plantao:espera' and exists (
            select 1 from zap_mensagens x where x.conversa_id = r.conversa_id and x.bot_ia = 'plantao:resposta'
               -- depois de 4 h sem a equipe, responde de novo, só no horário comercial (Paulo, 25.10.2026)
               and (x.momento > now() - interval '4 hours' or not zap_no_horario())
               and x.momento > coalesce((select max(h.momento) from zap_mensagens h where h.conversa_id = r.conversa_id
                                           and h.direcao = 'saida' and not h.por_bot), '-infinity')) then
      update zap_mensagens set bot_ia = 'plantao:ja_avisado' where id = r.id;      -- uma resposta por espera
    elsif exists (select 1 from zap_conversas c where c.id = r.conversa_id and (c.automatica or c.sem_ia)) then
      update zap_mensagens set bot_ia = 'plantao:fora' where id = r.id;
    else
      perform zap_plantao_chamar(r.id);
    end if;
    n := n + 1;
  end loop;
  -- a IA não respondeu em 90 s: o cliente recebe o aviso fixo e o advogado, a menção
  for r in select c.id, (c.plantao->>'pedido_msg')::uuid msg from zap_conversas c
            where c.plantao ? 'pedido_em' and (c.plantao->>'pedido_em')::timestamptz < now() - interval '90 seconds' loop
    perform zap_plantao_aplicar(r.msg, 'falhou', null, null, false, null, null, null);
    n := n + 1;
  end loop;
  return n;
end $$;

-- a Edge Function pega a mensagem uma vez só e recebe o que precisa para responder
create or replace function zap_plantao_pegar(p_msg uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; cl clientes; v_adv colaboradores; v_mesmo boolean; v_casos jsonb;
begin
  update zap_mensagens set bot_ia = 'plantao:lendo' where id = p_msg and bot_ia = 'plantao:pedida' returning * into m;
  if not found then return null; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  if c.cliente_id is not null then select * into cl from clientes where id = c.cliente_id; end if;
  -- a etapa do processo só sai para o telefone principal da ficha (a regra do zap_situacao)
  v_mesmo := cl.id is not null and fone_ddd8(c.telefone) is not null and fone_ddd8(c.telefone) = fone_ddd8(cl.telefone);
  if v_mesmo then
    select jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
             'fase', k.fase, 'etapa', zap_etapa_publica(k)) order by k.criado_em)
      into v_casos from casos k
     where k.cliente_id = cl.id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false);
  end if;
  select * into v_adv from colaboradores where id = zap_advogado_da_conversa(c.id);
  return jsonb_build_object(
    'contato', coalesce(nullif(trim(c.nome_perfil), ''), ''),
    'cliente', case when cl.id is null then null else jsonb_build_object('nome', cl.nome,
                 'mesmo_telefone', v_mesmo, 'casos', coalesce(v_casos, '[]'::jsonb)) end,
    'advogado', v_adv.assinatura_zap,
    'advogados', (select jsonb_agg(assinatura_zap) from zap_advogados()),
    'modo', coalesce(c.plantao->>'modo', ''),
    'respostas', coalesce((c.plantao->>'n')::int, 0),
    'horario', zap_no_horario(),
    'agenda', zap_agenda_ligada(),
    'agora', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('direcao', x.direcao, 'por_bot', x.por_bot,
                    'tipo', x.tipo, 'texto', x.texto, 'momento', x.momento) order by x.momento, x.seq), '[]'::jsonb)
                    from (select * from zap_mensagens where conversa_id = c.id and direcao in ('entrada', 'saida')
                          order by momento desc, seq desc limit 60) x));
end $$;

-- a resposta da IA (ou a falta dela): só vale se a conversa não andou
create or replace function zap_plantao_aplicar(p_msg uuid, p_acao text, p_resposta text, p_advogado text,
  p_urgente boolean, p_assunto text, p_relato text, p_nome text) returns void
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; v_adv uuid; v_acao text := p_acao; v_txt text; v_n integer;
        v_claude uuid := (select id from colaboradores where papel = 'assistente_ia' and ativo order by nome limit 1);
        v_quem text;
begin
  select * into c from zap_conversas where id = (select conversa_id from zap_mensagens where id = p_msg) for update;
  if not found or c.plantao->>'pedido_msg' is distinct from p_msg::text then return; end if;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set plantao = plantao - 'pedido_msg' - 'pedido_em' where id = c.id;
  if v_acao not in ('nada', 'responder', 'lead', 'agendar', 'equipe', 'falhou') then v_acao := 'falhou'; end if;
  update zap_mensagens set bot_ia = 'plantao:' || v_acao where id = p_msg returning * into m;
  -- a conversa andou enquanto a IA lia: a mensagem mais nova, ou a equipe, responde
  if c.automatica or c.sem_ia
     or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'entrada' and x.seq > m.seq)
     or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'saida'
                  and not x.por_bot and x.momento >= m.momento) then
    return;
  end if;
  if v_acao = 'nada' then return; end if;

  -- o advogado: o que a IA indicou, se for um dos advogados; senão, a regra da conversa
  select id into v_adv from zap_advogados()
   where trim(coalesce(p_advogado, '')) <> ''
     and (assinatura_zap = trim(p_advogado) or nome = trim(p_advogado)) limit 1;
  v_adv := coalesce(v_adv, zap_advogado_da_conversa(c.id));
  v_quem := 'a equipe' || case when v_adv is null then '' else ' (responsável: ' || zap_nome_colab(v_adv) || ')' end;

  v_txt := left(trim(coalesce(p_resposta, '')), 1500);
  if v_acao = 'falhou' then
    v_txt := 'Recebemos a sua mensagem. ' || coalesce((select assinatura_zap from colaboradores where id = v_adv) || ' já foi avisado(a)',
                                                      'A equipe do escritório já foi avisada')
             || ' e responderá '
             || case when zap_no_horario() then 'assim que possível.' else 'no próximo dia útil.' end;
  end if;

  if v_acao = 'lead' then
    v_n := coalesce((c.plantao->>'n')::int, 0) + 1;
    update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb) || jsonb_build_object('modo', 'lead', 'n', v_n)
           || case when coalesce(trim(p_nome), '') <> '' then jsonb_build_object('nome', initcap(trim(p_nome))) else '{}'::jsonb end
           || case when coalesce(trim(p_relato), '') <> '' then jsonb_build_object('relato', left(trim(p_relato), 1500)) else '{}'::jsonb end
     where id = c.id;
    -- ninguém conversa com a IA para sempre: na oitava resposta, a agenda ou a equipe
    if v_n >= 8 then v_acao := 'agendar'; end if;
  end if;

  if v_txt <> '' then
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia)
    values (c.id, 'saida', true, v_txt, 'fila', 'plantao:resposta');
  end if;
  if v_acao = 'lead' then return; end if;

  -- daqui em diante a conversa é da equipe: o modo lead termina e o advogado é avisado
  select * into c from zap_conversas where id = c.id;
  update zap_conversas set plantao = plantao - 'modo' - 'n' where id = c.id;
  if coalesce(trim(p_relato), c.plantao->>'relato', '') <> '' then
    perform zap_nota_sistema(c.id, null, 'Relato colhido pela assistente virtual: '
            || coalesce(nullif(trim(p_nome), ''), c.plantao->>'nome', '') || ' · '
            || coalesce(nullif(trim(p_relato), ''), c.plantao->>'relato'));
  end if;
  perform zap_nota_sistema(c.id, null, 'Assistente virtual: '
          || case v_acao when 'falhou' then 'a IA não respondeu; saiu o aviso de recebimento' else 'respondeu' end
          || ' e avisou ' || v_quem || coalesce(' · ' || nullif(trim(p_assunto), ''), ''));
  insert into mencoes (de_id, para_id, conversa_id, texto)
  select v_claude, a.id, c.id,
         case when p_urgente then '⚠ URGENTE · ' else '' end || '💬 '
         || coalesce(nullif(trim(c.nome_perfil), ''), c.telefone, 'O cliente')
         || ' aguarda resposta no WhatsApp' || coalesce(': ' || nullif(trim(p_assunto), ''), '')
         || case when v_adv is null then '' else ' · responsável: ' || zap_nome_colab(v_adv) end
    from colaboradores a
   -- todos os advogados e a recepção são avisados; o responsável vai no texto (pedido do Paulo, 25.10.2026)
   where a.ativo and coalesce(trim(a.assinatura_zap), '') <> ''
     and a.cargo in ('advogado', 'estagiario', 'recepcao')
     and (p_urgente or not exists (select 1 from mencoes x where x.para_id = a.id and x.conversa_id = c.id and x.lida_em is null));
  if v_acao = 'agendar' and zap_agenda_ligada() then
    update zap_conversas set bot_dados = coalesce(bot_dados, '{}'::jsonb)
           || jsonb_build_object('nome', coalesce(nullif(initcap(trim(p_nome)), ''), c.plantao->>'nome', nullif(trim(c.nome_perfil), ''), 'Cliente'))
           || case when coalesce(trim(p_relato), c.plantao->>'relato', '') <> ''
                   then jsonb_build_object('relato', left(coalesce(nullif(trim(p_relato), ''), c.plantao->>'relato'), 1000)) else '{}'::jsonb end
     where id = c.id;
    perform zap_agenda_chamar(c.id, 'oferecer', '{}'::jsonb);
  end if;
end $$;

-- o relógio passa a cuidar também do plantão
create or replace function zap_relogio() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer := 0; r record;
begin
  update zap_mensagens set status = 'fila'
   where status = 'agendada' and enviar_em <= now();
  get diagnostics n = row_count;
  for r in select z.id, z.conversa_id, coalesce(z.colaborador_id, c.atendente_id) quem, z.nota,
                  coalesce(nullif(trim(c.nome_perfil), ''), c.telefone) nome
             from zap_retornos z join zap_conversas c on c.id = z.conversa_id
            where z.feito_em is null and z.avisado_em is null and z.quando <= now() loop
    if r.quem is not null then
      insert into mencoes (para_id, conversa_id, texto)
      values (r.quem, r.conversa_id, '⏰ Retorno: responder ' || coalesce(r.nome, 'o contato')
              || coalesce(' — ' || nullif(trim(r.nota), ''), ''));
    end if;
    update zap_retornos set avisado_em = now() where id = r.id;
  end loop;
  perform zap_bot_esperas();
  perform zap_triagem_vencidas();
  perform zap_plantao_vencidas();
  return n;
end $$;

-- as portas da Edge Function só abrem para service_role
revoke all on function zap_plantao_pegar(uuid) from public, anon, authenticated;
revoke all on function zap_plantao_aplicar(uuid, text, text, text, boolean, text, text, text) from public, anon, authenticated;
revoke all on function zap_plantao_chamar(uuid) from public, anon, authenticated;
revoke all on function zap_plantao_vencidas() from public, anon, authenticated;
grant execute on function zap_plantao_pegar(uuid), zap_plantao_aplicar(uuid, text, text, text, boolean, text, text, text)
  to service_role;

-- ══ A IA conversa na hora e o motor Managed Agents (F275) ═══════════════════
-- Pedido do Paulo, 25.10.2026: a IA esperava o prazo do plantão e dizia que a
-- equipe responderia depois, também ao cliente novo e a quem não estava em
-- conversa com ninguém. Agora:
--   · conversa "interativa" (sem atendente e sem mensagem da equipe nos
--     últimos zap_plantao_aberta_dias dias) vai à IA na hora, e ela conversa:
--     tira dúvidas do atendimento, colhe o caso novo e oferece a agenda (ação
--     "conversa", além de "lead"); com a equipe na conversa, segue o plantão de
--     antes (espera o prazo e tranquiliza);
--   · as instruções do escritório para a IA (zap_ia_txt_plantao) e para o
--     ✨ Rascunho (zap_ia_txt_rascunho) se editam nas Configurações;
--   · zap_ia_motor = 'agentes' troca a chamada direta pelo Managed Agents: o
--     agente fica cadastrado e versionado no Console da Anthropic (zap_ma_*) e
--     cada conversa tem a sua sessão (zap_conversas.ia_sessao).
-- Nasce DESLIGADO: zap_plantao_aberta_dias = '0' e zap_ia_motor = 'mensagens'.
insert into config_app (chave, valor) values
  ('zap_plantao_aberta_dias','0'), ('zap_ia_txt_plantao',''), ('zap_ia_txt_rascunho',''),
  ('zap_ia_motor','mensagens'), ('zap_ma_agente',''), ('zap_ma_ambiente',''), ('zap_ma_versao','')
  on conflict (chave) do nothing;

-- {id, em, ate}: a sessão do Managed Agents e até onde a conversa já foi entregue a ela
alter table zap_conversas add column if not exists ia_sessao jsonb;

-- a conversa sem atendente e sem a equipe nos últimos N dias conversa com a IA na hora;
-- 15 respostas da IA em 24 h devolvem a conversa ao plantão comum
create or replace function zap_plantao_interativa(p_conversa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with d as (select coalesce(nullif((select valor from config_app where chave = 'zap_plantao_aberta_dias'), ''), '0')::int n)
  select d.n > 0 and c.atendente_id is null
     and not exists (select 1 from zap_mensagens h where h.conversa_id = c.id and h.direcao = 'saida' and not h.por_bot
                       and h.momento > now() - make_interval(days => d.n))
     and (select count(*) from zap_mensagens b where b.conversa_id = c.id and b.bot_ia = 'plantao:resposta'
            and b.momento > now() - interval '24 hours') < 15
    from zap_conversas c, d where c.id = p_conversa
$$;

-- o Managed Agents abre a sessão e lê o histórico: mais folga antes do aviso fixo
create or replace function zap_plantao_chamar(p_msg uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens;
begin
  update zap_mensagens set bot_ia = 'plantao:pedida' where id = p_msg returning * into m;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb)
         || jsonb_build_object('pedido_msg', p_msg, 'pedido_em', now())
   where id = m.conversa_id;
  begin
    perform net.http_post(
      url := (select valor from config_app where chave = 'zap_plantao_url'),
      body := jsonb_build_object('mensagem_id', p_msg),
      headers := '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds := 85000);
  exception when others then null;   -- sem pg_net, a mensagem fixa sai em 90 s
  end;
end $$;

-- a mensagem do cliente entra na espera do plantão, ou vai à IA na hora
create or replace function zap_plantao_gatilho() returns trigger
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_bot boolean;
begin
  if new.direcao <> 'entrada'
     or coalesce((select valor from config_app where chave = 'zap_ia_plantao'), 'nao') <> 'sim' then return new; end if;
  -- o histórico que o celular reenvia na reconexão não é mensagem nova
  if coalesce(new.quando_wa, now()) < now() - interval '10 minutes' then return new; end if;
  select * into c from zap_conversas where id = new.conversa_id;
  if c.automatica or c.sem_ia then return new; end if;
  v_bot := coalesce((select valor from config_app where chave = 'zap_bot_ligado'), 'sim') = 'sim';
  if v_bot and c.bot_ativo and c.atendente_id is null then return new; end if;   -- o menu cuida
  -- escolha do horário oferecido com o robô desligado: lê aqui o que o zap_bot leria
  if c.bot_passo in ('agendar', 'agendar_nome', 'agendar_escolha') or coalesce(c.bot_dados ? 'pedido_em', false) then
    perform zap_bot_ler(new.id);
    return new;
  end if;
  if c.plantao->>'modo' in ('lead', 'conversa') or zap_plantao_interativa(c.id) then
    -- respondida na hora; o áudio espera a transcrição (relógio)
    if new.tipo = 'audio' and trim(coalesce(new.texto, '')) = '' then
      update zap_mensagens set bot_ia = 'plantao:agora' where id = new.id;
    else
      perform zap_plantao_chamar(new.id);
    end if;
  else
    update zap_mensagens set bot_ia = 'plantao:espera' where id = new.id;
  end if;
  return new;
end $$;
create or replace trigger zap_w_plantao_ins after insert on zap_mensagens
  for each row execute function zap_plantao_gatilho();

-- a Edge Function pega a mensagem uma vez só e recebe o que precisa para responder
create or replace function zap_plantao_pegar(p_msg uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; cl clientes; v_adv colaboradores; v_mesmo boolean; v_casos jsonb;
begin
  update zap_mensagens set bot_ia = 'plantao:lendo' where id = p_msg and bot_ia = 'plantao:pedida' returning * into m;
  if not found then return null; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  if c.cliente_id is not null then select * into cl from clientes where id = c.cliente_id; end if;
  -- a etapa do processo só sai para o telefone principal da ficha (a regra do zap_situacao)
  v_mesmo := cl.id is not null and fone_ddd8(c.telefone) is not null and fone_ddd8(c.telefone) = fone_ddd8(cl.telefone);
  if v_mesmo then
    select jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
             'fase', k.fase, 'etapa', zap_etapa_publica(k)) order by k.criado_em)
      into v_casos from casos k
     where k.cliente_id = cl.id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false);
  end if;
  select * into v_adv from colaboradores where id = zap_advogado_da_conversa(c.id);
  return jsonb_build_object(
    'conversa_id', c.id,
    'contato', coalesce(nullif(trim(c.nome_perfil), ''), ''),
    'cliente', case when cl.id is null then null else jsonb_build_object('nome', cl.nome,
                 'mesmo_telefone', v_mesmo, 'casos', coalesce(v_casos, '[]'::jsonb)) end,
    'advogado', v_adv.assinatura_zap,
    'advogados', (select jsonb_agg(assinatura_zap) from zap_advogados()),
    'modo', coalesce(c.plantao->>'modo', ''),
    'respostas', coalesce((c.plantao->>'n')::int, 0),
    'interativa', c.plantao->>'modo' in ('lead', 'conversa') or coalesce(zap_plantao_interativa(c.id), false),
    'horario', zap_no_horario(),
    'agenda', zap_agenda_ligada(),
    'agora', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    'instrucoes', coalesce((select valor from config_app where chave = 'zap_ia_txt_plantao'), ''),
    'motor', coalesce((select valor from config_app where chave = 'zap_ia_motor'), 'mensagens'),
    'ma', jsonb_build_object('agente', (select valor from config_app where chave = 'zap_ma_agente'),
                             'ambiente', (select valor from config_app where chave = 'zap_ma_ambiente'),
                             'versao', (select valor from config_app where chave = 'zap_ma_versao')),
    'sessao', c.ia_sessao,
    'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('direcao', x.direcao, 'por_bot', x.por_bot,
                    'tipo', x.tipo, 'texto', x.texto, 'momento', x.momento) order by x.momento, x.seq), '[]'::jsonb)
                    from (select * from zap_mensagens where conversa_id = c.id and direcao in ('entrada', 'saida')
                          order by momento desc, seq desc limit 60) x));
end $$;

-- o Managed Agents guarda a sessão da conversa e o agente cadastrado
create or replace function zap_plantao_sessao(p_conversa uuid, p_sessao jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set ia_sessao = p_sessao where id = p_conversa;
end $$;
create or replace function zap_plantao_ma_guardar(p_agente text, p_ambiente text, p_versao text) returns void
language sql security definer set search_path = public as $$
  update config_app set valor = coalesce(p_agente, '') where chave = 'zap_ma_agente';
  update config_app set valor = coalesce(p_ambiente, '') where chave = 'zap_ma_ambiente';
  update config_app set valor = coalesce(p_versao, '') where chave = 'zap_ma_versao';
$$;

-- a resposta da IA (ou a falta dela): só vale se a conversa não andou
create or replace function zap_plantao_aplicar(p_msg uuid, p_acao text, p_resposta text, p_advogado text,
  p_urgente boolean, p_assunto text, p_relato text, p_nome text) returns void
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; v_adv uuid; v_acao text := p_acao; v_txt text; v_n integer;
        v_claude uuid := (select id from colaboradores where papel = 'assistente_ia' and ativo order by nome limit 1);
        v_quem text; v_modo text;
begin
  select * into c from zap_conversas where id = (select conversa_id from zap_mensagens where id = p_msg) for update;
  if not found or c.plantao->>'pedido_msg' is distinct from p_msg::text then return; end if;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set plantao = plantao - 'pedido_msg' - 'pedido_em' where id = c.id;
  if v_acao not in ('nada', 'responder', 'lead', 'conversa', 'agendar', 'equipe', 'falhou') then v_acao := 'falhou'; end if;
  update zap_mensagens set bot_ia = 'plantao:' || v_acao where id = p_msg returning * into m;
  -- a conversa andou enquanto a IA lia: a mensagem mais nova, ou a equipe, responde
  if c.automatica or c.sem_ia
     or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'entrada' and x.seq > m.seq)
     or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'saida'
                  and not x.por_bot and x.momento >= m.momento) then
    return;
  end if;
  if v_acao = 'nada' then return; end if;

  -- o advogado: o que a IA indicou, se for um dos advogados; senão, a regra da conversa
  select id into v_adv from zap_advogados()
   where trim(coalesce(p_advogado, '')) <> ''
     and (assinatura_zap = trim(p_advogado) or nome = trim(p_advogado)) limit 1;
  v_adv := coalesce(v_adv, zap_advogado_da_conversa(c.id));
  v_quem := 'a equipe' || case when v_adv is null then '' else ' (responsável: ' || zap_nome_colab(v_adv) || ')' end;

  v_txt := left(trim(coalesce(p_resposta, '')), 1500);
  if v_acao = 'falhou' then
    v_txt := 'Recebemos a sua mensagem. ' || coalesce((select assinatura_zap from colaboradores where id = v_adv) || ' já foi avisado(a)',
                                                      'A equipe do escritório já foi avisada')
             || ' e responderá '
             || case when zap_no_horario() then 'assim que possível.' else 'no próximo dia útil.' end;
  end if;

  if v_acao in ('lead', 'conversa') then
    v_n := coalesce((c.plantao->>'n')::int, 0) + 1;
    v_modo := case when v_acao = 'lead' or c.plantao->>'modo' = 'lead' then 'lead' else 'conversa' end;
    update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb) || jsonb_build_object('modo', v_modo, 'n', v_n)
           || case when coalesce(trim(p_nome), '') <> '' then jsonb_build_object('nome', initcap(trim(p_nome))) else '{}'::jsonb end
           || case when coalesce(trim(p_relato), '') <> '' then jsonb_build_object('relato', left(trim(p_relato), 1500)) else '{}'::jsonb end
     where id = c.id;
    -- ninguém conversa com a IA para sempre: o caso novo vai à agenda na 8ª resposta, a dúvida à equipe na 12ª
    if v_modo = 'lead' and v_n >= 8 then v_acao := 'agendar';
    elsif v_modo = 'conversa' and v_n >= 12 then v_acao := 'equipe'; end if;
  end if;

  if v_txt <> '' then
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia)
    values (c.id, 'saida', true, v_txt, 'fila', 'plantao:resposta');
  end if;
  if v_acao in ('lead', 'conversa') then return; end if;

  -- daqui em diante a conversa é da equipe: o modo termina e o advogado é avisado
  select * into c from zap_conversas where id = c.id;
  update zap_conversas set plantao = plantao - 'modo' - 'n' where id = c.id;
  if coalesce(trim(p_relato), c.plantao->>'relato', '') <> '' then
    perform zap_nota_sistema(c.id, null, 'Relato colhido pela assistente virtual: '
            || coalesce(nullif(trim(p_nome), ''), c.plantao->>'nome', '') || ' · '
            || coalesce(nullif(trim(p_relato), ''), c.plantao->>'relato'));
  end if;
  perform zap_nota_sistema(c.id, null, 'Assistente virtual: '
          || case v_acao when 'falhou' then 'a IA não respondeu; saiu o aviso de recebimento' else 'respondeu' end
          || ' e avisou ' || v_quem || coalesce(' · ' || nullif(trim(p_assunto), ''), ''));
  insert into mencoes (de_id, para_id, conversa_id, texto)
  select v_claude, a.id, c.id,
         case when p_urgente then '⚠ URGENTE · ' else '' end || '💬 '
         || coalesce(nullif(trim(c.nome_perfil), ''), c.telefone, 'O cliente')
         || ' aguarda resposta no WhatsApp' || coalesce(': ' || nullif(trim(p_assunto), ''), '')
         || case when v_adv is null then '' else ' · responsável: ' || zap_nome_colab(v_adv) end
    from colaboradores a
   -- todos os advogados e a recepção são avisados; o responsável vai no texto (pedido do Paulo, 25.10.2026)
   where a.ativo and coalesce(trim(a.assinatura_zap), '') <> ''
     and a.cargo in ('advogado', 'estagiario', 'recepcao')
     and (p_urgente or not exists (select 1 from mencoes x where x.para_id = a.id and x.conversa_id = c.id and x.lida_em is null));
  if v_acao = 'agendar' and zap_agenda_ligada() then
    update zap_conversas set bot_dados = coalesce(bot_dados, '{}'::jsonb)
           || jsonb_build_object('nome', coalesce(nullif(initcap(trim(p_nome)), ''), c.plantao->>'nome', nullif(trim(c.nome_perfil), ''), 'Cliente'))
           || case when coalesce(trim(p_relato), c.plantao->>'relato', '') <> ''
                   then jsonb_build_object('relato', left(coalesce(nullif(trim(p_relato), ''), c.plantao->>'relato'), 1000)) else '{}'::jsonb end
     where id = c.id;
    perform zap_agenda_chamar(c.id, 'oferecer', '{}'::jsonb);
  end if;
end $$;

-- o teste do Managed Agents (zap_plantao com {preparar: true}) abre uma vez e se fecha
insert into config_app (chave, valor) values ('zap_ma_teste', 'nao') on conflict (chave) do nothing;
create or replace function zap_plantao_ma_teste() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update config_app set valor = 'nao' where chave = 'zap_ma_teste' and valor = 'sim';
  if not found then return null; end if;
  return jsonb_build_object(
    'horario', zap_no_horario(), 'agenda', zap_agenda_ligada(),
    'agora', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    'advogados', (select jsonb_agg(assinatura_zap) from zap_advogados()),
    'instrucoes', coalesce((select valor from config_app where chave = 'zap_ia_txt_plantao'), ''),
    'ma', jsonb_build_object('agente', (select valor from config_app where chave = 'zap_ma_agente'),
                             'ambiente', (select valor from config_app where chave = 'zap_ma_ambiente'),
                             'versao', (select valor from config_app where chave = 'zap_ma_versao')));
end $$;
revoke all on function zap_plantao_ma_teste() from public, anon, authenticated;
grant execute on function zap_plantao_ma_teste() to service_role;

revoke all on function zap_plantao_sessao(uuid, jsonb) from public, anon, authenticated;
revoke all on function zap_plantao_ma_guardar(text, text, text) from public, anon, authenticated;
revoke all on function zap_plantao_interativa(uuid) from public, anon, authenticated;
grant execute on function zap_plantao_sessao(uuid, jsonb), zap_plantao_ma_guardar(text, text, text) to service_role;
-- F276 · a IA conversa com este número (pedido do Paulo, 25.10.2026): a conversa marcada no ⋯
-- vai à IA na hora mesmo com mensagem da equipe nos últimos dias e com o modo interativo desligado.
alter table zap_conversas add column if not exists ia_conversa boolean not null default false;

create or replace function zap_plantao_interativa(p_conversa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with d as (select coalesce(nullif((select valor from config_app where chave = 'zap_plantao_aberta_dias'), ''), '0')::int n)
  select c.atendente_id is null
     and (c.ia_conversa or (d.n > 0
          and not exists (select 1 from zap_mensagens h where h.conversa_id = c.id and h.direcao = 'saida' and not h.por_bot
                            and h.momento > now() - make_interval(days => d.n))))
     and (select count(*) from zap_mensagens b where b.conversa_id = c.id and b.bot_ia = 'plantao:resposta'
            and b.momento > now() - interval '24 hours') < 15
    from zap_conversas c, d where c.id = p_conversa
$$;
-- F277 · o agente do Managed Agents marca o atendimento pela agenda do CRM
-- (pedido do Paulo de 25.10.2026). As ferramentas consultar_vagas e
-- marcar_atendimento rodam na Edge Function zap_plantao, que lê aqui o que a
-- agenda precisa e, marcado, confirma ao cliente e deixa a nota à equipe.

-- o que a agenda precisa da conversa: telefone, ficha (001 sem ficha, 002 com) e se está ligada
create or replace function zap_plantao_agenda(p_conversa uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_cli uuid; v_nome text;
begin
  select * into c from zap_conversas where id = p_conversa;
  if not found then return null; end if;
  v_cli := zap_cliente_do_numero(p_conversa);
  if v_cli is not null then select nome into v_nome from clientes where id = v_cli; end if;
  return jsonb_build_object('telefone', c.telefone, 'cliente_id', v_cli, 'nome_ficha', v_nome,
                            'ligada', zap_agenda_ligada());
end $$;

-- marcado pelo agente: a confirmação sai daqui, para não se perder se o turno passar do prazo
create or replace function zap_plantao_marcado(p_conversa uuid, p_rotulo text, p_modalidade text, p_assunto text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia)
  values (p_conversa, 'saida', true,
    'Seu atendimento está marcado para ' || p_rotulo
    || case when p_modalidade = 'remoto' then ', na modalidade remota.'
            else ', no escritório.' end || E'\n\n'
    || 'Tenha em mãos um documento com foto e a senha do Meu INSS (gov.br) atualizada. O atendimento é individual: '
    || 'se outra pessoa da família também precisa, peça um horário para ela.' || E'\n\n'
    || 'Se precisar remarcar, é só escrever aqui.', 'fila', 'plantao:resposta');
  perform zap_nota_sistema(p_conversa, null, '📅 A assistente virtual marcou na agenda: ' || p_rotulo
          || ' · ' || coalesce(nullif(p_modalidade, ''), 'presencial')
          || coalesce(' · ' || nullif(trim(p_assunto), ''), ''));
end $$;

revoke all on function zap_plantao_agenda(uuid) from public, anon, authenticated;
revoke all on function zap_plantao_marcado(uuid, text, text, text) from public, anon, authenticated;
grant execute on function zap_plantao_agenda(uuid), zap_plantao_marcado(uuid, text, text, text) to service_role;

-- quem escreve pode não ser o cliente da ficha (o pai da cliente, o filho do segurado):
-- a IA chama pelo nome de quem escreve, gravado em contato_nome e contato_relacao
create or replace function zap_plantao_pegar(p_msg uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; cl clientes; v_adv colaboradores; v_mesmo boolean; v_casos jsonb;
begin
  update zap_mensagens set bot_ia = 'plantao:lendo' where id = p_msg and bot_ia = 'plantao:pedida' returning * into m;
  if not found then return null; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  if c.cliente_id is not null then select * into cl from clientes where id = c.cliente_id; end if;
  -- a etapa do processo só sai para o telefone principal da ficha (a regra do zap_situacao)
  v_mesmo := cl.id is not null and fone_ddd8(c.telefone) is not null and fone_ddd8(c.telefone) = fone_ddd8(cl.telefone);
  if v_mesmo then
    select jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
             'fase', k.fase, 'etapa', zap_etapa_publica(k)) order by k.criado_em)
      into v_casos from casos k
     where k.cliente_id = cl.id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false);
  end if;
  select * into v_adv from colaboradores where id = zap_advogado_da_conversa(c.id);
  return jsonb_build_object(
    'conversa_id', c.id,
    'contato', coalesce(nullif(trim(c.contato_nome), ''), nullif(trim(c.nome_perfil), ''), ''),
    'relacao', nullif(trim(c.contato_relacao), ''),
    'cliente', case when cl.id is null then null else jsonb_build_object('nome', cl.nome,
                 'mesmo_telefone', v_mesmo, 'casos', coalesce(v_casos, '[]'::jsonb)) end,
    'advogado', v_adv.assinatura_zap,
    'advogados', (select jsonb_agg(assinatura_zap) from zap_advogados()),
    'modo', coalesce(c.plantao->>'modo', ''),
    'respostas', coalesce((c.plantao->>'n')::int, 0),
    'interativa', c.plantao->>'modo' in ('lead', 'conversa') or coalesce(zap_plantao_interativa(c.id), false),
    'horario', zap_no_horario(),
    'agenda', zap_agenda_ligada(),
    'agora', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    'instrucoes', coalesce((select valor from config_app where chave = 'zap_ia_txt_plantao'), ''),
    'motor', coalesce((select valor from config_app where chave = 'zap_ia_motor'), 'mensagens'),
    'ma', jsonb_build_object('agente', (select valor from config_app where chave = 'zap_ma_agente'),
                             'ambiente', (select valor from config_app where chave = 'zap_ma_ambiente'),
                             'versao', (select valor from config_app where chave = 'zap_ma_versao')),
    'sessao', c.ia_sessao,
    'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('direcao', x.direcao, 'por_bot', x.por_bot,
                    'tipo', x.tipo, 'texto', x.texto, 'momento', x.momento) order by x.momento, x.seq), '[]'::jsonb)
                    from (select * from zap_mensagens where conversa_id = c.id and direcao in ('entrada', 'saida')
                          order by momento desc, seq desc limit 60) x));
end $$;

-- F279 · encerrar o atendimento recomeça a IA (pedido do Paulo de 25.10.2026)
--   O cliente que volta a escrever depois do encerramento é recebido como conversa nova:
--   a sessão do Managed Agents e o modo do plantão saem da conversa, e a IA só lê as
--   mensagens desde o último encerramento.

create or replace function zap_atendimento_ciclo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if tg_op = 'INSERT' or (old.status = 'resolvida' and new.status <> 'resolvida') then
    insert into zap_atendimentos (conversa_id) values (new.id) returning id into v;
    update zap_conversas set atendimento_id = v where id = new.id;
  elsif new.status = 'resolvida' and old.status <> 'resolvida' then
    update zap_atendimentos set encerrado_em = coalesce(encerrado_em, now())
     where id = new.atendimento_id;
    -- encerrado, a IA recomeça: sessão nova e sem o modo da conversa anterior (F279)
    update zap_conversas set ia_sessao = null, plantao = plantao - 'modo' - 'n' - 'nome' where id = new.id;
  end if;
  return null;
end $$;

create or replace function zap_plantao_pegar(p_msg uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; cl clientes; v_adv colaboradores; v_mesmo boolean; v_casos jsonb;
begin
  update zap_mensagens set bot_ia = 'plantao:lendo' where id = p_msg and bot_ia = 'plantao:pedida' returning * into m;
  if not found then return null; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  if c.cliente_id is not null then select * into cl from clientes where id = c.cliente_id; end if;
  -- a etapa do processo só sai para o telefone principal da ficha (a regra do zap_situacao)
  v_mesmo := cl.id is not null and fone_ddd8(c.telefone) is not null and fone_ddd8(c.telefone) = fone_ddd8(cl.telefone);
  if v_mesmo then
    select jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
             'fase', k.fase, 'etapa', zap_etapa_publica(k)) order by k.criado_em)
      into v_casos from casos k
     where k.cliente_id = cl.id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false);
  end if;
  select * into v_adv from colaboradores where id = zap_advogado_da_conversa(c.id);
  return jsonb_build_object(
    'conversa_id', c.id,
    'contato', coalesce(nullif(trim(c.contato_nome), ''), nullif(trim(c.nome_perfil), ''), ''),
    'relacao', nullif(trim(c.contato_relacao), ''),
    'cliente', case when cl.id is null then null else jsonb_build_object('nome', cl.nome,
                 'mesmo_telefone', v_mesmo, 'casos', coalesce(v_casos, '[]'::jsonb)) end,
    'advogado', v_adv.assinatura_zap,
    'advogados', (select jsonb_agg(assinatura_zap) from zap_advogados()),
    'modo', coalesce(c.plantao->>'modo', ''),
    'respostas', coalesce((c.plantao->>'n')::int, 0),
    'interativa', c.plantao->>'modo' in ('lead', 'conversa') or coalesce(zap_plantao_interativa(c.id), false),
    'horario', zap_no_horario(),
    'agenda', zap_agenda_ligada(),
    'agora', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    'instrucoes', coalesce((select valor from config_app where chave = 'zap_ia_txt_plantao'), ''),
    'motor', coalesce((select valor from config_app where chave = 'zap_ia_motor'), 'mensagens'),
    'ma', jsonb_build_object('agente', (select valor from config_app where chave = 'zap_ma_agente'),
                             'ambiente', (select valor from config_app where chave = 'zap_ma_ambiente'),
                             'versao', (select valor from config_app where chave = 'zap_ma_versao')),
    'sessao', c.ia_sessao,
    'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('direcao', x.direcao, 'por_bot', x.por_bot,
                    'tipo', x.tipo, 'texto', x.texto, 'momento', x.momento) order by x.momento, x.seq), '[]'::jsonb)
                    from (select * from zap_mensagens where conversa_id = c.id and direcao in ('entrada', 'saida')
                            and momento > coalesce((select max(a.encerrado_em) from zap_atendimentos a
                                                     where a.conversa_id = c.id and a.encerrado_em < m.momento), '-infinity')
                          order by momento desc, seq desc limit 60) x));
end $$;
-- F280 · quem escreve por outra pessoa da ficha (contato_relacao) marca o primeiro atendimento (001)
-- em nome próprio, e não o 002 da ficha (25.10.2026).
-- shortcut: o parente que marca para o próprio cliente da ficha também cai no 001; a equipe ajusta na agenda.
create or replace function public.zap_plantao_agenda(p_conversa uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare c zap_conversas; v_cli uuid; v_nome text;
begin
  select * into c from zap_conversas where id = p_conversa;
  if not found then return null; end if;
  if c.contato_relacao is null then v_cli := zap_cliente_do_numero(p_conversa); end if;
  if v_cli is not null then select nome into v_nome from clientes where id = v_cli; end if;
  return jsonb_build_object('telefone', c.telefone, 'cliente_id', v_cli, 'nome_ficha', v_nome,
                            'ligada', zap_agenda_ligada());
end $function$;

-- a senha do gov.br só no assunto do INSS (o Dr. Marcos atende os demais), e o lembrete do atendimento
-- individual fecha a mensagem (pedido do Paulo, 25.10.2026)
create or replace function public.zap_plantao_marcado(p_conversa uuid, p_rotulo text, p_modalidade text, p_assunto text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia)
  values (p_conversa, 'saida', true,
    'Seu atendimento está marcado para ' || p_rotulo
    || case when p_modalidade = 'remoto' then ', na modalidade remota.' else ', no escritório.' end || E'\n\n'
    || case when p_rotulo ilike '%Dr. Marcos%' then 'Tenha em mãos um documento com foto.'
            else 'Tenha em mãos um documento com foto e a senha do Meu INSS (gov.br) atualizada.' end || E'\n\n'
    || 'Se precisar remarcar, é só escrever aqui.' || E'\n\n'
    || 'Lembramos que o atendimento é individual: se outra pessoa da família também precisa, peça um horário para ela.',
    'fila', 'plantao:resposta');
  perform zap_nota_sistema(p_conversa, null, '📅 A assistente virtual marcou na agenda: ' || p_rotulo
          || ' · ' || coalesce(nullif(p_modalidade, ''), 'presencial')
          || coalesce(' · ' || nullif(trim(p_assunto), ''), ''));
end $function$;

-- ═══ F282 · cadastro em "Primeira letra maiúscula" (crm/fase2/migracoes/f282_caixa_do_cadastro.sql) ═══
-- F282 · o cadastro em "Primeira letra maiúscula" (pedido do Paulo de 26.10.2026).
-- O dossiê (extensão), o PDF do CNIS (F29), o PAT e o To Do gravam nome, nome da mãe
-- e endereço em CAIXA ALTA. O gatilho converte na gravação, venha de onde vier, e só
-- o texto que está todo em maiúsculas: o que foi digitado à mão não muda.
-- Preposições e artigos ficam minúsculos (menos na primeira palavra); siglas, UF
-- depois de "/" ou " - " e algarismos romanos ficam maiúsculos. uf e rg_orgao não passam.

create or replace function caixa_do_cadastro(t text) returns text
language plpgsql immutable as $$
declare
  miudas text[] := array['de','da','do','das','dos','e','em','na','no','nas','nos','com'];
  siglas text[] := array['CEP','CPF','NIT','PIS','INSS','CNPJ','CTPS','RG','SSP','COHAB','CDHU','BNH','ME','EPP',
                         'II','III','IV','VI','VII','VIII','IX','XI','XII','XIII','XIV','XV','XX','XXI','XXII','XXIII'];
  ufs text[] := array['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI',
                      'RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  w text; ant text := ''; r text[] := '{}'; i int := 0; uf text;
begin
  if t is null or t !~ '[A-Za-zÀ-ÿ]' or t <> upper(t) then return t; end if;
  foreach w in array regexp_split_to_array(btrim(regexp_replace(t, '\s+', ' ', 'g')), ' ') loop
    i := i + 1;
    if regexp_replace(w, '[[:punct:]]', '', 'g') = any(siglas)
       or (ant = '-' and regexp_replace(w, '[[:punct:]]', '', 'g') = any(ufs)) then
      null;                                            -- fica como veio
    elsif i > 1 and lower(w) = any(miudas) then
      w := lower(w);
    else
      w := initcap(lower(w));
      uf := substring(w from '/([A-Za-z]{2})[[:punct:]]*$');
      if upper(uf) = any(ufs) then w := regexp_replace(w, '/' || uf, '/' || upper(uf)); end if;
    end if;
    r := r || w; ant := w;
  end loop;
  return array_to_string(r, ' ');
end $$;

create or replace function clientes_caixa() returns trigger language plpgsql as $$
begin
  new.nome        := caixa_do_cadastro(new.nome);
  new.nome_mae    := caixa_do_cadastro(new.nome_mae);
  new.profissao   := caixa_do_cadastro(new.profissao);
  new.logradouro  := caixa_do_cadastro(new.logradouro);
  new.complemento := caixa_do_cadastro(new.complemento);
  new.bairro      := caixa_do_cadastro(new.bairro);
  new.cidade      := caixa_do_cadastro(new.cidade);
  new.endereco    := caixa_do_cadastro(new.endereco);
  new.uf          := upper(new.uf);
  return new;
end $$;

drop trigger if exists clientes_caixa on clientes;
create trigger clientes_caixa before insert or update of nome, nome_mae, profissao, logradouro, complemento, bairro, cidade, endereco, uf
  on clientes for each row execute function clientes_caixa();

-- os já gravados: o valor vai convertido, porque o a_sem_mudanca (suppress_redundant_updates_trigger,
-- que roda antes) descarta o "set x = x" sem chegar ao clientes_caixa
update clientes set nome = caixa_do_cadastro(nome), nome_mae = caixa_do_cadastro(nome_mae),
                    logradouro = caixa_do_cadastro(logradouro), complemento = caixa_do_cadastro(complemento),
                    bairro = caixa_do_cadastro(bairro), cidade = caixa_do_cadastro(cidade), endereco = caixa_do_cadastro(endereco)
 where (nome ~ '[A-Za-zÀ-ÿ]' and nome = upper(nome))
    or (nome_mae ~ '[A-Za-zÀ-ÿ]' and nome_mae = upper(nome_mae))
    or (logradouro ~ '[A-Za-zÀ-ÿ]' and logradouro = upper(logradouro))
    or (complemento ~ '[A-Za-zÀ-ÿ]' and complemento = upper(complemento))
    or (bairro ~ '[A-Za-zÀ-ÿ]' and bairro = upper(bairro))
    or (cidade ~ '[A-Za-zÀ-ÿ]' and cidade = upper(cidade))
    or (endereco ~ '[A-Za-zÀ-ÿ]' and endereco = upper(endereco));


-- ══ O histórico antigo pedido ao celular (F286): cópia de migracoes/f286_historico_celular.sql ══
-- ══ F286 · o histórico antigo pedido ao celular (pedido do Paulo, 26.10.2026) ══
-- O WhatsApp entrega o histórico uma vez, ao ler o QR, e a ponte guarda só o
-- de quem já é cliente. Quem virou cliente depois (ou cuja conversa se perdeu
-- na importação) ficava só com as mensagens novas. Agora a conversa guarda um
-- pedido (historico_pedido): nasce pedido na conversa de cliente, e o ⋯ da
-- conversa pede de novo. A ponte lê os pedidos, pede ao celular as mensagens
-- anteriores à mais antiga que o CRM tem e grava historico_feito/resultado.

alter table zap_conversas
  add column if not exists historico_pedido timestamptz,
  add column if not exists historico_feito timestamptz,
  add column if not exists historico_resultado text;

create index if not exists zap_conversas_historico_fila on zap_conversas (historico_pedido)
  where historico_pedido is not null and historico_feito is null;

create or replace function zap_historico_ao_nascer() returns trigger
language plpgsql as $$
begin
  if new.cliente_id is not null and new.historico_pedido is null then new.historico_pedido := now(); end if;
  return new;
end $$;
create or replace trigger zap_historico_nasce before insert on zap_conversas
  for each row execute function zap_historico_ao_nascer();

-- A mensagem mais antiga que todas as da conversa é histórico, e não novidade:
-- não mexe na prévia, no não-lidas, no status nem no robô.
create or replace function zap_eh_historico(m zap_mensagens) returns boolean
language sql stable as $$
  select m.quando_wa is not null and m.quando_wa < (select min(x.quando_wa) from zap_mensagens x
                                                     where x.conversa_id = m.conversa_id and x.id <> m.id
                                                       and x.direcao <> 'interna')
$$;

create or replace function zap_toque() returns trigger
language plpgsql as $$
declare volta boolean;
begin
  -- nota interna não mexe na prévia nem no não-lidas: a lista mostra a
  -- conversa com o CLIENTE, e não o bilhete que a equipe deixou
  if new.direcao = 'interna' then return new; end if;
  -- F286: o histórico antigo pedido ao celular não é mensagem nova
  if zap_eh_historico(new) then return new; end if;
  select new.direcao = 'entrada' and c.status = 'resolvida' and not c.automatica
         and coalesce(a.encerrado_em, '-infinity') < now()
             - make_interval(mins => coalesce((select valor from config_app where chave='zap_volta_min'),'60')::int)
    into volta
    from zap_conversas c left join zap_atendimentos a on a.id = c.atendimento_id
   where c.id = new.conversa_id;
  update zap_conversas set
    ultima_em    = coalesce(new.quando_wa, new.criado_em, now()),
    ultimo_texto = left(coalesce(nullif(trim(new.texto),''), '['||new.tipo||']'), 200),
    nao_lidas    = case when new.direcao='entrada' then nao_lidas + 1 else nao_lidas end,
    -- cliente que volta a escrever reabre a conversa: "resolvida" era a
    -- opinião do escritório, e ele acabou de discordar
    status       = case when new.direcao='entrada' and status='resolvida'
                        then 'aberta' else status end,
    -- e o assunto novo começa pelo robô (F273)
    atendente_id = case when volta then null else atendente_id end,
    setor        = case when volta then null else setor end,
    setor_id     = case when volta then null else setor_id end,
    bot_ativo    = case when volta then true else bot_ativo end,
    bot_passo    = case when volta then null else bot_passo end,
    bot_desde    = case when volta then null else bot_desde end,
    bot_erros    = case when volta then 0 else bot_erros end,
    bot_dados    = case when volta then null else bot_dados end
  where id = new.conversa_id;
  return new;
end $$;

-- o robô do menu também não responde ao histórico (a linha entra no corpo que já está no banco)
do $$
declare d text := pg_get_functiondef('zap_bot()'::regprocedure);
begin
  if position('zap_eh_historico' in d) = 0 then
    execute replace(d, $a$if new.direcao <> 'entrada' then return new; end if;$a$,
      $a$if new.direcao <> 'entrada' or zap_eh_historico(new) then return new; end if;$a$);
  end if;
end $$;

-- ══ O nome próprio do caso (F308): cópia de migracoes/f308_apelido_caso.sql ══
-- F308 · o nome próprio do caso (pedido do Paulo, 30.10.2026): na janela que pede a escolha do caso,
-- o ✎ grava aqui o nome que separa dois casos da mesma espécie ("Acidentária do joelho").
-- Vazio, a janela usa o título da espécie. O To Do não escreve nesta coluna.
alter table casos add column if not exists apelido text;

-- ══ Nenhuma função sem login (F312): cópia de migracoes/f312_anon_sem_funcoes.sql ══
-- F312 · nenhuma função do banco sem login (teste integral 11.88, defeito DAD-01, 31.10.2026).
-- O Postgres dá EXECUTE a todos (PUBLIC) em toda função nova, e o Supabase dá também à chave
-- anônima; as 48 funções SECURITY DEFINER do public podiam ser chamadas pela chave publicável,
-- que está no site, sem login (zap_buscar lia o texto do WhatsApp; zap_ligacao gravava saída).
-- Fica a chave anônima só nas duas portas do SMBot, que conferem o token da integração
-- (INTEGRACAO-SMBOT.md). O navegador entra logado (authenticated) e segue como antes; a ponte,
-- o plantão e o cron usam service_role ou o dono das funções, que não dependem deste grant.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef
             and p.proname not in ('smbot_contato', 'smbot_entrada')
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated, service_role', f.sig);
  end loop;
end $$;

-- Função criada daqui em diante nasce sem EXECUTE para PUBLIC e anon; a que precisar de anon
-- (nova porta como a do SMBot) recebe o grant explícito na própria migração.
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;
alter default privileges for role postgres in schema public grant execute on functions to authenticated, service_role;

-- F332 · mensagem apagada ou editada no WhatsApp e mensagem favorita
-- O cliente que apaga ou edita a mensagem manda um aviso (protocolMessage) que a
-- ponte descartava. Agora a linha guarda quando foi apagada ou editada e o texto de
-- antes, que fica para a equipe: o que o cliente escreveu continua registrado.
alter table zap_mensagens add column if not exists apagada_em timestamptz;
alter table zap_mensagens add column if not exists editada_em timestamptz;
alter table zap_mensagens add column if not exists texto_antes text;
-- a estrela do WhatsApp: a mensagem que a equipe quer achar de novo
alter table zap_mensagens add column if not exists favorita_em timestamptz;
alter table zap_mensagens add column if not exists favorita_por uuid references colaboradores(id) on delete set null;
create index if not exists zap_msg_favorita on zap_mensagens (conversa_id) where favorita_em is not null;
-- F335 · A NOTIFICAÇÃO DO WHATSAPP NO CELULAR (Web Push, pedido do Paulo de 31.10.2026)
-- Cada aparelho que liga "Avisar neste aparelho" grava a inscrição do navegador.
-- A mensagem nova do cliente chama a Edge Function zap_push, que avisa o atendente
-- da conversa ou, sem atendente, todos os inscritos (a mesma regra do aviso sonoro).
create table if not exists push_inscricoes (
  id uuid primary key default gen_random_uuid(),
  colaborador_id uuid not null references colaboradores(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  aparelho text,
  criada_em timestamptz not null default now(),
  ok_em timestamptz
);
alter table push_inscricoes enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'push_inscricoes' and policyname = 'push_minhas') then
    create policy push_minhas on push_inscricoes for all
      using (colaborador_id = (select id from colaboradores where auth_id = auth.uid()))
      with check (colaborador_id = (select id from colaboradores where auth_id = auth.uid()));
  end if;
end $$;

-- a chave privada do VAPID: sem política, só a service_role lê (a função a cria no 1º uso)
create table if not exists push_chave (id int primary key default 1 check (id = 1), publica text not null, privada text not null);
alter table push_chave enable row level security;

alter table zap_mensagens add column if not exists push_em timestamptz;

insert into config_app (chave, valor) values
  ('zap_push_url', 'https://bhdyatqaebpzufridwkh.supabase.co/functions/v1/zap_push')
on conflict (chave) do nothing;

create or replace function zap_push_gatilho() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.direcao <> 'entrada' then return new; end if;
  -- o histórico que o celular reenvia na reconexão não é mensagem nova
  if coalesce(new.quando_wa, now()) < now() - interval '10 minutes' then return new; end if;
  if not exists (select 1 from push_inscricoes) then return new; end if;
  begin
    perform net.http_post(
      url := (select valor from config_app where chave = 'zap_push_url'),
      body := jsonb_build_object('mensagem_id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds := 20000);
  exception when others then null;   -- sem pg_net não há aviso, e a mensagem entra igual
  end;
  return new;
end $$;
revoke execute on function zap_push_gatilho() from public, anon, authenticated;
-- depois do filtro de mensagem automática (zap_v_filtro_ins), que marca a conversa
create or replace trigger zap_x_push_ins after insert on zap_mensagens
  for each row execute function zap_push_gatilho();

-- F340 · a foto do WhatsApp é de quem fala, e não do cliente representado.
-- O número cuja conversa tem contato_nome (outra pessoa escreve pelo cliente)
-- não dá foto à ficha: a foto fica apenas na conversa (zap_conversas.foto_url).
create or replace function public.zap_fone_de_outro(p_cliente uuid, p_tel text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from zap_conversas z
    where z.cliente_id = p_cliente and z.contato_nome is not null
      and length(regexp_replace(coalesce(p_tel,''),'\D','','g')) >= 8
      and right(regexp_replace(z.telefone,'\D','','g'),8) = right(regexp_replace(p_tel,'\D','','g'),8));
$$;
revoke execute on function public.zap_fone_de_outro(uuid, text) from public, anon;

create or replace function public.clientes_foto_de_quem_fala() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.foto_url is not null and zap_fone_de_outro(new.id, new.telefone) then new.foto_url := null; end if;
  return new;
end $$;
drop trigger if exists clientes_foto_de_quem_fala on clientes;
create trigger clientes_foto_de_quem_fala before insert or update of foto_url, telefone on clientes
  for each row execute function clientes_foto_de_quem_fala();

-- marcou na conversa que outra pessoa escreve: a foto sai da ficha
create or replace function public.zap_contato_tira_foto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.contato_nome is not null and new.cliente_id is not null then
    update clientes set foto_url = null
      where id = new.cliente_id and foto_url is not null and zap_fone_de_outro(id, telefone);
  end if;
  return new;
end $$;
drop trigger if exists zap_contato_tira_foto on zap_conversas;
create trigger zap_contato_tira_foto after insert or update of contato_nome, cliente_id on zap_conversas
  for each row execute function zap_contato_tira_foto();

update clientes c set foto_url = null where foto_url is not null and zap_fone_de_outro(c.id, c.telefone);

-- F343 · apagar para todos e editar a mensagem enviada pelo CRM
-- O CRM não fala com o WhatsApp: grava o pedido na linha e a ponte o cumpre.
-- alterar = {acao: 'apagar'|'editar', texto, status: 'fila'|'feita'|'erro', erro, por, em}
alter table zap_mensagens add column if not exists alterar jsonb;
create index if not exists zap_msg_alterar_fila on zap_mensagens (id) where (alterar->>'status') = 'fila';
-- F368 · gestor do WhatsApp sem ser administrador do CRM (pedido do Paulo de 02.11.2026):
-- vê e transfere todas as conversas, como o administrador, sem as Configurações do CRM
alter table colaboradores add column if not exists gestor_zap boolean not null default false;
create or replace function public.zap_gestor() returns boolean
  language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from colaboradores where auth_id = auth.uid()
                and (papel in ('admin','assistente_ia') or gestor_zap));
$$;
-- F422i · quem escreve por outra pessoa marca como 001, mas o atendimento já marcado se acha pela ficha do número
CREATE OR REPLACE FUNCTION public.zap_plantao_agenda(p_conversa uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare c zap_conversas; v_num uuid; v_cli uuid; v_nome text;
begin
  select * into c from zap_conversas where id = p_conversa;
  if not found then return null; end if;
  v_num := zap_cliente_do_numero(p_conversa);
  if c.contato_relacao is null then v_cli := v_num; end if;
  if v_cli is not null then select nome into v_nome from clientes where id = v_cli; end if;
  return jsonb_build_object('telefone', c.telefone, 'cliente_id', v_cli, 'cliente_numero', v_num, 'nome_ficha', v_nome,
                            'ligada', zap_agenda_ligada() or (coalesce(zap_conf_remarcando(c), false) and zap_conf_ia_remarca()));
end $function$;
-- F422j · "agendar", e não "marcar", nos textos ao cliente (pedido do Paulo de 07.11.2026)
do $$
declare f text; d text;
begin
  foreach f in array array['zap_agenda_falhou','zap_agenda_marcado','zap_plantao_marcado','zap_bot_ler'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = f and p.pronamespace = 'public'::regnamespace;
    d := replace(d, 'para marcar com você', 'para agendar com você');
    d := replace(d, 'não consegui marcar pela agenda', 'não consegui agendar pela agenda');
    d := replace(d, 'marcar horário na agenda', 'agendar horário na agenda');
    d := replace(d, 'atendimento está marcado para', 'atendimento está agendado para');
    d := replace(d, 'já posso marcar o seu primeiro atendimento', 'já posso agendar o seu primeiro atendimento');
    execute d;
  end loop;
end $$;
update zap_bot_passos set texto = replace(texto, 'Para marcar o horário', 'Para agendar o horário') where chave = 'agendar_nome';
-- F478 · a busca do histórico no celular traz também as mensagens mais novas que faltam no CRM
-- (a que a ponte não abriu). A ponte as grava com bot_ia = 'celular'; passados 10 minutos da
-- mensagem, ela é histórico: não reabre a conversa nem chama robô, IA, aviso ou mensagem do Offline.
create or replace function zap_eh_historico(m zap_mensagens) returns boolean
language sql stable as $$
  select m.quando_wa is not null and (
    m.quando_wa < (select min(x.quando_wa) from zap_mensagens x
                    where x.conversa_id = m.conversa_id and x.id <> m.id
                      and x.direcao <> 'interna')
    or (m.bot_ia = 'celular' and m.quando_wa < now() - interval '10 minutes'))
$$;
