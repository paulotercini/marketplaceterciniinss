-- F1011 (03.12.2026, pedido do Paulo): a confirmação e a resposta ao SIM dizem se o atendimento é
-- presencial, com o endereço, ou por vídeo. {local} vem de zap_confirmacao (p_dados.local).
create or replace function public.zap_conf_preencher(p_txt text, c jsonb)
returns text language sql stable set search_path = public as $$
  select replace(replace(replace(replace(replace(replace(p_txt,
    '{nome}', initcap(split_part(trim(coalesce(c->>'nome', '')), ' ', 1))),
    '{dia}', (array['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'])[extract(dow from (c->>'data')::date)::int + 1]),
    '{data}', to_char((c->>'data')::date, 'DD/MM/YYYY')),
    '{hora}', (split_part(c->>'hora', ':', 1))::int || 'h' || split_part(c->>'hora', ':', 2)),
    '{local}', coalesce(c->>'local', '')),
    '{govbr}', case when lower(c->>'profissional') in ('paulo', 'amanda')
                    then coalesce((select valor from config_app where chave = 'zap_conf_govbr'), '') else '' end);
$$;

update config_app set valor = replace(valor, 'às {hora}', 'às {hora}{local}')
 where chave in ('zap_conf_texto', 'zap_conf_sim') and valor like '%às {hora}%' and valor not like '%{local}%';
