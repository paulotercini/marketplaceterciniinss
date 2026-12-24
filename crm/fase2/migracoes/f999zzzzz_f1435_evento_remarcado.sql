-- F1435: a perícia remarcada substitui a anterior, e o registro sem hora não duplica o do mesmo dia com hora.
-- Nada se apaga: o registro substituído fica cancelado, com a marca na observação, e volta pelo Desfazer da tela.
create or replace function evento_substitui_f1435() returns trigger language plpgsql as $$
declare
  dia date := (new.data_hora at time zone 'America/Sao_Paulo')::date;
  sem_hora boolean := (new.data_hora at time zone 'America/Sao_Paulo')::time = '00:00';
begin
  if new.status <> 'agendada' or new.tipo not in ('Perícia', 'Avaliação social', 'Audiência') then return new; end if;
  if tg_op = 'INSERT' and tg_when = 'BEFORE' then
    -- sem hora, e o mesmo caso já tem o evento do dia com hora: nasce cancelado
    if sem_hora and exists (select 1 from eventos e where e.caso_id = new.caso_id and e.tipo = new.tipo and e.status = 'agendada'
         and (e.data_hora at time zone 'America/Sao_Paulo')::date = dia and (e.data_hora at time zone 'America/Sao_Paulo')::time <> '00:00') then
      new.status := 'cancelada'; new.obs := coalesce(new.obs || ' · ', '') || '✕ não é ' || lower(new.tipo) || ' (duplicada sem hora)';
      return new;
    end if;
    -- data antiga lida depois da remarcação: nasce cancelada
    if coalesce(new.obs, '') !~* 'remarc' and exists (select 1 from eventos e where e.caso_id = new.caso_id and e.tipo = new.tipo
         and e.status = 'agendada' and e.obs ~* 'remarc' and e.data_hora > new.data_hora and e.data_hora < new.data_hora + interval '120 days') then
      new.status := 'cancelada'; new.obs := coalesce(new.obs || ' · ', '') || '↻ remarcada (data posterior já registrada)';
    end if;
    return new;
  end if;
  -- depois de gravar: a remarcada cancela a imediatamente anterior do mesmo caso e tipo; a com hora cancela a do mesmo dia sem hora
  if new.obs ~* 'remarc' then
    update eventos e set status = 'cancelada', obs = coalesce(e.obs || ' · ', '') || '↻ remarcada para ' || to_char(new.data_hora at time zone 'America/Sao_Paulo', 'DD.MM.YYYY HH24:MI')
     where e.id = (select x.id from eventos x where x.caso_id = new.caso_id and x.tipo = new.tipo and x.status = 'agendada' and x.id <> new.id
       and x.data_hora < new.data_hora and x.data_hora > new.data_hora - interval '120 days' order by x.data_hora desc limit 1);
  end if;
  if not sem_hora then
    update eventos e set status = 'cancelada', obs = coalesce(e.obs || ' · ', '') || '✕ não é ' || lower(e.tipo) || ' (duplicada sem hora)'
     where e.caso_id = new.caso_id and e.tipo = new.tipo and e.status = 'agendada' and e.id <> new.id
       and (e.data_hora at time zone 'America/Sao_Paulo')::date = dia and (e.data_hora at time zone 'America/Sao_Paulo')::time = '00:00';
  end if;
  return null;
end $$;

-- o nome com "tz" roda depois de evento_tipo_normal, com o tipo já normalizado
drop trigger if exists evento_tz_substitui_antes on eventos;
create trigger evento_tz_substitui_antes before insert on eventos for each row execute function evento_substitui_f1435();
drop trigger if exists evento_tz_substitui_depois on eventos;
create trigger evento_tz_substitui_depois after insert on eventos for each row execute function evento_substitui_f1435();
