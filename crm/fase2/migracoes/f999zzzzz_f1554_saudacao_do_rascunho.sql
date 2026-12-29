-- F1554 · o rascunho escrito de madrugada saía com "Boa noite" durante o dia (Paulo, 29.12.2026: "Erros da IA").
-- Ao ser liberado para envio, a saudação de abertura segue a hora de Brasília; o resto do texto não muda.
create or replace function public.zap_saudacao_da_hora(p_texto text, p_quando timestamptz default now()) returns text
language sql stable set search_path = public as $$
  select case when s.m is null then p_texto
    else s.m[1] || case when s.m[2] ~ '^B' then left(h.sd, 1) else lower(left(h.sd, 1)) end || substr(h.sd, 2) || substr(p_texto, length(s.m[1] || s.m[2]) + 1) end
  from (select regexp_match(p_texto, '^((?:[^\s,.!?]+(?: [^\s,.!?]+){0,3}, )?)(bom dia|boa tarde|boa noite)\M', 'i') m) s,
       (select case when x >= 5 and x < 12 then 'Bom dia' when x >= 12 and x < 18 then 'Boa tarde' else 'Boa noite' end sd
          from (select extract(hour from p_quando at time zone 'America/Sao_Paulo') x) q) h
$$;

create or replace function public.zap_rascunho_saudacao() returns trigger
language plpgsql set search_path = public as $$
begin
  new.texto := zap_saudacao_da_hora(new.texto);
  return new;
end $$;
drop trigger if exists zap_a_rascunho_saudacao on public.zap_mensagens;
create trigger zap_a_rascunho_saudacao before update of status on public.zap_mensagens
  for each row when (old.status = 'rascunho' and new.status = 'fila' and new.texto is not null) execute function public.zap_rascunho_saudacao();
