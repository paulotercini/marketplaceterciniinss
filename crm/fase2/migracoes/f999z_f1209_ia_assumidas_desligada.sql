-- F1209 · o botão IA de cada advogado começa desligado (Paulo, 12.12.2026)
alter table colaboradores alter column zap_ia_assumidas set default false;
update colaboradores set zap_ia_assumidas = false where zap_ia_assumidas;
