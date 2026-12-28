-- F1533 · a DCB do cartão de honorários (Pagamentos) do mesmo NB de um caso em andamento não gera segundo aviso ao cliente.
-- Acrescenta a condição à função em produção, sem reescrevê-la. Pode rodar de novo.
do $m$
declare d text := pg_get_functiondef('public.zap_gerar_avisos(date)'::regprocedure);
        alvo text := 'and k.dcb = v_hoje + a.dias_antes';
begin
  if position('x.dcb = k.dcb' in d) > 0 then return; end if;
  if position(alvo in d) = 0 then raise exception 'F1533: zap_gerar_avisos mudou, condição da DCB não localizada'; end if;
  execute replace(d, alvo, alvo || $c$
                  and not (k.fase = 'pagamento' and exists (select 1 from casos x where x.cliente_id = k.cliente_id and x.id <> k.id
                    and x.fase not in ('pagamento','encerrado') and x.dcb = k.dcb
                    and regexp_replace(x.nb,'\D','','g') = regexp_replace(k.nb,'\D','','g')))$c$);
end $m$;
