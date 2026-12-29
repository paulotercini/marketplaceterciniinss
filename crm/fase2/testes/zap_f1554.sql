-- F1554 · a saudação do rascunho segue a hora do envio. ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
insert into r values
 ('a1 madrugada enviada de manhã', zap_saudacao_da_hora('Boa noite, Cliente! Tudo bem?', '2026-12-29 13:00+00') = 'Bom dia, Cliente! Tudo bem?'),
 ('a2 nome antes, à tarde', zap_saudacao_da_hora('Dona Cliente, bom dia! Tudo bem?', '2026-12-29 17:00+00') = 'Dona Cliente, boa tarde! Tudo bem?'),
 ('a3 noite', zap_saudacao_da_hora('Bom dia! O laudo saiu.', '2026-12-29 22:30+00') = 'Boa noite! O laudo saiu.'),
 ('a4 sem saudação', zap_saudacao_da_hora('O laudo saiu. Tenha uma boa noite!', '2026-12-29 13:00+00') = 'O laudo saiu. Tenha uma boa noite!'),
 ('a5 mesma hora', zap_saudacao_da_hora('Bom dia, Cliente.', '2026-12-29 13:00+00') = 'Bom dia, Cliente.');
insert into r select 'b1 gatilho no envio do rascunho', count(*) = 1 from pg_trigger where tgname = 'zap_a_rascunho_saudacao' and tgrelid = 'public.zap_mensagens'::regclass;
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
