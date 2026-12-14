-- F1258 · Indicar à IA com travas contra erro (pedido do Paulo, 14.12.2026)
-- (1) pergunta pronta: quando o plantão passa a conversa à equipe sem responder (F893), zap_conversas.aguarda_indicar
--     guarda {tipo, pergunta, caso_id, msg_id, em, assunto}; a primeira mensagem de saída com autor limpa;
--     a nota do sistema deixa de dizer "respondeu" quando nada saiu ao cliente;
-- (5) fato aprendido: a anotação do Indicar (origem 'indicar') vale até andamentos.vale_ate, ou, com validade
--     'situacao', até chegar andamento de portal mais novo no caso; a leitura da IA tira os vencidos;
-- três chaves novas em config_app, com os interruptores nas Configurações do WhatsApp.
-- Nada é apagado. O check de origem, a nota do zap_plantao_aplicar e as leituras da IA ficam em f999z_f1258_leitura.sql,
-- que roda depois de f662, f678b, f838 e f999z_f1204 também no banco de teste montado do zero (ordem alfabética).

alter table public.zap_conversas add column if not exists aguarda_indicar jsonb;
alter table public.andamentos add column if not exists validade text;
alter table public.andamentos add column if not exists vale_ate timestamptz;
alter table public.andamentos drop constraint if exists andamentos_validade_check;
alter table public.andamentos add constraint andamentos_validade_check check (validade is null or validade in ('data', 'situacao', '30d'));

-- (1) a pergunta pronta, gravada pelo zap_plantao logo depois do zap_plantao_aplicar
create or replace function public.zap_aguarda_indicar(p_msg uuid, p_dados jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; v_caso uuid; v_tipo text := coalesce(p_dados->>'tipo', 'outro');
begin
  select * into m from zap_mensagens where id = p_msg;
  if not found or m.bot_ia is distinct from 'plantao:equipe' then return false; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  -- as mesmas saídas cedo do zap_plantao_aplicar (que grava o bot_ia antes delas), e resposta depois da mensagem (da equipe,
  -- do celular ou do plantão; o aviso automático de fora do horário não conta): a pergunta ficaria pendurada
  if c.automatica or c.sem_ia
     or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'entrada' and x.seq > m.seq)
     or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'saida' and x.momento >= m.momento
                  and (x.autor_id is not null or not x.por_bot or x.bot_ia like 'plantao:%')) then
    return false;
  end if;
  if v_tipo not in ('data_ato', 'situacao', 'documento', 'pagamento', 'outro') then v_tipo := 'outro'; end if;
  -- o caso: o único aberto do cliente, ou o que casa com o benefício que o modelo citou
  select (array_agg(k.id order by k.criado_em desc))[1] into v_caso from casos k
   where k.cliente_id = c.cliente_id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false)
  having count(*) = 1;
  if v_caso is null and coalesce(trim(p_dados->>'caso'), '') <> '' then
    select (array_agg(k.id))[1] into v_caso from casos k
     where k.cliente_id = c.cliente_id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false)
       and (coalesce(k.beneficio, '') <> '' and (p_dados->>'caso') ilike '%' || k.beneficio || '%'
            or coalesce(k.titulo, '') <> '' and (p_dados->>'caso') ilike '%' || k.titulo || '%')
    having count(*) = 1;
  end if;
  update zap_conversas set aguarda_indicar = jsonb_build_object(
      'tipo', v_tipo,
      'pergunta', left(coalesce(nullif(trim(p_dados->>'pergunta'), ''), nullif(trim(p_dados->>'assunto'), ''), 'O cliente aguarda resposta'), 200),
      'caso_id', v_caso, 'msg_id', p_msg, 'em', now(), 'assunto', left(coalesce(p_dados->>'assunto', ''), 200))
   where id = c.id;
  return true;
end $$;
revoke all on function public.zap_aguarda_indicar(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.zap_aguarda_indicar(uuid, jsonb) to service_role;

-- a primeira mensagem de saída escrita por alguém da equipe (ou o Indicar, que leva o autor) ou respondida pelo plantão
-- tira a pergunta pendurada
create or replace function public.zap_limpa_aguarda_indicar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update zap_conversas set aguarda_indicar = null where id = new.conversa_id and aguarda_indicar is not null;
  return null;
end $$;
drop trigger if exists zap_u_indicar_ins on public.zap_mensagens;
create trigger zap_u_indicar_ins after insert on public.zap_mensagens
  for each row when (new.direcao = 'saida' and (new.autor_id is not null or new.bot_ia like 'plantao:%')) execute function public.zap_limpa_aguarda_indicar();

-- (5) a leitura da IA tira o fato vencido: vale_ate passado, ou validade 'situacao' com andamento de portal mais novo
-- p_em: o instante da leitura (a releitura de um momento passado, zap_fatos_conversa p_ate, vê o que valia então)
create or replace function public.andamento_vigente(a public.andamentos, p_em timestamptz default now()) returns boolean
language sql stable set search_path = public as $$
  select (a.vale_ate is null or a.vale_ate > p_em)
     and not (a.validade = 'situacao' and exists (
           select 1 from andamentos p where p.caso_id = a.caso_id and p.criado_em > a.criado_em and p.criado_em <= p_em
              and not coalesce(p.excluir, false)
              and p.origem not in ('app','todo','mcp','whatsapp','zap_resumo','zap_promessa','indicar','dou')));
$$;

-- as chaves (padrão: pergunta pronta e fato aprendido desligados até validar; conferência ligada)
insert into public.config_app (chave, valor) values
  ('zap_ia_pergunta_pronta', 'nao'), ('zap_indicar_conferencia', 'nao'), ('zap_fato_aprendido', 'nao')
on conflict (chave) do nothing;
