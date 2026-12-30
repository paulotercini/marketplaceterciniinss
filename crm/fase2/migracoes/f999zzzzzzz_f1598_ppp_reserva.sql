-- F1598 · a rodada que recebe o PPP o reserva por 1 hora, o prazo do endereço do PDF; as outras recebem os seguintes
alter table public.anexos add column if not exists ppp_lendo_em timestamptz;
create or replace view public.ppp_fila with (security_invoker = on) as
select a.id, a.nome, a.caminho, a.tamanho, a.paginas, a.cliente_id, a.caso_id, a.criado_em, a.ppp_pedido_em, a.ppp_lendo_em
  from public.anexos a left join public.ppp_transcricoes t on t.anexo_id = a.id
 where a.caminho is not null and a.cliente_id is not null and not coalesce(a.oculto, false)
   and (a.tipo ilike '%pdf%' or a.nome ilike '%.pdf')
   and ((a.ppp_pedido_em is not null and (t.id is null or a.ppp_pedido_em > t.criado_em))
     or (t.id is null and a.ppp_nao_lido is null
       and (a.nome ~* '(^|[^a-zà-ú])ppp([^a-zà-ú]|$)|profissiogr' or left(a.texto, 400) ~* 'Perfil Profissiogr.fico Previdenci.rio')
       and (coalesce(a.texto, '') !~* 'Perfil Profissiogr.fico Previdenci.rio' or a.texto ~ '\d{2}/\d{2}/\d{4}\s+[aà](\s|$)'
         or (select count(*) from regexp_matches(a.texto, '\d{2}/\d{2}/\d{4}', 'g')) >= 5)
       and exists (select 1 from public.casos c where c.cliente_id = a.cliente_id and (a.caso_id is null or c.id = a.caso_id) and c.fase <> 'encerrado')));
create or replace view public.ppp_segunda_fila with (security_invoker = on) as
select a.id, a.nome, a.caminho, a.tamanho, a.paginas, a.cliente_id, t.id as transcricao_id, t.segunda_pedida_em, t.criado_em, a.ppp_lendo_em
  from public.anexos a join public.ppp_transcricoes t on t.anexo_id = a.id
 where a.caminho is not null and not coalesce(a.oculto, false) and t.estado = 'a conferir' and t.segunda is null
   and (a.ppp_pedido_em is null or a.ppp_pedido_em <= t.criado_em)
   and (t.segunda_pedida_em is not null or t.criado_em < now() - interval '1 hour');
