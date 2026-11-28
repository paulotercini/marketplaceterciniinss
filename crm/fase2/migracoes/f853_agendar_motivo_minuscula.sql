-- F853 · motivo em minúscula na frase ao cliente ("para falar sobre a perícia"), pedido do Paulo em 28.11.2026
create or replace function public.agendar_texto(p_nome text, p_com text, p_quando text, p_motivo text, p_data text, p_hora text)
returns text language sql immutable as $$
  select case when extract(hour from now() at time zone 'America/Sao_Paulo') < 12 then 'Bom dia'
              when extract(hour from now() at time zone 'America/Sao_Paulo') < 18 then 'Boa tarde' else 'Boa noite' end
    || ', ' || split_part(trim(coalesce(p_nome, '')), ' ', 1) || '. Sou a assistente virtual do escritório Advocacia Previdenciária.'
    || E'\n\n' || p_com || ' solicitou um atendimento no escritório para ' || lower(left(trim(both '. ' from p_motivo), 1)) || substr(trim(both '. ' from p_motivo), 2) || '.'
    || E'\n\n' || case p_quando
         when 'urgente' then 'Por se tratar de assunto urgente, podemos agendar no primeiro horário disponível?'
         when 'data' then 'O horário reservado é o dia ' || to_char(p_data::date, 'DD/MM') || ', às ' || replace(p_hora, ':', 'h')
                          || '. Podemos agendar o seu atendimento nesse horário?'
         else 'Podemos verificar um dia e horário de sua preferência nos próximos dias?' end
$$;

