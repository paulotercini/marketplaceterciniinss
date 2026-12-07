-- F1129 · rodadas de simulação do verificador (F1128): envia ao zap_plantao respostas reais a perguntas de clientes
-- sobre o processo; nada vai ao cliente. O resultado fica em net._http_response, ligado por zap_verificador_teste.
create table if not exists public.zap_verificador_teste (
  ref uuid not null, rodada int not null, pedido bigint, origem text, criado_em timestamptz default now(),
  primary key (rodada, ref));
alter table public.zap_verificador_teste enable row level security;
drop policy if exists so_colaborador_ativo on public.zap_verificador_teste;
create policy so_colaborador_ativo on public.zap_verificador_teste as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.zap_verificador_teste from anon;

create or replace function public.zap_verificador_simular(p_rodada int, p_dias int default 30, p_limite int default 40, p_pular int default 0)
returns int language plpgsql security definer set search_path to 'public' as $$
declare r record; n int := 0; v_url text := (select valor from config_app where chave = 'zap_plantao_url');
begin
  for r in
    with q as (select m.conversa_id, m.momento, m.texto from zap_mensagens m
               where m.direcao = 'entrada' and m.criado_em > now() - make_interval(days => p_dias)
                 and m.texto ~* '(andamento|novidade|alguma not[ií]cia|meu processo|o processo|resultado|saiu o|foi aprovad|concedid|implant)'),
    a as (select distinct on (s.id) s.id, s.criado_em, s.bot_ia, s.texto, q.texto pergunta, q.conversa_id
          from q join lateral (select * from zap_mensagens s where s.conversa_id = q.conversa_id and s.direcao = 'saida'
                                 and s.momento > q.momento and s.momento < q.momento + interval '1 day' order by s.momento limit 3) s on true
          join zap_conversas c on c.id = q.conversa_id where c.cliente_id is not null)
    select * from a where split_part(texto, 'Atenção ao golpe', 1) ~* '(per[ií]cia|audi[eê]ncia|senten|decis|ac[oó]rd|laudo|implant|conced|deferid|indeferid|julga|pauta|distribu|concluso|recurso|\d{1,2}/\d{1,2}/\d{2,4})'
      and coalesce(bot_ia, '') <> 'plantao:golpe'
    order by criado_em offset p_pular limit p_limite
  loop
    insert into zap_verificador_teste (ref, rodada, pedido, origem) values (r.id, p_rodada,
      net.http_post(url := v_url, headers := zap_fn_cabecalho(), timeout_milliseconds := 120000,
        body := jsonb_build_object('verificar', jsonb_build_object('conversa', r.conversa_id, 'resposta', r.texto,
                  'ate', r.criado_em, 'pergunta', r.pergunta, 'ref', r.id))),
      coalesce(r.bot_ia, 'equipe'))
    on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.zap_verificador_simular(int, int, int, int) from public, anon, authenticated;
