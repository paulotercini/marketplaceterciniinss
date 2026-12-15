-- F1290 · lote B1 da auditoria independente de 14/12/2026 (contenção de segurança).
-- SEG-01: acervo (storage) só para colaborador ativo; conta nova só para e-mail já cadastrado em colaboradores.
-- SEG-05: colaborador inativado perde o login (banned_until), reativado recupera.
-- SEG-03: as duas rotinas que chamavam o plantão e a confirmação sem x-crm-segredo passam a mandá-lo;
--         a exigência (zap_fn_segredo) liga sozinha em 22/12/2026, 08h de Brasília, depois de uma semana útil.

-- 1 · SEG-01, storage: política RESTRICTIVE, como a so_colaborador_ativo das tabelas (F825).
-- O bucket público "fundos" segue servido pela URL pública, que não passa por RLS.
drop policy if exists so_colaborador_ativo on storage.objects;
create policy so_colaborador_ativo on storage.objects as restrictive for all to public
  using (public.sou_ativo()) with check (public.sou_ativo());

-- 2 · SEG-01, cadastro aberto: o painel segue com cadastro aberto (decisão do Paulo, 15.12); o banco
-- recusa conta cujo e-mail não esteja em colaboradores. Colaborador novo: cadastrar a linha antes do login.
create or replace function public.auth_so_colaborador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- só o cadastro pelo Auth (supabase_auth_admin); SQL do administrador passa
  if session_user = 'supabase_auth_admin'   -- security definer troca o current_user; a conexão do Auth não
     and not exists (select 1 from public.colaboradores c where lower(c.email) = lower(new.email)) then
    raise exception 'cadastro fechado: e-mail não pertence a colaborador do escritório';
  end if;
  return new;
end $$;
revoke execute on function public.auth_so_colaborador() from public, anon, authenticated;
drop trigger if exists auth_so_colaborador on auth.users;
create trigger auth_so_colaborador before insert on auth.users
  for each row execute function public.auth_so_colaborador();

-- 3 · SEG-05: inativar bane o login (e a renovação da sessão); reativar devolve.
create or replace function public.colaborador_login_conforme_ativo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.auth_id is not null then
    update auth.users set banned_until = case when new.ativo then null else 'infinity'::timestamptz end
     where id = new.auth_id;
  end if;
  return new;
end $$;
revoke execute on function public.colaborador_login_conforme_ativo() from public, anon, authenticated;
drop trigger if exists colaborador_login_conforme_ativo on public.colaboradores;
create trigger colaborador_login_conforme_ativo after insert or update of ativo, auth_id on public.colaboradores
  for each row execute function public.colaborador_login_conforme_ativo();
update auth.users u set banned_until = 'infinity'::timestamptz
  from public.colaboradores c where c.auth_id = u.id and not c.ativo;

-- 4 · SEG-03: mesma troca da F515 nas funções criadas depois dela (zap_cobranca_vez, zap_conf_disparar).
do $$
declare
  f record;
  v_fixo constant text := $h$'{"Content-Type":"application/json"}'::jsonb$h$;
begin
  for f in
    select pg_get_functiondef(p.oid) as def
      from pg_proc p join pg_namespace s on s.oid = p.pronamespace
     where s.nspname = 'public' and p.prokind = 'f'
       and pg_get_functiondef(p.oid) ~ 'net\.http_post'
       and pg_get_functiondef(p.oid) ~ 'zap_[a-z_]*_url'
       and position(v_fixo in pg_get_functiondef(p.oid)) > 0
  loop
    execute replace(f.def, v_fixo, 'zap_fn_cabecalho()');
  end loop;
end $$;

-- 22/12/2026 11:00 UTC: liga a exigência do segredo e apaga o próprio agendamento.
select cron.schedule('f1290-liga-segredo', '0 11 22 12 *',
  $c$update public.config_app set valor = 'sim' where chave = 'zap_fn_segredo';
     select cron.unschedule('f1290-liga-segredo');$c$);
