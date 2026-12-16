-- F1332 (15.12.2026) · conferência DJEN × portais sem retrabalho: cada intimação do DJEN com caso é conferida sozinha
-- contra os movimentos que a extensão trouxe ao mesmo caso. Só a intimação sem movimento do portal (falha de captura)
-- vira aviso, pelo monitor de saúde (uma vez por dia). "Conferida" e "Sem recurso" encerram o aviso daquela intimação.
alter table djen_comunicacoes add column if not exists conferencia text
  check (conferencia in ('ok','falha','conferida','sem_recurso'));
create index if not exists djen_falhas on djen_comunicacoes (disponibilizada) where conferencia = 'falha';

create or replace function djen_conferir() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  -- com movimento do portal no caso entre 7 dias antes e agora: captura em dia
  update djen_comunicacoes d set conferencia = 'ok'
   where d.caso_id is not null and coalesce(d.conferencia,'falha') = 'falha'
     and exists (select 1 from andamentos a where a.caso_id = d.caso_id
                  and a.origem in ('pje','esaj','eproc','crps','pat')
                  and a.criado_em >= coalesce(d.disponibilizada, d.criado_em::date) - 7);
  -- sem movimento 3 dias depois da disponibilização: falha (caso encerrado não avisa)
  update djen_comunicacoes d set conferencia = 'falha'
   where d.caso_id is not null and d.conferencia is null and not d.ignorada
     and coalesce(d.disponibilizada, d.criado_em::date) <= (now() at time zone 'America/Sao_Paulo')::date - 3
     and not exists (select 1 from casos k where k.id = d.caso_id and k.fase = 'encerrado');
  select count(*) into n from djen_comunicacoes where conferencia = 'falha';
  return n;
end $$;

-- botões da tela: Conferida (o prazo foi visto) e Sem recurso (decisão do advogado, registrada na ficha)
create or replace function djen_marcar(p_id text, p_marca text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare d djen_comunicacoes;
begin
  if not coalesce(sou_ativo(), false) then raise exception 'sem acesso'; end if;
  if p_marca not in ('conferida','sem_recurso') then raise exception 'marca inválida'; end if;
  update djen_comunicacoes set conferencia = p_marca where id = p_id returning * into d;
  if p_marca = 'sem_recurso' and d.caso_id is not null then
    insert into andamentos (caso_id, autor_id, texto, origem)
    values (d.caso_id, (select id from colaboradores where auth_id = auth.uid()),
      'Sem recurso, por decisão do escritório, quanto à intimação do DJEN de '
      || coalesce(to_char(d.disponibilizada,'DD/MM/YYYY'),'?') || '.', 'app');
  end if;
end $$;
revoke all on function djen_conferir(), djen_marcar(text,text) from public, anon;
grant execute on function djen_marcar(text,text) to authenticated;

-- 5 min depois de cada leitura do DJEN (07:40 e 13:40), em dias úteis
select cron.schedule('djen-conferir', '45 10,16 * * 1-5', 'select public.djen_conferir()');

-- a versão da F1299 passa a se chamar djen_g3_base (o corpo não muda)
do $$ declare b text; begin
  select pg_get_functiondef('public.saude_g3_itens()'::regprocedure) into b;
  execute replace(b, 'saude_g3_itens()', 'djen_g3_base()');
end $$;
revoke all on function djen_g3_base() from public, anon, authenticated;

-- item no monitor: só fica em "atencao" (e avisa) quando há falha
create or replace function saude_g3_itens() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare r jsonb := djen_g3_base(); n int;
begin
  select count(*) into n from djen_comunicacoes where conferencia = 'falha';
  return r || jsonb_build_object('nome','Conferência DJEN × portais','ultimo',null,
    'estado', case when n > 0 then 'atencao' else 'ok' end,
    'detalhe', case when n > 0 then n || ' intimação(ões) do DJEN sem movimento do portal: ver Novidades › Conferir prazo'
               else 'toda intimação do DJEN tem movimento do portal no caso' end);
end $$;
