-- F1562 · o botão Oferecer da lista de espera envia a mensagem (pedido do Paulo, 29.12.2026): antes, apenas registrava
-- a oferta e abria a conversa. Agora a oferta só existe com a mensagem na fila, pelo mesmo caminho da assistente (F527),
-- que trata a resposta. A oferta guarda o id da mensagem, para a tela avisar quando ela não sair.
create or replace function public.agenda_espera_oferecer(p_liberada uuid, p_espera uuid, p_oferta jsonb, p_texto text) returns boolean
language plpgsql security definer set search_path = public as $$
declare e agenda_espera; v_fone text; v_conv uuid; v_msg uuid;
begin
  select * into e from agenda_espera where id = p_espera for update;
  if e.id is null or e.estado <> 'aguardando' then return false; end if;
  perform 1 from agenda_liberadas where id = p_liberada and estado = 'nova' for update;
  if not found then return false; end if;
  v_fone := regexp_replace(coalesce(e.telefone, ''), '\D', '', 'g');
  if length(v_fone) in (8, 9) then v_fone := '16' || v_fone; end if;
  if length(v_fone) in (10, 11) then v_fone := '55' || v_fone; end if;
  v_conv := zap_abrir(v_fone, e.nome);
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia)
  values (v_conv, 'saida', true, p_texto, 'fila', 'espera:oferta') returning id into v_msg;
  update agenda_espera set estado = 'oferta', atualizado_em = now(),
         ofertas = ofertas || jsonb_build_array(p_oferta || jsonb_build_object('origem', 'ia', 'conversa', v_conv, 'liberada', p_liberada, 'msg', v_msg, 'em', now()))
   where id = e.id;
  update agenda_liberadas set estado = 'oferecida', tentados = tentados || p_espera where id = p_liberada;
  perform zap_nota_sistema(v_conv, null, '📅 Lista de espera: a assistente virtual ofereceu a vaga de ' || coalesce(p_oferta->>'rotulo', '') ||
    ', com resposta até ' || to_char((p_oferta->>'ate')::timestamptz at time zone 'America/Sao_Paulo', 'HH24"h"MI') || '.');
  return true;
end $$;

-- o clique em Oferecer (ou em Enviar, quando a mensagem anterior não saiu)
create or replace function public.agenda_espera_enviar(p_espera uuid, p_oferta jsonb, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
declare e agenda_espera; o jsonb; v_lib uuid;
begin perform public.exigir_colaborador_ativo(); -- F1291-guarda
  if trim(coalesce(p_texto, '')) = '' or coalesce(p_oferta->>'eventoId', '') = '' or (p_oferta->>'ate')::timestamptz is null then
    raise exception 'oferta incompleta';
  end if;
  select * into e from agenda_espera where id = p_espera for update;
  if e.id is null then raise exception 'a pessoa não está mais na lista de espera'; end if;
  if length(regexp_replace(coalesce(e.telefone, ''), '\D', '', 'g')) < 8 then raise exception 'a pessoa não tem telefone na lista'; end if;
  if exists (select 1 from agenda_espera x where x.id <> e.id and x.estado = 'oferta' and x.ofertas->-1->>'eventoId' = p_oferta->>'eventoId') then
    raise exception 'este horário já está em oferta a outra pessoa';
  end if;
  if e.estado = 'oferta' then
    -- reenvio: apenas quando a mensagem da oferta não saiu
    o := e.ofertas->-1;
    if o->>'origem' = 'ia' and not exists (select 1 from zap_mensagens where id = (o->>'msg')::uuid and status = 'erro') then
      raise exception 'a oferta já foi enviada a esta pessoa';
    end if;
    update agenda_espera set estado = 'aguardando',
           ofertas = jsonb_set(ofertas, array[(jsonb_array_length(ofertas) - 1)::text], o || jsonb_build_object('resposta', 'mensagem não enviada', 'respondida_em', now()))
     where id = e.id;
  elsif e.estado <> 'aguardando' then
    raise exception 'a pessoa não aguarda mais um horário';
  end if;
  update agenda_liberadas set estado = 'nova', pedido_em = now()
   where evento_id = p_oferta->>'eventoId' and estado in ('nova', 'oferecida') returning id into v_lib;
  if v_lib is null then
    insert into agenda_liberadas (evento_id, profissional, data, pedido_em)
    values (p_oferta->>'eventoId', p_oferta->>'prof', (p_oferta->>'data')::date, now()) returning id into v_lib;
  end if;
  if not agenda_espera_oferecer(v_lib, e.id, p_oferta, p_texto) then raise exception 'a oferta não pôde ser registrada'; end if;
end $$;
revoke execute on function public.agenda_espera_enviar(uuid, jsonb, text) from public, anon;
grant execute on function public.agenda_espera_enviar(uuid, jsonb, text) to authenticated, service_role;

-- vaga recusada pela tela volta à fila da assistente (antes ficava "oferecida" até a data passar)
create or replace function public.agenda_liberada_registrar(p_evento text, p_prof text, p_data date) returns boolean
language plpgsql security definer set search_path = public as $$
begin perform public.exigir_colaborador_ativo(); -- F1291-guarda
  if coalesce(auth.role(), '') <> 'service_role' and not coalesce(sou_ativo(), false) then return false; end if;
  if not agenda_espera_ligada() or p_evento is null or p_prof not in ('paulo','marcos','amanda')
     or p_data < (now() at time zone 'America/Sao_Paulo')::date then return false; end if;
  insert into agenda_liberadas as l (evento_id, profissional, data) values (p_evento, p_prof, p_data)
    on conflict (evento_id) where estado in ('nova','oferecida') do update set estado = 'nova', pedido_em = null
    where l.estado = 'oferecida' and not exists (select 1 from agenda_espera e where e.estado = 'oferta' and e.ofertas->-1->>'eventoId' = p_evento);
  return true;
end $$;
