-- Lote 1 (10.12.2026): as portas do SMBot nunca receberam token (integracao_token sem 'smbot')
-- e ficavam executáveis pela chave anônima. Fechadas a anon e authenticated; o service_role segue.
revoke execute on function smbot_entrada(text,text,text,text,text,boolean,text,text) from public, anon, authenticated;
revoke execute on function smbot_contato(jsonb) from public, anon, authenticated;
