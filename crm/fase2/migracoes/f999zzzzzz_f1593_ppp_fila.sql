-- F1593 · o PDF digitalizado traz "à" entre as datas, ou as datas fora de ordem, e o PPP preenchido ficava fora da fila como "em branco".
-- Em branco é apenas o que tem o título do PPP, nenhum período e menos de cinco datas (mesma regra de pppEmBranco, em 67-ppp-analise.js)
create or replace view public.ppp_fila with (security_invoker = on) as
select a.id, a.nome, a.caminho, a.tamanho, a.paginas, a.cliente_id, a.caso_id, a.criado_em, a.ppp_pedido_em
  from public.anexos a left join public.ppp_transcricoes t on t.anexo_id = a.id
 where a.caminho is not null and a.cliente_id is not null and not coalesce(a.oculto, false)
   and (a.tipo ilike '%pdf%' or a.nome ilike '%.pdf')
   and ((a.ppp_pedido_em is not null and (t.id is null or a.ppp_pedido_em > t.criado_em))
     or (t.id is null and a.ppp_nao_lido is null
       and (a.nome ~* '(^|[^a-zà-ú])ppp([^a-zà-ú]|$)|profissiogr' or left(a.texto, 400) ~* 'Perfil Profissiogr.fico Previdenci.rio')
       and (coalesce(a.texto, '') !~* 'Perfil Profissiogr.fico Previdenci.rio' or a.texto ~ '\d{2}/\d{2}/\d{4}\s+[aà](\s|$)'
         or (select count(*) from regexp_matches(a.texto, '\d{2}/\d{2}/\d{4}', 'g')) >= 5)
       and exists (select 1 from public.casos c where c.cliente_id = a.cliente_id and (a.caso_id is null or c.id = a.caso_id) and c.fase <> 'encerrado')));
revoke all on public.ppp_fila from anon, authenticated;
grant select on public.ppp_fila to authenticated;
