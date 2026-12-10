-- F1178 (10.12.2026) · Futura com contribuição: o aviso mensal do plano de contribuições (zap-qualidade, primeiro dia
-- útil do mês de cada pagamento) passa a dizer a finalidade do pagamento, pelo marcador {finalidade} do modelo. Sem
-- mudança de tabela; a função é a mesma de schema_qualidade.sql. O modelo troca a frase fixa pelo marcador (quem já
-- tirou a frase fica como está; sem o marcador, a função troca a frase antiga) e a descrição deixa de falar só da
-- qualidade de segurado.
update zap_avisos set texto = replace(texto, 'para manter a sua qualidade de segurado', '{finalidade}')
 where chave = 'qualidade_pagamento' and position('{finalidade}' in texto) = 0;
update zap_avisos set descricao = 'Pagamento do plano de contribuições — 1º dia útil do mês do pagamento'
 where chave = 'qualidade_pagamento' and descricao = 'Manutenção da qualidade de segurado — 1º dia útil do mês do pagamento';
create or replace function zap_gerar_avisos_qualidade(p_hoje date default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare r record; a record; v_conv uuid; v_txt text; v_fim text; n integer := 0; v_hoje date; v_mes date;
begin
  if coalesce((select valor from config_app where chave='zap_avisos_ligado'),'sim') <> 'sim' then return 0; end if;
  if p_hoje is null and not zap_no_horario() then return 0; end if;
  v_hoje := coalesce(p_hoje, (now() at time zone 'America/Sao_Paulo')::date);
  if v_hoje <> qualidade_primeiro_util(v_hoje) then return 0; end if;
  v_mes := date_trunc('month', v_hoje)::date;
  select * into a from zap_avisos where chave = 'qualidade_pagamento' and ativo;
  if not found then return 0; end if;
  for r in
    select q as pl, c.nome, c.telefone
      from qualidade_planos q join clientes c on c.id = q.cliente_id
     where q.ativo and q.aviso_zap and coalesce(c.telefone,'') <> ''
       and qualidade_paga_no_mes(q, v_mes)
  loop
    v_conv := zap_abrir(r.telefone, r.nome);
    v_txt := zap_texto_aviso(a.texto, r.nome,
      (qualidade_vencimento(r.pl, v_mes)::timestamp at time zone 'America/Sao_Paulo'));
    v_txt := replace(replace(v_txt, '{codigo}',
        case when (r.pl).codigo = 'MEI' then 'DAS do MEI' else coalesce('GPS ' || nullif(nullif((r.pl).codigo,''),'outro'), 'do INSS') end),
      '{valor}', coalesce(', no valor de R$ ' || replace(to_char((r.pl).valor, 'FM999990.00'), '.', ','), ''));
    -- F1178 · o aviso diz para que serve o pagamento: o marcador {finalidade} do modelo; no modelo antigo, sem o
    -- marcador, a frase da qualidade de segurado é trocada
    v_fim := case coalesce((r.pl).finalidade, 'qualidade')
      when 'aposentadoria' then 'para alcançar a sua aposentadoria'
      when 'carencia' then 'para completar a sua carência'
      when 'complementacao' then 'para complementar as suas contribuições'
      when 'indenizacao' then 'para indenizar o período em atraso'
      else 'para manter a sua qualidade de segurado' end;
    v_txt := case when position('{finalidade}' in v_txt) > 0 then replace(v_txt, '{finalidade}', v_fim)
                  else replace(v_txt, 'para manter a sua qualidade de segurado', v_fim) end;
    begin
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, aviso_chave, aviso_ref)
      values (v_conv, 'saida', true, v_txt, case when a.revisar then 'rascunho' else 'fila' end,
              'qualidade:' || to_char(v_hoje, 'YYYY-MM'), (r.pl).id);
      n := n + 1;
    exception when unique_violation then null;   -- este pagamento já foi lembrado
    end;
  end loop;
  return n;
end $$;
revoke all on function zap_gerar_avisos_qualidade(date) from public;
grant execute on function zap_gerar_avisos_qualidade(date) to authenticated;
