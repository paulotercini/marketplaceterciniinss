-- F1310 · lote A1 da auditoria independente (AGD-03, AGD-05, AUT-03, pacote 7/3/1, ACE-05)
-- Nenhuma mensagem nova ao cliente sai sem o Ligar da tela Perícias (decisão do Paulo de 12.11.2026).
-- O que muda: tipo "Perícia médica" deixa de escapar das rotinas; toda perícia, avaliação social e audiência
-- agendada recebe registro no caso e duas tarefas (estudo 5 dias úteis antes, orientação 3 dias úteis antes);
-- o lembrete de 3 dias úteis passa a sair para as perícias ligadas; a menção do "Compareceu?" baixa sozinha.

-- AGD-03 · "Perícia médica" era tipo à parte e ficava fora do aviso, do lembrete e da tela
update public.eventos e set tipo = 'Perícia' where e.tipo = 'Perícia médica'
  and not exists (select 1 from public.eventos x where x.caso_id = e.caso_id and x.tipo = 'Perícia' and x.data_hora = e.data_hora);

create or replace function public.evento_tipo_normal() returns trigger language plpgsql set search_path = public as $$
begin
  -- o mesmo evento já cadastrado como Perícia fica como está (a chave eventos_dedupe recusaria)
  if new.tipo = 'Perícia médica' and not exists (select 1 from eventos x where x.caso_id = new.caso_id
       and x.tipo = 'Perícia' and x.data_hora = new.data_hora and x.id <> new.id) then new.tipo := 'Perícia'; end if;
  return new;
end $$;
drop trigger if exists evento_tipo_normal on public.eventos;
create trigger evento_tipo_normal before insert or update of tipo on public.eventos
  for each row execute function public.evento_tipo_normal();

-- pacote 7, 3 e 1: o d7 e o d1 já existem; o "outra" de 3 dias úteis completa o protocolo (só perícias ligadas)
insert into public.config_app (chave, valor) values ('pericia_aviso_outra', '3')
on conflict (chave) do update set valor = '3' where public.config_app.valor in ('0', '');

-- AUT-03 · registro no caso e tarefas de estudo e de orientação, criados na marcação (e na remarcação)
create or replace function public.evento_pacote(p_ev uuid) returns void
language plpgsql security definer set search_path = public as $$
declare e eventos; paulo uuid; and_id uuid; dp date; v_nome text; chave text; quando text; passo int;
begin
  select * into e from eventos where id = p_ev;
  if e.id is null or e.caso_id is null or e.status <> 'agendada'
     or e.tipo not in ('Perícia', 'Avaliação social', 'Audiência') or e.data_hora <= now() then return; end if;
  dp := (e.data_hora at time zone 'America/Sao_Paulo')::date;
  chave := 'pacote:' || e.id || ':' || dp;
  if exists (select 1 from andamentos where origem_id = chave) then return; end if;
  select id into paulo from colaboradores where lower(nome) = 'paulo' and ativo limit 1;
  if paulo is null then return; end if;
  v_nome := case e.tipo when 'Avaliação social' then 'avaliação social' when 'Audiência' then 'audiência' else 'perícia' end;
  quando := to_char(e.data_hora at time zone 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI')
      || coalesce(', ' || nullif(trim(e.local), ''), ', local não informado');
  -- uma anotação por tarefa: andamento_tarefas aceita uma tarefa por pessoa em cada anotação
  for passo in 1..2 loop
    insert into andamentos (caso_id, autor_id, texto, origem, origem_id)
    values (e.caso_id, paulo, case passo
        when 1 then 'Estudo pré-' || v_nome || ' (' || v_nome || ' em ' || quando || '): preparar até ' || to_char(pericia_util_antes(dp, 5), 'DD/MM') || '.'
        else 'Orientar o cliente sobre a ' || v_nome || ' de ' || quando || ' até ' || to_char(pericia_util_antes(dp, 3), 'DD/MM')
             || ', com registro da orientação no caso.' end,
      'app', chave || case passo when 1 then '' else ':orientar' end)
    returning id into and_id;
    insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza, papel, titulo)
    values (and_id, e.caso_id, paulo, greatest(pericia_util_antes(dp, case passo when 1 then 5 else 3 end), current_date), 'compromisso', 'executa',
            case passo when 1 then 'Estudo pré-' || v_nome else 'Orientar o cliente sobre a ' || v_nome end)
    on conflict do nothing;
  end loop;
end $$;

create or replace function public.evento_pacote_gatilho() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.data_hora is distinct from old.data_hora or new.status is distinct from old.status then
    perform evento_pacote(new.id);
  end if;
  -- ACE-05 · o evento que saiu de "agendada" encerra a menção automática do Compareceu? do caso
  if tg_op = 'UPDATE' and old.status = 'agendada' and new.status <> 'agendada' then
    update mencoes set lida_em = now() where caso_id = new.caso_id and lida_em is null and de_id is null and texto like '🩺 Compareceu?%';
  end if;
  return null;
end $$;
drop trigger if exists evento_pacote on public.eventos;
create trigger evento_pacote after insert or update of data_hora, status on public.eventos
  for each row execute function public.evento_pacote_gatilho();

-- os eventos futuros já marcados recebem o pacote agora
do $$ declare r record; begin
  for r in select id from public.eventos where status = 'agendada' and data_hora > now()
           and tipo in ('Perícia', 'Avaliação social', 'Audiência') loop
    perform public.evento_pacote(r.id);
  end loop;
end $$;

revoke all on function public.evento_pacote(uuid) from public, anon;
grant execute on function public.evento_pacote(uuid) to authenticated;
