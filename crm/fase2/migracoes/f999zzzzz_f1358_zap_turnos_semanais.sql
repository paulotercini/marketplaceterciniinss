-- F1358 · ZAP-15 (auditoria de 14/12/2026): medição semanal dos turnos do WhatsApp.
-- Turno = cada vez que o cliente volta a escrever, em dia útil do escritório, das 7h às 17h, fora de conversa
-- automática, de despedida (zap_despedida) e do que a IA marcou como sem resposta (plantao:nada, conf:agradeceu).
-- Respondido = primeira saída humana (autor no CRM ou enviada do celular, sem aviso automático) ou a resposta da IA,
-- esta apenas quando o turno não foi passado à equipe (plantao:equipe/advogado). Metas: 80% em 60 min e até 3% sem
-- resposta em 24 h. Dono do turno = quem respondeu ou, sem resposta humana, o atendente atual da conversa.
-- Leitura sob demanda (o Painel da equipe pede ao abrir), nunca no ciclo de 6 s.
create or replace function public.zap_turnos_semanais(p_semanas int default 4)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb; v_ini timestamptz;
begin
  if eu_colab() is not null and not zap_gestor() then raise exception 'painel só para o gestor'; end if;
  v_ini := date_trunc('week', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
           - make_interval(weeks => least(greatest(coalesce(p_semanas, 4), 1), 12) - 1);
  with t as (
    select m.conversa_id, m.momento, c.atendente_id,
           date_trunc('week', m.momento at time zone 'America/Sao_Paulo')::date semana
      from (select conversa_id, seq, momento, direcao, tipo, texto, bot_ia,
                   lag(direcao) over (partition by conversa_id order by momento, seq) ant
              from zap_mensagens where momento >= v_ini and direcao in ('entrada','saida')) m
      join zap_conversas c on c.id = m.conversa_id and not coalesce(c.automatica, false)
     where m.direcao = 'entrada' and m.ant is distinct from 'entrada'
       and dia_util_escritorio((m.momento at time zone 'America/Sao_Paulo')::date)
       and extract(hour from m.momento at time zone 'America/Sao_Paulo') between 7 and 16
       and not zap_despedida(m.tipo, m.texto)
       and coalesce(m.bot_ia, '') not in ('plantao:nada', 'conf:agradeceu')),
  r as (
    select t.*, h.momento resp_h, h.autor_id, ia.momento resp_ia,
           exists (select 1 from zap_mensagens e where e.conversa_id = t.conversa_id and e.direcao = 'entrada'
                      and e.momento >= t.momento and e.momento < coalesce(h.momento, now())
                      and e.bot_ia in ('plantao:equipe', 'plantao:advogado')) passou
      from t
      left join lateral (select s.momento, s.autor_id from zap_mensagens s
                          where s.conversa_id = t.conversa_id and s.momento > t.momento and s.direcao = 'saida'
                            and s.aviso_chave is null and (s.autor_id is not null or not coalesce(s.por_bot, false))
                          order by s.momento, s.seq limit 1) h on true
      left join lateral (select s.momento from zap_mensagens s
                          where s.conversa_id = t.conversa_id and s.momento > t.momento and s.direcao = 'saida'
                            and s.bot_ia in ('plantao:resposta', 'plantao:golpe')
                          order by s.momento, s.seq limit 1) ia on true),
  f as (
    select semana, momento, case when passou then resp_h else least(resp_h, resp_ia) end resp,
           (not passou and resp_ia is not null and resp_ia < coalesce(resp_h, 'infinity')) pela_ia,
           coalesce(case when resp_h is not null then autor_id end, atendente_id) dono
      from r),
  g as (
    select semana, dono, grouping(dono) = 1 total, count(*) turnos,
           count(*) filter (where resp <= momento + interval '60 minutes') em60,
           count(*) filter (where momento < now() - interval '24 hours') maduros,
           count(*) filter (where momento < now() - interval '24 hours'
                              and (resp is null or resp > momento + interval '24 hours')) sem24,
           count(*) filter (where pela_ia) pela_ia
      from f group by grouping sets ((semana), (semana, dono)))
  select jsonb_build_object(
    'semanas', coalesce((select jsonb_agg(jsonb_build_object('semana', semana, 'turnos', turnos, 'em60', em60,
                 'maduros', maduros, 'sem24', sem24, 'pela_ia', pela_ia) order by semana desc)
                 from g where total), '[]'::jsonb),
    'atendentes', coalesce((select jsonb_agg(jsonb_build_object('semana', g.semana, 'id', g.dono,
                 'nome', coalesce(co.nome, 'Sem atendente'), 'turnos', g.turnos, 'em60', g.em60,
                 'maduros', g.maduros, 'sem24', g.sem24, 'pela_ia', g.pela_ia)
                 order by g.semana desc, coalesce(co.nome, 'zzz'))
                 from g left join colaboradores co on co.id = g.dono where not g.total), '[]'::jsonb)
  ) into v;
  return v;
end $$;

revoke execute on function public.zap_turnos_semanais(int) from public, anon;
grant execute on function public.zap_turnos_semanais(int) to authenticated;
