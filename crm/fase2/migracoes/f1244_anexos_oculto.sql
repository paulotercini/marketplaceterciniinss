-- F1244 · documento oculto (plano de autonomia, lote 2): sai das listas da ficha e volta pelo Histórico do caso ou pela lista Ocultos.
alter table public.anexos add column if not exists oculto boolean not null default false;
