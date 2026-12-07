-- F1133 · rodada com respostas geradas: a sugestão de andamento responde, em simulação, às perguntas reais de clientes
-- sobre o processo (pela data real de cada pergunta), e o verificador confere a resposta gerada. Nada vai ao cliente.
create or replace function public.zap_verificador_gerar(p_rodada int, p_dias int default 120, p_limite int default 40, p_pular int default 0)
returns int language plpgsql security definer set search_path to 'public' as $$
declare r record; n int := 0; v_url text := (select valor from config_app where chave = 'zap_plantao_url');
begin
  for r in
    select m.id, m.conversa_id, m.momento, m.texto from zap_mensagens m join zap_conversas c on c.id = m.conversa_id
     where m.direcao = 'entrada' and m.momento > now() - make_interval(days => p_dias) and c.cliente_id is not null
       and m.texto ~* '(andamento|novidade|alguma not[ií]cia|meu processo|o processo|resultado|saiu o|foi aprovad|concedid|implant)'
     order by m.momento offset p_pular limit p_limite
  loop
    insert into zap_verificador_teste (ref, rodada, pedido, origem) values (r.id, p_rodada,
      net.http_post(url := v_url, headers := zap_fn_cabecalho(), timeout_milliseconds := 150000,
        body := jsonb_build_object('verificar', jsonb_build_object('conversa', r.conversa_id, 'msg', r.id,
                  'ate', r.momento, 'pergunta', r.texto, 'ref', r.id))), 'gerada')
    on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.zap_verificador_gerar(int, int, int, int) from public, anon, authenticated;
