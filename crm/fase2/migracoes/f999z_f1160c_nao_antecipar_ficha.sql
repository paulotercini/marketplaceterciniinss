-- F1160c · botão Antecipar/Não antecipar na ficha grava clientes.campos.nao_antecipar; a lista antecipar_excluir continua valendo
create or replace function public.agenda_antecipar_incluir(p_liberada uuid, p_nome text, p_telefone text, p_cliente uuid,
  p_tipo text, p_prof text, p_marcado date, p_ate date) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid; v_fone text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
begin
  if v_fone = '' and p_cliente is not null then
    select regexp_replace(coalesce(telefone, ''), '\D', '', 'g') into v_fone from clientes where id = p_cliente;
    v_fone := coalesce(v_fone, '');
  end if;
  if v_fone = '' or p_tipo not in ('001','002') then return null; end if;
  if p_cliente is not null and exists (select 1 from clientes where id = p_cliente and coalesce(campos->>'nao_antecipar', '') = 'true') then return null; end if;
  if p_cliente::text = any (string_to_array(coalesce((select valor from config_app where chave = 'antecipar_excluir'), ''), ',')) then return null; end if;
  if p_cliente is not null and exists (select 1 from clientes where id = p_cliente
       and lower(coalesce(cidade, '')) ~ '^\s*mat[aã]o') then return null; end if;
  if exists (select 1 from agenda_espera where right(regexp_replace(coalesce(telefone, ''), '\D', '', 'g'), 8) = right(v_fone, 8)
       and (estado in ('aguardando','oferta')
            or (obs = 'Antecipação automática (F973)' and criado_em > now() - interval '20 hours'))) then return null; end if;
  insert into agenda_espera (cliente_id, nome, telefone, tipo, profs, dias, periodos, ate, marcado, obs)
  values (p_cliente, p_nome, v_fone, p_tipo, array[p_prof], '{}', '{}', p_ate, p_marcado, 'Antecipação automática (F973)')
  returning id into v;
  update agenda_liberadas set estado = 'nova', pedido_em = now() where id = p_liberada and estado = 'fechada';
  return v;
end $$;
revoke all on function public.agenda_antecipar_incluir(uuid, text, text, uuid, text, text, date, date) from public, anon, authenticated;
