-- F1574: as listas novas do CRM (Atribuído a mim, Respostas novas, Adiar, Meu Dia e Planejado com todas as datas) começam em 04/01/2027,
-- com o Microsoft To Do ainda em uso até 10/01/2027. Voltar à tela antiga: Configurações, Transição do Microsoft To Do, Primeiro dia das telas novas.
insert into public.config_app (chave, valor) values ('telas_novas_de', '2027-01-04') on conflict (chave) do nothing;

create or replace function public.cfg_sensivel(p_chave text) returns boolean
language sql immutable as $$
  select p_chave = 'gh_token' or p_chave = 'crm_transicao' or p_chave like 'push\_%'
      or (p_chave like 'zap\_%' and p_chave <> 'zap_comando')
      or p_chave in ('todo_transicao_ate', 'trava_massa_liberada', 'graph_estado', 'anotar_novo', 'telas_novas_de');
$$;
