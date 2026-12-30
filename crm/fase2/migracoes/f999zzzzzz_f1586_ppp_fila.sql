-- F1586 · a leitura do PPP passa a ser automática, pela rotina do Claude (assinatura), sem a API (pedido do Paulo, 30.12.2026).
-- ppp_pedido_em: leitura pedida à mão no CRM (outra leitura, ou documento que a fila não pega sozinha)
-- ppp_nao_lido: o motivo de a rotina não ter transcrito (não é PPP, arquivo que não abre); tira o documento da fila
alter table public.anexos add column if not exists ppp_pedido_em timestamptz, add column if not exists ppp_nao_lido text;

-- a fila: o PDF chamado PPP, ou cujo texto começa pelo título do PPP, de cliente com caso aberto e ainda sem leitura. O PPP com
-- texto e sem período é o "PPP em branco" (vício, sem leitura). O documento pedido à mão entra sempre, e primeiro
create or replace view public.ppp_fila with (security_invoker = on) as
select a.id, a.nome, a.caminho, a.tamanho, a.paginas, a.cliente_id, a.caso_id, a.criado_em, a.ppp_pedido_em
  from public.anexos a left join public.ppp_transcricoes t on t.anexo_id = a.id
 where a.caminho is not null and a.cliente_id is not null and not coalesce(a.oculto, false)
   and (a.tipo ilike '%pdf%' or a.nome ilike '%.pdf')
   and ((a.ppp_pedido_em is not null and (t.id is null or a.ppp_pedido_em > t.criado_em))
     or (t.id is null and a.ppp_nao_lido is null
       and (a.nome ~* '(^|[^a-zà-ú])ppp([^a-zà-ú]|$)|profissiogr' or left(a.texto, 400) ~* 'Perfil Profissiogr.fico Previdenci.rio')
       and (length(trim(coalesce(a.texto, ''))) < 50 or a.texto ~ '\d{2}/\d{2}/\d{4}\s+a\M')
       and exists (select 1 from public.casos c where c.cliente_id = a.cliente_id and (a.caso_id is null or c.id = a.caso_id) and c.fase <> 'encerrado')));
revoke all on public.ppp_fila from anon, authenticated;
grant select on public.ppp_fila to authenticated;
