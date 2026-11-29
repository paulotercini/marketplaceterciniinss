-- F865 · confirmação de atendimento apagada no celular (Paulo, 29.11.2026): a resposta do cliente não volta ao
-- fluxo da confirmação nem a IA insiste no horário. Antes, o "Bom dia" depois da confirmação apagada virou
-- "Resposta à confirmação" e a IA pediu de novo a presença no atendimento cancelado pela equipe.
create or replace function public.zap_conf_apagada(c zap_conversas) returns boolean
language sql stable set search_path = public as $$
  select exists (select 1 from zap_mensagens a where a.aviso_ref = c.id
                   and a.aviso_chave = 'confirmacao:' || (c.confirmacao->>'evento') and a.apagada_em is not null);
$$;

create or replace function public.zap_conf_remarcando(c zap_conversas) returns boolean
language sql stable set search_path = public as $$
  select c.confirmacao->>'estado' = 'remarcando'
     and (c.confirmacao->>'remarcar_em')::timestamptz > now() - interval '48 hours'
     and not exists (select 1 from zap_mensagens h where h.conversa_id = c.id and h.direcao = 'saida' and not h.por_bot
                       and h.momento > (c.confirmacao->>'remarcar_em')::timestamptz)
     and not zap_conf_apagada(c);
$$;

-- zap_conf_resposta: a confirmação apagada sai do fluxo logo após ler a conversa (edição pontual da definição vigente)
do $$
declare d text := pg_get_functiondef('public.zap_conf_resposta(uuid)'::regprocedure);
        a text := E'select * into c from zap_conversas where id = m.conversa_id;\n';
begin
  if position('zap_conf_apagada' in d) = 0 then
    if position(a in d) = 0 then raise exception 'F865: âncora não encontrada em zap_conf_resposta'; end if;
    execute replace(d, a, a || E'  if zap_conf_apagada(c) then return false; end if;   -- F865\n');
  end if;
end $$;
