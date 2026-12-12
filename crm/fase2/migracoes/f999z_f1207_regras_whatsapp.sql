-- F1207 · Guia de respostas do WhatsApp de 12.12.2026 (Paulo): botão "IA nas minhas conversas",
-- promessa de retorno vira tarefa (regra 21) e envio com erro avisa a equipe no mesmo dia (regra 23).

-- botão por advogado, ligado para todos (Paulo, 12.12.2026); desligado, as conversas assumidas dele não recebem resposta automática
alter table public.colaboradores add column if not exists zap_ia_assumidas boolean not null default true;

-- regra 21 · "vou verificar", "retorno": tarefa ao advogado da conversa no próximo dia útil, uma por conversa e dia
create or replace function public.zap_promessa_tarefa(p_conversa uuid, p_texto text)
returns uuid language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v_caso uuid; v_adv uuid; v_data date; v_and uuid;
begin
  select * into c from zap_conversas where id = p_conversa;
  if c.cliente_id is null then return null; end if;
  select id into v_caso from casos where cliente_id = c.cliente_id and fase <> 'encerrado' and not coalesce(pre_caso, false)
   order by criado_em desc limit 1;
  if v_caso is null then return null; end if;
  if exists (select 1 from andamentos where caso_id = v_caso and origem = 'zap_promessa'
              and (criado_em at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date) then return null; end if;
  v_adv := zap_advogado_da_conversa(p_conversa);
  if v_adv is null then return null; end if;
  v_data := (now() at time zone 'America/Sao_Paulo')::date + 1;
  while not dia_util_escritorio(v_data) and v_data < current_date + 40 loop v_data := v_data + 1; end loop;
  insert into andamentos (caso_id, texto, origem) values (v_caso, 'Retorno ao cliente pelo WhatsApp (a IA prometeu): ' || left(p_texto, 400), 'zap_promessa')
  returning id into v_and;
  insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza, papel)
  values (v_and, v_caso, v_adv, v_data, 'compromisso', 'executa');
  return v_and;
end $$;
revoke all on function public.zap_promessa_tarefa(uuid, text) from public, anon, authenticated;
grant execute on function public.zap_promessa_tarefa(uuid, text) to service_role;

-- regra 23 · mensagem que não saiu ("número não tem WhatsApp", queda da ponte) avisa admin, gestores e o autor
create or replace function public.zap_falha_alerta() returns trigger language plpgsql security definer set search_path = public as $$
declare v_nome text;
begin
  select coalesce(nullif(trim(contato_nome), ''), nullif(trim(nome_perfil), ''), telefone) into v_nome from zap_conversas where id = new.conversa_id;
  insert into mencoes (para_id, texto)
  select id, '⚠ WhatsApp: mensagem não enviada a ' || coalesce(v_nome, 'contato') || coalesce(' (' || left(new.erro, 120) || ')', '') || '. Confira o número e reenvie.'
    from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false) or id = new.autor_id);
  return new;
end $$;
drop trigger if exists zap_falha_alerta on public.zap_mensagens;
create trigger zap_falha_alerta after update of status on public.zap_mensagens
  for each row when (new.direcao = 'saida' and new.status = 'erro' and old.status is distinct from 'erro')
  execute function public.zap_falha_alerta();

-- F1207 · botão "IA" do advogado: liga/desliga a IA nas conversas que ele assumiu
create or replace function public.zap_minha_ia(p_on boolean)
returns void language sql security definer set search_path to 'public' as $$
  update colaboradores set zap_ia_assumidas = p_on where auth_id = auth.uid() and ativo
$$;
revoke execute on function public.zap_minha_ia(boolean) from public, anon;
grant execute on function public.zap_minha_ia(boolean) to authenticated;
