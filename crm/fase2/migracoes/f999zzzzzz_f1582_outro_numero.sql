-- F1582: a mensagem que não chegou (erro, sem entrega) ou ainda agendada vai a outro número do mesmo cliente, e esse número
-- substitui o antigo na ficha. Nada é apagado do histórico: a que falhou fica na conversa antiga, e as agendadas mudam de conversa.
-- Roda com a permissão de quem chama (RLS). O retorno traz o que o Desfazer precisa.
create or replace function public.zap_outro_numero(p_msg uuid, p_telefone text, p_mesmo_de_outro boolean default false)
returns jsonb language plpgsql security invoker set search_path to 'public' as $$
declare
  m zap_mensagens; c zap_conversas; cl clientes; v_dig text; v_tel text; v_velha text; v_nova text; v_conv uuid; v_dono text;
  v_lista jsonb; v_fim jsonb; v_copia uuid; v_ids uuid[]; v_principal boolean;
begin
  perform public.exigir_colaborador_ativo();
  v_dig := regexp_replace(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), '^(55|0)(?=[1-9][0-9]{9,10}$)', '');
  if v_dig !~ '^[1-9][0-9]{9,10}$' then raise exception 'Número inválido: escreva o DDD e o telefone'; end if;
  v_tel := '55' || v_dig;
  v_nova := fone_chave(v_tel);

  select * into m from zap_mensagens where id = p_msg for update;
  if m.id is null or m.direcao <> 'saida' or m.status not in ('erro', 'agendada', 'enviada') then
    raise exception 'Esta mensagem já foi entregue ou não existe mais'; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  select * into cl from clientes where id = c.cliente_id for update;
  if cl.id is null then raise exception 'A conversa não está ligada a uma ficha de cliente'; end if;
  v_velha := fone_chave(c.telefone);
  if v_nova = v_velha then raise exception 'É o mesmo número desta conversa'; end if;

  -- o número já é de outra pessoa: a tela pergunta antes (mãe e filho podem usar o mesmo telefone)
  select x.nome into v_dono from clientes x where x.id <> cl.id and (fone_chave(x.telefone) = v_nova
      or exists (select 1 from zap_conversas z where z.chave = v_nova and z.cliente_id = x.id)) limit 1;
  if v_dono is not null and not p_mesmo_de_outro then return jsonb_build_object('outro', v_dono); end if;

  -- a ficha: o número novo entra no lugar do antigo; se já estava em "Outros números", o antigo sai e ele assume
  v_lista := case when jsonb_typeof(cl.telefones) = 'array' and jsonb_array_length(cl.telefones) > 0 then cl.telefones
                  when jsonb_typeof(cl.campos -> 'telefones') = 'array' and jsonb_array_length(cl.campos -> 'telefones') > 0 then cl.campos -> 'telefones'
                  when cl.telefone is not null then jsonb_build_array(jsonb_build_object('numero', cl.telefone, 'obs', 'principal', 'zap', true))
                  else '[]'::jsonb end;
  v_principal := cl.telefone is null or fone_chave(cl.telefone) = v_velha;
  if exists (select 1 from jsonb_array_elements(v_lista) t where fone_chave(t ->> 'numero') = v_nova) then
    select coalesce(jsonb_agg(case when v_principal then t || jsonb_build_object('zap', fone_chave(t ->> 'numero') = v_nova) else t end order by i), '[]')
      into v_fim from jsonb_array_elements(v_lista) with ordinality as x(t, i) where fone_chave(t ->> 'numero') is distinct from v_velha;
  elsif exists (select 1 from jsonb_array_elements(v_lista) t where fone_chave(t ->> 'numero') = v_velha) then
    select jsonb_agg(case when fone_chave(t ->> 'numero') = v_velha then t || jsonb_build_object('numero', v_dig) else t end order by i)
      into v_fim from jsonb_array_elements(v_lista) with ordinality as x(t, i);
  else
    v_fim := v_lista || jsonb_build_array(jsonb_build_object('numero', v_dig, 'obs', '', 'zap', v_principal));
  end if;
  update clientes set telefones = v_fim, telefone = case when v_principal then v_dig else telefone end where id = cl.id;
  if not found then raise exception 'Sem permissão para mudar a ficha'; end if;

  v_conv := zap_abrir(v_tel, null);
  if v_dono is null then update zap_conversas set cliente_id = cl.id where id = v_conv and cliente_id is null; end if;

  -- tudo o que esperava a hora de sair ao número antigo passa ao novo, com a mesma data (sem envio em dobro)
  with mv as (update zap_mensagens set conversa_id = v_conv
     where conversa_id = c.id and direcao = 'saida' and status in ('agendada', 'rascunho') returning id)
  select array_agg(id) into v_ids from mv;

  -- a que falhou ganha uma cópia, que espera 30 segundos (o tempo do Desfazer) e sai
  if m.status <> 'agendada' and m.aviso_chave like 'confirmacao:%' then
    -- F635: leva junto o que a resposta do cliente precisa (data, evento); sai na hora
    if zap_conf_reenviar(m.id, v_tel) is distinct from 'enviada' then raise exception 'A confirmação não pôde ser reenviada a este número'; end if;
  elsif m.status <> 'agendada' then
    if exists (select 1 from zap_mensagens where conversa_id = v_conv and direcao = 'saida' and status <> 'erro'
                 and texto is not distinct from m.texto and midia_url is not distinct from m.midia_url and criado_em > now() - interval '7 days'
                 and not (id = any(coalesce(v_ids, '{}')))) then
      raise exception 'Este número já recebeu esta mensagem';
    end if;
    insert into zap_mensagens (conversa_id, direcao, autor_id, por_bot, tipo, texto, midia_url, midia_nome, midia_mime, status, enviar_em)
    values (v_conv, 'saida', m.autor_id, m.por_bot, m.tipo, m.texto, m.midia_url, m.midia_nome, m.midia_mime, 'agendada', now() + interval '30 seconds')
    returning id into v_copia;
  end if;

  -- a conversa antiga sem nenhuma resposta do cliente é encerrada
  if c.status <> 'resolvida' and not exists (select 1 from zap_mensagens where conversa_id = c.id and direcao = 'entrada') then
    update zap_conversas set status = 'resolvida' where id = c.id;
  end if;
  return jsonb_build_object('conversa', v_conv, 'antiga', c.id, 'antiga_status', c.status, 'copia', v_copia, 'movidas', coalesce(to_jsonb(v_ids), '[]'),
    'cliente', cl.id, 'telefone', case when v_principal then v_dig else cl.telefone end, 'telefones', v_fim,
    'antes', jsonb_build_object('telefone', cl.telefone, 'telefones', cl.telefones));
end $$;
revoke all on function public.zap_outro_numero(uuid, text, boolean) from public, anon;
grant execute on function public.zap_outro_numero(uuid, text, boolean) to authenticated, service_role;
