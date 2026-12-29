-- F1556 · Aviso ao colaborador pelo WhatsApp do escritório (plano aprovado pelo Paulo em 29.12.2026: tarefa e resposta).
-- Avisa quem recebe a tarefa e quem a solicitou quando um colega responde. Conclusão, mudança de data e anotação simples
-- não avisam ninguém. A fila espera 2 minutos (o Desfazer cancela), junta os avisos da mesma pessoa e sai em dia útil, no
-- expediente; o prazo fatal de hoje ou de amanhã sai na hora. Sem celular cadastrado e ligado, nenhum aviso é criado.

-- 1. o celular de cada colaborador: só o administrador e a própria pessoa veem (colaboradores é legível por todos)
create table if not exists public.equipe_fones (
  colaborador_id uuid primary key references public.colaboradores(id) on delete cascade,
  fone text not null check (length(regexp_replace(fone, '\D', '', 'g')) between 10 and 13),
  chave text generated always as (public.fone_chave(fone)) stored,
  ativo boolean not null default true,
  orientado_em timestamptz                    -- quando recebeu "Responda pelo CRM", uma única vez
);
create index if not exists equipe_fones_chave on public.equipe_fones(chave);
alter table public.equipe_fones enable row level security;
drop policy if exists so_colaborador_ativo on public.equipe_fones;
create policy so_colaborador_ativo on public.equipe_fones as restrictive for all to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
drop policy if exists equipe_fones_meu on public.equipe_fones;
create policy equipe_fones_meu on public.equipe_fones for all to authenticated
  using (colaborador_id = (select public.eu_colab()) or (select public.sou_admin()))
  with check (colaborador_id = (select public.eu_colab()) or (select public.sou_admin()));

-- 2. a conversa da equipe fica fora da fila, da IA, dos avisos de sem resposta e do resumo (automatica já faz isso)
alter table public.zap_conversas add column if not exists equipe boolean not null default false;
create or replace function public.zap_conversa_equipe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from equipe_fones where chave = fone_chave(new.telefone)) then
    new.equipe := true; new.automatica := true; new.sem_ia := true; new.bot_ativo := false;
    new.status := 'resolvida'; new.nao_lidas := 0; new.alerta_nivel := 0; new.atendente_id := null;
  elsif new.equipe then
    new.equipe := false; new.automatica := false; new.sem_ia := false;
  end if;
  return new;
end $$;
revoke execute on function public.zap_conversa_equipe() from public, anon, authenticated;
drop trigger if exists zap_z_equipe on public.zap_conversas;      -- depois dos outros BEFORE (ordem dos nomes)
create trigger zap_z_equipe before insert or update on public.zap_conversas
  for each row execute function public.zap_conversa_equipe();
drop policy if exists zap_conv_equipe on public.zap_conversas;    -- o celular do colega só o administrador vê
create policy zap_conv_equipe on public.zap_conversas as restrictive for select to authenticated
  using (not equipe or (select public.sou_admin()));

create or replace function public.equipe_fone_mudou() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set equipe = equipe, status = status      -- status na lista: encerra o atendimento aberto
   where chave in (case when tg_op <> 'INSERT' then old.chave end, case when tg_op <> 'DELETE' then new.chave end);
  return null;
end $$;
revoke execute on function public.equipe_fone_mudou() from public, anon, authenticated;
drop trigger if exists equipe_fone_mudou on public.equipe_fones;
create trigger equipe_fone_mudou after insert or delete or update of fone on public.equipe_fones
  for each row execute function public.equipe_fone_mudou();

-- 3. a fila e o registro do que saiu
create table if not exists public.equipe_avisos (
  id uuid primary key default gen_random_uuid(),
  para_id uuid not null references public.colaboradores(id) on delete cascade,
  de_id uuid references public.colaboradores(id) on delete set null,
  tipo text not null check (tipo in ('tarefa','resposta')),
  tarefa_id uuid not null,                    -- sem chave estrangeira: a tarefa desfeita some e o aviso é descartado
  andamento_id uuid,                          -- a resposta
  criado_em timestamptz not null default now(),
  enviado_em timestamptz,
  descarte text,
  mensagem_id uuid references public.zap_mensagens(id) on delete set null
);
create index if not exists equipe_avisos_pendentes on public.equipe_avisos(para_id) where enviado_em is null and descarte is null;
alter table public.equipe_avisos enable row level security;
drop policy if exists so_colaborador_ativo on public.equipe_avisos;
create policy so_colaborador_ativo on public.equipe_avisos as restrictive for all to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
drop policy if exists equipe_avisos_ler on public.equipe_avisos;
create policy equipe_avisos_ler on public.equipe_avisos for select to authenticated
  using (para_id = (select public.eu_colab()) or (select public.sou_admin()));

create or replace function public.equipe_avisar(p_para uuid, p_de uuid, p_tipo text, p_tarefa uuid, p_andamento uuid) returns void
language sql security definer set search_path = public as $$
  insert into equipe_avisos (para_id, de_id, tipo, tarefa_id, andamento_id)
  select p_para, p_de, p_tipo, p_tarefa, p_andamento
   where p_para <> p_de
     and exists (select 1 from equipe_fones f join colaboradores c on c.id = f.colaborador_id and c.ativo
                  where f.colaborador_id = p_para and f.ativo)
     and exists (select 1 from colaboradores c where c.id = p_de and c.papel is distinct from 'assistente_ia')
     and not exists (select 1 from equipe_avisos a where a.para_id = p_para and a.de_id = p_de and a.tipo = p_tipo
                        and a.tarefa_id = p_tarefa and a.enviado_em is null and a.descarte is null);
$$;
revoke execute on function public.equipe_avisar(uuid, uuid, text, uuid, uuid) from public, anon, authenticated;

create or replace function public.equipe_aviso_tarefa() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.concluida_em is not null then return null; end if;
  if tg_op = 'UPDATE' then
    if new.colaborador_id is distinct from old.colaborador_id then
      perform equipe_avisar(new.colaborador_id, eu_colab(), 'tarefa', new.id, null);
    end if;
  elsif coalesce(new.criado_em, now()) > now() - interval '5 minutes' then   -- o Desfazer regrava a linha antiga: não avisa
    perform equipe_avisar(new.colaborador_id, new.atribuido_por, 'tarefa', new.id, null);
  end if;
  return null;
exception when others then
  raise warning 'equipe_aviso_tarefa: %', sqlerrm;   -- o aviso nunca impede a tarefa
  return null;
end $$;
revoke execute on function public.equipe_aviso_tarefa() from public, anon, authenticated;
drop trigger if exists z_equipe_aviso on public.andamento_tarefas;
create trigger z_equipe_aviso after insert or update of colaborador_id on public.andamento_tarefas
  for each row execute function public.equipe_aviso_tarefa();

-- a tarefa sem caso (Minhas Tarefas e a compra de Insumos) também avisa quem a recebe
create or replace function public.equipe_aviso_tarefa_p() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.particular_de is not distinct from old.particular_de then return null; end if;
  if not coalesce(new.concluida, false) and new.excluida_em is null then
    perform equipe_avisar(new.particular_de, eu_colab(), 'tarefa', new.id, null);
  end if;
  return null;
exception when others then
  raise warning 'equipe_aviso_tarefa_p: %', sqlerrm;
  return null;
end $$;
revoke execute on function public.equipe_aviso_tarefa_p() from public, anon, authenticated;
drop trigger if exists z_equipe_aviso on public.tarefas;
create trigger z_equipe_aviso after insert or update of particular_de on public.tarefas
  for each row execute function public.equipe_aviso_tarefa_p();

-- resposta de colega: avisa quem solicitou. Os registros do sistema (✔ conclusão, 🗓 data, ↪ substituição…) não são resposta
create or replace function public.equipe_aviso_resposta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v record;
begin
  if new.texto ~ '^\s*(✔|✓|🗓|📅|⏰|↪|👤|📌)' then return null; end if;
  for v in select distinct on (t.atribuido_por) t.id, t.atribuido_por
             from andamento_tarefas t
            where t.andamento_id in (new.responde_a, (select p.responde_a from andamentos p where p.id = new.responde_a))
              and t.atribuido_por is not null
            order by t.atribuido_por, t.concluida_em nulls first, t.criado_em desc loop
    perform equipe_avisar(v.atribuido_por, new.autor_id, 'resposta', v.id, new.id);
  end loop;
  return null;
exception when others then
  raise warning 'equipe_aviso_resposta: %', sqlerrm;
  return null;
end $$;
revoke execute on function public.equipe_aviso_resposta() from public, anon, authenticated;
drop trigger if exists z_equipe_aviso on public.andamentos;
create trigger z_equipe_aviso after insert on public.andamentos
  for each row when (new.responde_a is not null and new.autor_id is not null)
  execute function public.equipe_aviso_resposta();

-- as duas tabelas de tarefa num formato só, para o envio (sem acesso pelo CRM)
create or replace view public.equipe_tarefas with (security_invoker = true) as
  select id, andamento_id, caso_id, null::uuid as cliente_id, colaborador_id, lembrar_em, natureza, titulo, concluida_em is null as aberta
    from public.andamento_tarefas
  union all
  select id, null, caso_id, cliente_id, particular_de, prazo, 'lembrete', titulo, not coalesce(concluida, false) and excluida_em is null
    from public.tarefas;
revoke all on public.equipe_tarefas from public, anon, authenticated;

-- 4. o envio, a cada minuto. Do cliente, apenas o primeiro nome; sem o texto da anotação nem número longo (CPF, processo).
create or replace function public.equipe_avisos_vez(p_agora timestamptz default now()) returns int
language plpgsql security definer set search_path = public as $$
declare g record; v_linhas text[]; v_ids uuid[]; v_msg uuid; v_n int := 0; v_hoje date := (p_agora at time zone 'America/Sao_Paulo')::date;
        v_link text := coalesce((select valor from config_app where chave = 'crm_url'), 'https://paulotercini.github.io/marketplaceterciniinss/crm/');
begin
  if not exists (select 1 from equipe_avisos where enviado_em is null and descarte is null) then return 0; end if;
  -- o Desfazer, a troca de pessoa e a conclusão cancelam; o celular desligado também
  update equipe_avisos a set descarte = 'desfeito ou concluído'
   where a.enviado_em is null and a.descarte is null
     and (not exists (select 1 from equipe_tarefas t where t.id = a.tarefa_id
                        and (a.tipo = 'resposta' or (t.colaborador_id = a.para_id and t.aberta)))
          or (a.tipo = 'resposta' and not exists (select 1 from andamentos n where n.id = a.andamento_id)));
  update equipe_avisos a set descarte = 'aviso desligado'
   where a.enviado_em is null and a.descarte is null
     and not exists (select 1 from equipe_fones f where f.colaborador_id = a.para_id and f.ativo);
  -- WhatsApp fora do ar: espera; fora há mais de 12 horas, o que ficou velho é descartado
  if exists (select 1 from zap_saude where componente = 'ponte' and not ok) then
    update equipe_avisos set descarte = 'WhatsApp fora do ar'
     where enviado_em is null and descarte is null
       and exists (select 1 from zap_saude where componente = 'ponte' and not ok and desde < p_agora - interval '12 hours');
    return 0;
  end if;

  for g in
    select a.para_id, bool_or(t.natureza = 'fatal' and a.tipo = 'tarefa' and t.lembrar_em <= v_hoje + 1) as urgente
      from equipe_avisos a join equipe_tarefas t on t.id = a.tarefa_id
     where a.enviado_em is null and a.descarte is null
     group by a.para_id
    -- quem ainda está atribuindo termina antes: 2 minutos sem novo aviso, ou 10 minutos do primeiro
    having max(a.criado_em) <= p_agora - interval '2 minutes' or min(a.criado_em) <= p_agora - interval '10 minutes'
  loop
    continue when not (push_no_expediente(p_agora) or g.urgente);
    select array_agg(x.id), array_agg(x.linha order by x.fatal desc, x.criado_em) filter (where x.linha is not null) into v_ids, v_linhas
      from (select a.id, a.criado_em, t.natureza = 'fatal' and a.tipo = 'tarefa' as fatal,
              -- a tarefa devolvida a quem a solicitou já avisa: a resposta da mesma tarefa não repete
              case when a.tipo = 'resposta' and exists (select 1 from equipe_avisos b join equipe_tarefas u on u.id = b.tarefa_id
                        where b.para_id = a.para_id and b.tipo = 'tarefa' and u.andamento_id = t.andamento_id
                          and b.enviado_em is null and b.descarte is null) then null
              when a.tipo = 'resposta' then
                de.nome || ' respondeu' || coalesce(' em ' || tt.nome || coalesce(', ' || cl.nome, ''), coalesce(' na tarefa de ' || cl.nome, ' na tarefa')) || '.'
              when t.natureza = 'fatal' then
                'PRAZO FATAL em ' || to_char(t.lembrar_em, 'DD/MM') || '.' || coalesce(' ' || nullif(concat_ws(', ', tt.nome, cl.nome), '') || '.', '')
              else 'nova tarefa de ' || de.nome || '. '
                || upper(left(d.t, 1)) || substr(d.t, 2) || '.' end
              || ' Abrir: ' || v_link || '?tarefa=' || t.id as linha
              from equipe_avisos a
              join equipe_tarefas t on t.id = a.tarefa_id
              left join casos k on k.id = t.caso_id
              cross join lateral (select split_part(trim((select c.nome from clientes c where c.id = coalesce(k.cliente_id, t.cliente_id))), ' ', 1) as nome) cl
              cross join lateral (select split_part(trim((select c.nome from colaboradores c where c.id = a.de_id)), ' ', 1) as nome) de
              cross join lateral (select nullif(left(trim(regexp_replace(t.titulo, '\d[\d./-]{6,}', '…', 'g')), 80), '') as nome) tt
              cross join lateral (select concat_ws(', ', tt.nome, cl.nome, 'até ' || to_char(t.lembrar_em, 'DD/MM')) as t) d
             where a.para_id = g.para_id and a.enviado_em is null and a.descarte is null
               and (push_no_expediente(p_agora) or (t.natureza = 'fatal' and a.tipo = 'tarefa' and t.lembrar_em <= v_hoje + 1))) x;
    continue when v_linhas is null;
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, aviso_chave)
    select zap_abrir(f.fone, c.nome), 'saida', true,
           case when array_length(v_linhas, 1) = 1 then 'CRM: ' || v_linhas[1]
                else 'CRM: ' || array_length(v_linhas, 1) || ' avisos' || chr(10) || '• ' || array_to_string(v_linhas, chr(10) || '• ') end,
           'fila', 'equipe:aviso'
      from equipe_fones f join colaboradores c on c.id = f.colaborador_id where f.colaborador_id = g.para_id
    returning id into v_msg;
    -- a conversa criada agora nasce encerrada: não conta como atendimento
    update zap_atendimentos set encerrado_em = now()
     where encerrado_em is null and conversa_id = (select conversa_id from zap_mensagens where id = v_msg);
    update equipe_avisos set enviado_em = p_agora, mensagem_id = v_msg where id = any (v_ids);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;
revoke execute on function public.equipe_avisos_vez(timestamptz) from public, anon, authenticated;

-- 5. a resposta pelo WhatsApp não entra no CRM: orienta uma única vez
create or replace function public.equipe_orienta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_colab uuid;
begin
  if zap_eh_historico(new) then return null; end if;
  select f.colaborador_id into v_colab
    from zap_conversas c join equipe_fones f on f.chave = c.chave
   where c.id = new.conversa_id and c.equipe and f.orientado_em is null
     and exists (select 1 from zap_mensagens m where m.conversa_id = c.id and m.aviso_chave = 'equipe:aviso'
                    and m.criado_em > now() - interval '24 hours')
   limit 1;
  if v_colab is null then return null; end if;
  update equipe_fones set orientado_em = now() where colaborador_id = v_colab;
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, aviso_chave)
  values (new.conversa_id, 'saida', true, 'Responda pelo CRM, no link da tarefa.', 'fila', 'equipe:orientacao');
  return null;
exception when others then return null;
end $$;
revoke execute on function public.equipe_orienta() from public, anon, authenticated;
drop trigger if exists zap_z_equipe_ins on public.zap_mensagens;
create trigger zap_z_equipe_ins after insert on public.zap_mensagens
  for each row when (new.direcao = 'entrada') execute function public.equipe_orienta();

select cron.unschedule(jobname) from cron.job where jobname = 'equipe-avisos';
select cron.schedule('equipe-avisos', '* * * * *', 'select public.equipe_avisos_vez()');
