-- F1245 · plano de autonomia, lote 4: exclusão lógica do modelo de mensagem (Configurações), com Desfazer e Histórico
alter table public.modelos_mensagem add column if not exists excluido boolean not null default false;
