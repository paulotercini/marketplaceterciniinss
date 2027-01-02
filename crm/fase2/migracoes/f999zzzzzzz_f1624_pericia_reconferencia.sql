-- F1624 · a verificação do Claude acompanha o caso (Paulo, 02.01.2027: "Faça testes. A ideia é encontrar erros e corrija")
--  1. a perícia já agendada volta à verificação quando uma anotação ou movimento sobre ela entra ou é EDITADO (a equipe
--     responde na mesma anotação): desmarcada, deixa de valer na agenda, nas tarefas, no aviso ao cliente e na IA;
--  2. a hora corrigida em registro posterior prevalece sobre a que foi lida, e não apenas completa a que faltava.
create or replace function public.evento_conferir_base(p_caso uuid) returns text language sql stable security definer set search_path = public as $$
  select md5(coalesce(string_agg(a.id::text || a.texto, '|' order by a.id::text), '')) from andamentos a where a.caso_id = p_caso
    and coalesce(a.origem_id, '') not like 'pacote:%' and not coalesce(a.excluir, false)
    and a.texto ~* 'per[ií]cia|avalia[cç][aã]o social|audi[eê]ncia|agend|marca|cancel|designad|confirm|desist|inss|[0-9]{1,2}[/.][0-9]' $$;

create or replace function public.evento_conferir_vez() returns int language plpgsql security definer set search_path = public as $$
-- da agenda, só volta à verificação o que foi lido de anotação (obs), e não o que a pessoa ou o portal registrou; a agendada com
-- parecer "nao_agendada" é a que a pessoa confirmou contra o parecer, e a decisão dela prevalece
declare r record; v_url text := (select valor from config_app where chave = 'evento_conferir_url'); n int := 0; feita boolean;
begin
  for r in select e.id, e.caso_id, e.status, e.data_hora, coalesce(e.conferencia, '{}') c, evento_conferir_base(e.caso_id) base
      from eventos e where e.status in ('a_confirmar', 'agendada') and e.data_hora > now() and e.tipo in ('Perícia', 'Avaliação social', 'Audiência')
        and (e.status = 'a_confirmar' or (nullif(trim(e.obs), '') is not null and e.conferencia->>'veredito' is distinct from 'nao_agendada')) order by e.data_hora loop
    if r.status = 'a_confirmar' and evento_no_portal(r.caso_id, r.data_hora) and r.c->>'veredito' is distinct from 'nao_agendada' then
      perform evento_conferir_gravar(r.id, 'agendada', null, 'O portal traz a mesma data e a mesma hora.', null); continue;
    end if;
    feita := coalesce((r.c->>'em')::timestamptz >= (r.c->>'pedido_em')::timestamptz, r.c->>'em' is not null);
    continue when coalesce(v_url, '') = '' or n >= 5 or (feita and r.c->>'base' = r.base)
      or (not feita and ((r.c->>'pedido_em')::timestamptz > now() - interval '10 minutes'
          or ((r.c->>'tentativas')::int >= 5 and (r.c->>'pedido_em')::timestamptz > now() - interval '3 hours')));
    update eventos set conferencia = r.c || jsonb_build_object('pedido_em', now(), 'base', r.base,
      'tentativas', case when feita then 1 else coalesce((r.c->>'tentativas')::int, 0) + 1 end) where id = r.id;
    perform net.http_post(url := v_url, body := jsonb_build_object('evento', r.id), headers := zap_fn_cabecalho(), timeout_milliseconds := 60000);
    n := n + 1;
  end loop;
  return n;
end $$;

do $$
declare v text := pg_get_functiondef('public.evento_conferir_pegar(uuid)'::regprocedure);
begin
  if position('e.status = ''a_confirmar''' in v) = 0 then raise exception 'F1624: âncora de evento_conferir_pegar não encontrada'; end if;
  execute replace(v, 'e.status = ''a_confirmar''', 'e.status in (''a_confirmar'', ''agendada'')');
end $$;

-- "agendada" confirma e corrige a hora; "nao_agendada" tira o efeito do evento já agendado; a dúvida não muda nada
create or replace function public.evento_conferir_gravar(p_ev uuid, p_veredito text, p_hora text, p_motivo text, p_trecho text) returns text
language plpgsql security definer set search_path = public as $$
declare e eventos; novo timestamptz;
begin
  select * into e from eventos where id = p_ev and status in ('a_confirmar', 'agendada') for update;
  if e.id is null or p_veredito not in ('agendada', 'nao_agendada', 'duvida') then return 'nada'; end if;
  novo := e.data_hora;
  -- na agenda, a hora que a pessoa alterou depois da última verificação não muda
  if p_veredito = 'agendada' and (e.status = 'a_confirmar' or (e.data_hora at time zone 'America/Sao_Paulo')::time = '00:00'
       or (e.conferencia->>'quando')::timestamptz = e.data_hora) and p_hora ~ '^([01]\d|2[0-3]):[0-5]\d$' then
    novo := ((e.data_hora at time zone 'America/Sao_Paulo')::date + p_hora::time) at time zone 'America/Sao_Paulo';
    if exists (select 1 from eventos o where o.caso_id = e.caso_id and o.tipo = e.tipo and o.data_hora = novo and o.id <> e.id) then novo := e.data_hora; end if;
  end if;
  update eventos set data_hora = novo, status = case p_veredito when 'agendada' then 'agendada' when 'nao_agendada' then 'a_confirmar' else status end,
    conferencia = (coalesce(conferencia, '{}') - 'trecho') || jsonb_strip_nulls(jsonb_build_object('em', clock_timestamp(), 'veredito', p_veredito, 'quando', novo, 'motivo', left(p_motivo, 400),
      'trecho', left(p_trecho, 400), 'era_agendada', case when p_veredito = 'nao_agendada' and (e.status = 'agendada' or e.conferencia ? 'era_agendada') then true end))
      - case when p_veredito = 'agendada' then 'era_agendada' else '' end
   where id = p_ev;
  return p_veredito;
end $$;
revoke all on function public.evento_conferir_base(uuid) from public, anon, authenticated;
revoke all on function public.evento_conferir_vez() from public, anon, authenticated;
revoke all on function public.evento_conferir_gravar(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.evento_conferir_gravar(uuid, text, text, text, text) to service_role;
