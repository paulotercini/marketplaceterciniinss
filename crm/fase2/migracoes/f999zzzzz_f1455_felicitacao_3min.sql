-- F1455 · felicitação de Natal ou Ano Novo (Paulo, 24.12.2026): em todas as conversas, 3 minutos depois da última mensagem,
-- sem o prazo geral nem a janela do advogado. Mesma regra do soFelicitacao (zap_plantao): com pergunta ou pedido, segue o atendimento normal.
create or replace function public.zap_so_felicitacao(p_msg uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  with m as (select conversa_id, seq from zap_mensagens where id = p_msg and direcao = 'entrada'),
  b as (select x.texto from zap_mensagens x, m
         where x.conversa_id = m.conversa_id and x.direcao = 'entrada' and x.seq <= m.seq
           and x.seq > coalesce((select max(s.seq) from zap_mensagens s where s.conversa_id = m.conversa_id
                                   and s.direcao = 'saida' and s.status <> 'rascunho' and s.seq < m.seq), 0))
  select coalesce(bool_or(coalesce(texto, '') ~* '(feliz\s+natal|boas\s+festas|feliz\s+(ano\s+novo|20\d\d)|pr[oó]spero\s+(ano|20\d\d)|ano\s+novo|natal\s+(aben[cç]oado|feliz)|santo\s+natal|um\s+(lindo|aben[cç]oado|maravilhoso)\s+natal)')
     and not bool_or(coalesce(texto, '') ~* '(\?|per[ií]cia|benef[ií]cio|processo|aposent|aux[ií]lio|loas|bpc|inss|atendimento|agend|marcar|consulta|document|pix|pagamento|pagar|parcela|d[uú]vida|preciso|gostaria|poderia|pode me|ajuda|recurso|audi[eê]ncia|valor|dinheiro|golpe|senha|resultado|andamento|liga(r|ção)|retorno|quando)'), false)
  from b
$$;
revoke execute on function public.zap_so_felicitacao(uuid) from public, anon, authenticated;

do $m$
declare d text;
  v_erro constant text := 'F1455: trecho não encontrado; rever os pontos de troca';
  a1 text := $a$where (m.bot_ia = 'plantao:espera' and m.criado_em < now() - make_interval(mins => v_min))$a$;
  a2 text := $a$    elsif r.bot_ia = 'plantao:espera'
          and coalesce(r.texto, '') !~*$a$;
  g1 text := $a$  if c.plantao->>'modo' in ('lead', 'conversa') or zap_plantao_interativa(c.id) then$a$;
begin
  d := pg_get_functiondef('public.zap_plantao_vencidas()'::regprocedure);
  if position('zap_so_felicitacao' in d) = 0 then
    if position(a1 in d) = 0 or position(a2 in d) = 0 then raise exception '%', v_erro; end if;
    d := replace(d, a1, a1 || $b$
               or (m.bot_ia = 'plantao:espera' and m.criado_em < now() - interval '3 minutes' and zap_so_felicitacao(m.id))$b$);
    -- felicitação: antes das janelas; menos de 3 minutos espera, depois segue para a IA (conversa automática ou sem IA fica fora)
    d := replace(d, a2, $b$    elsif r.bot_ia = 'plantao:espera' and zap_so_felicitacao(r.id)
          and not exists (select 1 from zap_conversas c where c.id = r.conversa_id and (c.automatica or c.sem_ia)) then
      if exists (select 1 from zap_mensagens x where x.id = r.id and x.criado_em >= now() - interval '3 minutes') then continue; end if;
      perform zap_plantao_chamar(r.id);
$b$ || a2);
    execute d;
  end if;
  d := pg_get_functiondef('public.zap_plantao_gatilho()'::regprocedure);
  if position('zap_so_felicitacao' in d) = 0 then
    if position(g1 in d) = 0 then raise exception '%', v_erro; end if;
    d := replace(d, g1, $b$  if zap_so_felicitacao(new.id) then   -- F1455 · também na conversa com a IA, espera os 3 minutos
    update zap_mensagens set bot_ia = 'plantao:espera' where id = new.id;
  elsif c.plantao->>'modo' in ('lead', 'conversa') or zap_plantao_interativa(c.id) then$b$);
    execute d;
  end if;
end $m$;
