-- F1296 · HON-02 da auditoria: honorários restritos no banco, não apenas na tela.
-- Advogado e administrador veem e mudam tudo. Recepção vê e muda apenas parcela em aberto (o + Honorários e a aba
-- da ficha continuam), e apaga apenas parcela em aberto nunca recebida (refazer parcelas e Desfazer). Pago e
-- cancelado ficam fora do alcance dela. O assistente (conector) não lê nem grava. Toda mudança fica em pagamentos_log.
create or replace function public.pode_ver_honorarios() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from colaboradores where auth_id = auth.uid() and ativo
                and (papel = 'admin' or (cargo = 'advogado' and papel <> 'assistente_ia')));
$$;

drop policy if exists hon_ler on public.pagamentos;
create policy hon_ler on public.pagamentos as restrictive for select to authenticated
  using ((select public.pode_ver_honorarios()) or (status = 'aberto' and not (select public.sou_assistente())));
drop policy if exists hon_mudar on public.pagamentos;
create policy hon_mudar on public.pagamentos as restrictive for update to authenticated
  using ((select public.pode_ver_honorarios()) or (status = 'aberto' and not (select public.sou_assistente())))
  with check (not (select public.sou_assistente()));
drop policy if exists hon_criar on public.pagamentos;
create policy hon_criar on public.pagamentos as restrictive for insert to authenticated
  with check (not (select public.sou_assistente()));
drop policy if exists hon_apagar on public.pagamentos;
create policy hon_apagar on public.pagamentos as restrictive for delete to authenticated
  using ((select public.pode_ver_honorarios())
         or (status = 'aberto' and recebido_por is null and not (select public.sou_assistente())));

create table if not exists public.pagamentos_log (
  id bigint generated always as identity primary key,
  pagamento_id uuid not null,
  acao text not null,
  antes jsonb,
  depois jsonb,
  autor_id uuid,
  em timestamptz not null default now()
);
create index if not exists pagamentos_log_pg on public.pagamentos_log (pagamento_id, em desc);
alter table public.pagamentos_log enable row level security;
drop policy if exists so_colaborador_ativo on public.pagamentos_log;
create policy so_colaborador_ativo on public.pagamentos_log as restrictive for all to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
drop policy if exists log_ler on public.pagamentos_log;
create policy log_ler on public.pagamentos_log for select to authenticated using ((select public.pode_ver_honorarios()));
-- sem política de insert, update ou delete: só o gatilho grava, e ninguém altera o registro

create or replace function public.pagamentos_registra() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into pagamentos_log (pagamento_id, acao, antes, depois, autor_id)
  values (coalesce(new.id, old.id), lower(tg_op),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end,
          (select id from colaboradores where auth_id = auth.uid()));
  return coalesce(new, old);
end $$;
drop trigger if exists pagamentos_registra on public.pagamentos;
create trigger pagamentos_registra after insert or update or delete on public.pagamentos
  for each row execute function public.pagamentos_registra();
