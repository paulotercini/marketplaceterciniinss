-- F1606 · Contato com os clientes que têm pendência na data (Paulo, 30.12.2026: "a IA entre em contato com cada um dos
-- clientes e trate cada uma das questões pendentes"). Uma ficha por caso ou lembrete, com a mensagem pronta; o administrador
-- aprova a lista; o envio sai um a um, só o aprovado e só com a chave ligada; a IA lê a ficha ao responder.
create table if not exists public.contato_pendencias (
  id uuid primary key default gen_random_uuid(),
  dia date not null,                       -- a data da lista (12/01/2027)
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  caso_id uuid references public.casos(id) on delete cascade,
  lembrete_id uuid references public.lembretes(id) on delete cascade,
  tratamento text not null check (tratamento in ('contatar_cliente','contatar_familiar','contatar_parceiro','escritorio','aguardar','nao_contatar')),
  para_nome text, para_relacao text, para_fone text,
  ficha jsonb not null default '{}',       -- situacao, pendencias, ja_temos, respostas, nao_dizer, prazo, providencia_escritorio, duvida_paulo
  mensagem text,
  junto_de uuid references public.contato_pendencias(id) on delete set null,   -- mesmo destinatário: a mensagem é a da outra ficha
  estado text not null default 'preparada' check (estado in ('preparada','aprovada','enviada','respondida','resolvida','retirada')),
  aprovada_por uuid references public.colaboradores(id) on delete set null,
  aprovada_em timestamptz,
  conversa_id uuid references public.zap_conversas(id) on delete set null,
  mensagem_id uuid, enviada_em timestamptz,
  lembrada_em timestamptz, ligar_em timestamptz,
  respondida_em timestamptz, retorno text,  -- o que a pessoa respondeu, nas palavras da IA
  criado_em timestamptz not null default now()
);
create unique index if not exists contato_pend_caso on public.contato_pendencias(dia, caso_id) where caso_id is not null;
create unique index if not exists contato_pend_lembrete on public.contato_pendencias(dia, lembrete_id) where lembrete_id is not null;
create index if not exists contato_pend_conversa on public.contato_pendencias(conversa_id) where conversa_id is not null;
alter table public.contato_pendencias enable row level security;
drop policy if exists contato_pendencias_ativo on public.contato_pendencias;
create policy contato_pendencias_ativo on public.contato_pendencias to authenticated using ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.contato_pendencias;
create policy so_colaborador_ativo on public.contato_pendencias as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
-- a tela lê e corrige o texto e o destinatário; o estado só muda por contato_decidir
revoke all on public.contato_pendencias from anon, authenticated;
grant select, update (mensagem, para_nome, para_relacao, para_fone) on public.contato_pendencias to authenticated;
grant all on public.contato_pendencias to service_role;

insert into public.config_app (chave, valor) values ('contato_lista_ligada', 'nao'), ('contato_lista_max_dia', '10') on conflict (chave) do nothing;

-- o texto aprovado é o que sai: a correção feita por quem não aprova devolve a ficha à conferência, e a enviada não se altera
create or replace function public.contato_guarda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or (new.mensagem, new.para_nome, new.para_relacao, new.para_fone) is not distinct from (old.mensagem, old.para_nome, old.para_relacao, old.para_fone) then return new; end if;
  if old.estado not in ('preparada', 'aprovada', 'retirada') then raise exception 'A mensagem já foi enviada'; end if;
  if old.estado = 'aprovada' and new.estado = 'aprovada' and not sou_admin() then
    new.estado := 'preparada'; new.aprovada_por := null; new.aprovada_em := null;
  end if;
  return new;
end $$;
drop trigger if exists contato_guarda on public.contato_pendencias;
create trigger contato_guarda before update on public.contato_pendencias for each row execute function public.contato_guarda();

-- Aprovar e ligar o envio são do administrador; retirar, devolver e resolver, de qualquer colaborador ativo
create or replace function public.contato_decidir(p_ids uuid[], p_estado text) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform exigir_colaborador_ativo();
  if auth.uid() is null or sou_so_leitura() then raise exception 'Sem permissão' using errcode = '42501'; end if;
  if p_estado not in ('preparada', 'aprovada', 'retirada', 'resolvida') then raise exception 'Estado inválido'; end if;
  if p_estado = 'aprovada' and not sou_admin() then raise exception 'A aprovação é do administrador' using errcode = '42501'; end if;
  update contato_pendencias p set estado = p_estado,
      aprovada_por = case when p_estado = 'aprovada' then (select id from colaboradores where auth_id = auth.uid()) end,
      aprovada_em = case when p_estado = 'aprovada' then now() end
   where p.id = any(p_ids) and case p_estado
     when 'aprovada' then p.estado = 'preparada' and p.junto_de is null and trim(coalesce(p.mensagem, '')) <> ''
       and length(coalesce(fone_chave(p.para_fone), '')) >= 8 and p.tratamento like 'contatar%'
     when 'resolvida' then p.estado <> 'retirada'
     when 'preparada' then p.estado in ('aprovada', 'retirada') or (p.estado = 'resolvida' and p.enviada_em is null)
     else p.enviada_em is null end;
  get diagnostics n = row_count;
  return n;
end $$;
create or replace function public.contato_envio(p_ligar boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not sou_admin() then raise exception 'Ligar o envio é do administrador' using errcode = '42501'; end if;
  update config_app set valor = case when p_ligar then 'sim' else 'nao' end where chave = 'contato_lista_ligada';
  return p_ligar;
end $$;

-- a saída da mensagem: a conversa passa à IA, para a resposta não cair no menu
create or replace function public.contato_enviar(p_conversa uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set status = 'aberta', bot_ativo = false, bot_passo = null,
    plantao = coalesce(plantao, '{}'::jsonb) || '{"modo":"conversa"}'::jsonb where id = p_conversa;
  insert into zap_mensagens (conversa_id, direcao, por_bot, tipo, texto, status, bot_ia)
  values (p_conversa, 'saida', true, 'texto', zap_saudacao_da_hora(p_texto), 'fila', 'contato:lista') returning id into v;
  return v;
end $$;

create or replace function public.contato_dias_uteis(p_de date, p_ate date) returns integer
language sql stable set search_path = public as $$
  select count(*)::int from generate_series(p_de + 1, p_ate, interval '1 day') g(d) where dia_util_escritorio(g.d::date) $$;

-- a cada 5 minutos, uma mensagem: primeiro as aprovadas; sem nenhuma, um lembrete (3 dias úteis sem resposta)
-- ou, 5 dias úteis depois, a tarefa de ligar para o cliente
create or replace function public.contato_vez(p_agora timestamptz default now()) returns text
language plpgsql security definer set search_path = public as $$
declare p contato_pendencias; v_sp timestamp := p_agora at time zone 'America/Sao_Paulo'; v_dia date := v_sp::date; v_conv uuid; v_msg uuid; v_adv uuid; v_and uuid; v_caso uuid; v_max int;
begin
  if coalesce((select valor from config_app where chave = 'contato_lista_ligada'), 'nao') <> 'sim' then return 'desligada'; end if;
  if not dia_util_escritorio(v_dia) or v_sp::time < '08:30' or v_sp::time >= '16:30' then return 'fora do horário'; end if;
  v_max := coalesce((select nullif(valor, '')::int from config_app where chave = 'contato_lista_max_dia'), 10);
  -- o limite por dia vale no primeiro dia da lista; depois, até 40
  if (select count(*) from contato_pendencias where junto_de is null and (enviada_em at time zone 'America/Sao_Paulo')::date = v_dia)
     < (case when exists (select 1 from contato_pendencias where (enviada_em at time zone 'America/Sao_Paulo')::date < v_dia) then 40 else v_max end) then
    for p in select * from contato_pendencias where estado = 'aprovada' and dia <= v_dia order by dia, criado_em, id for update skip locked loop
      begin
        v_conv := zap_abrir(p.para_fone, null);
      exception when others then
        update contato_pendencias set estado = 'preparada', retorno = 'Não enviada: ' || left(sqlerrm, 200) where id = p.id;
        continue;
      end;
      -- conversa em curso nas últimas 2 horas: espera a vez seguinte
      if exists (select 1 from zap_mensagens m where m.conversa_id = v_conv and m.direcao in ('entrada', 'saida') and m.momento > p_agora - interval '2 hours') then continue; end if;
      v_msg := contato_enviar(v_conv, p.mensagem);
      update contato_pendencias set estado = 'enviada', conversa_id = v_conv, mensagem_id = v_msg, enviada_em = p_agora, retorno = null
       where id = p.id or (junto_de = p.id and estado in ('preparada', 'aprovada'));
      insert into andamentos (caso_id, texto, origem)
      select x.caso_id, 'Mensagem enviada pela IA no WhatsApp a ' || coalesce(nullif(trim(p.para_nome), ''), 'quem responde pelo caso') || ': ' || p.mensagem, 'whatsapp'
        from contato_pendencias x where (x.id = p.id or x.junto_de = p.id) and x.caso_id is not null and x.estado = 'enviada';
      return 'enviada';
    end loop;
  end if;
  select * into p from contato_pendencias where estado = 'enviada' and junto_de is null and lembrada_em is null and conversa_id is not null
     and contato_dias_uteis((enviada_em at time zone 'America/Sao_Paulo')::date, v_dia) >= 3
     and not exists (select 1 from zap_mensagens m where m.conversa_id = contato_pendencias.conversa_id and m.direcao in ('entrada', 'saida') and m.momento > contato_pendencias.enviada_em + interval '1 minute')
   order by enviada_em limit 1 for update skip locked;
  if p.id is not null then
    perform contato_enviar(p.conversa_id, 'Bom dia! O escritório aguarda o seu retorno sobre a mensagem anterior. Se houver alguma dificuldade para providenciar o que falta, escreva por aqui e ajudamos a resolver.');
    update contato_pendencias set lembrada_em = p_agora where id = p.id or (junto_de = p.id and estado = 'enviada');
    return 'lembrada';
  end if;
  select * into p from contato_pendencias where estado = 'enviada' and junto_de is null and lembrada_em is not null and ligar_em is null
     and contato_dias_uteis((lembrada_em at time zone 'America/Sao_Paulo')::date, v_dia) >= 5 order by lembrada_em limit 1 for update skip locked;
  if p.id is not null then
    update contato_pendencias set ligar_em = p_agora where id = p.id or junto_de = p.id;
    v_caso := coalesce(p.caso_id, (select id from casos where cliente_id = p.cliente_id and encerrado_em is null and excluido is null order by criado_em desc limit 1));
    v_adv := coalesce(zap_advogado_da_conversa(p.conversa_id), (select id from colaboradores where papel = 'admin' and ativo order by nome limit 1));
    if v_caso is not null and v_adv is not null then
      insert into andamentos (caso_id, texto, origem) values (v_caso, 'Ligar para ' || coalesce(nullif(trim(p.para_nome), ''), 'o cliente') || ': sem resposta à mensagem e ao lembrete do WhatsApp sobre a pendência do caso.', 'zap_promessa') returning id into v_and;
      insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza, papel) values (v_and, v_caso, v_adv, v_dia, 'compromisso', 'executa');
    end if;
    return 'ligar';
  end if;
  return 'nada';
end $$;

-- a resposta do destinatário marca a ficha na hora
create or replace function public.contato_respondeu() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update contato_pendencias set estado = 'respondida', respondida_em = now() where conversa_id = new.conversa_id and estado = 'enviada';
  return null;
end $$;
drop trigger if exists zap_v_contato_ins on public.zap_mensagens;
create trigger zap_v_contato_ins after insert on public.zap_mensagens for each row when (new.direcao = 'entrada') execute function public.contato_respondeu();

-- o que a IA lê: as fichas abertas desta conversa, até 45 dias depois do envio
create or replace function public.contato_contexto(p_conversa uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_agg(jsonb_build_object('id', p.id, 'cliente', cl.nome, 'beneficio', coalesce(nullif(trim(k.beneficio), ''), p.ficha->>'beneficio'),
      'para', p.para_nome, 'relacao', p.para_relacao, 'tratamento', p.tratamento,
      'enviada', to_char(p.enviada_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'),
      'ficha', p.ficha - 'duvida_paulo' - 'providencia_escritorio' - 'drive', 'retorno', p.retorno) order by p.criado_em)
    from contato_pendencias p join clientes cl on cl.id = p.cliente_id left join casos k on k.id = p.caso_id
   where p.conversa_id = p_conversa and p.estado in ('enviada', 'respondida') and p.enviada_em > now() - interval '45 days' $$;
create or replace function public.contato_retorno(p_conversa uuid, p_texto text) returns void
language sql security definer set search_path = public as $$
  update contato_pendencias set retorno = left(concat_ws(E'\n', retorno, to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') || ' · ' || p_texto), 3000)
   where conversa_id = p_conversa and estado in ('enviada', 'respondida') and trim(coalesce(p_texto, '')) <> '' $$;

revoke all on function public.contato_enviar(uuid, text), public.contato_vez(timestamptz), public.contato_contexto(uuid), public.contato_retorno(uuid, text),
  public.contato_guarda(), public.contato_respondeu(), public.contato_decidir(uuid[], text), public.contato_envio(boolean) from public, anon, authenticated;
grant execute on function public.contato_decidir(uuid[], text), public.contato_envio(boolean) to authenticated;
grant execute on function public.contato_contexto(uuid), public.contato_retorno(uuid, text), public.contato_vez(timestamptz) to service_role;

-- a sugestão das 5h não prepara outra mensagem a quem está na lista do dia
create or replace function public.zap_iniciativa_dia(p_dia date) returns setof casos
language sql stable security definer set search_path = public as $$
  select k.* from casos k where k.encerrado_em is null and k.excluido is null
    and (k.prazo = p_dia or (p_dia > todo_transicao_ate()
      and exists (select 1 from andamento_tarefas t where t.caso_id = k.id and t.concluida_em is null and t.lembrar_em = p_dia)))
    and not exists (select 1 from contato_pendencias c where c.cliente_id = k.cliente_id and c.dia = p_dia and c.estado <> 'retirada')
$$;

select cron.unschedule('contato-lista') where exists (select 1 from cron.job where jobname = 'contato-lista');
select cron.schedule('contato-lista', '*/5 11-19 * * 1-5', 'select public.contato_vez()');
