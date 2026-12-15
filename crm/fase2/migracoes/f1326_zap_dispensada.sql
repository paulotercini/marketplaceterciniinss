-- F1326 · Dispensar: a conversa lida e sem resposta sai das Novas sem responder, até o cliente escrever de novo (decisão do Paulo, 15.12.2026)
alter table public.zap_conversas add column if not exists dispensada_em timestamptz;
