-- F1067 · a ponte procura mensagens presas em "enviando" a cada 30 s; sem índice, lia a tabela inteira (maior carga de leitura do banco)
create index if not exists zap_msg_enviando on public.zap_mensagens (id) where status = 'enviando';
