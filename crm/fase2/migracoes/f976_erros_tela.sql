-- F976 (01.12.2026): erros de tela do CRM, gravados pelo navegador, lidos pela equipe ativa.
create table if not exists public.erros_tela (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  usuario uuid default auth.uid(),
  mensagem text check (length(mensagem) <= 1000),
  onde text check (length(onde) <= 1000),
  tela text check (length(tela) <= 200),
  navegador text check (length(navegador) <= 300)
);
alter table public.erros_tela enable row level security;
drop policy if exists erros_tela_gravar on public.erros_tela;
create policy erros_tela_gravar on public.erros_tela for insert to anon, authenticated with check (true);
drop policy if exists erros_tela_ler on public.erros_tela;
create policy erros_tela_ler on public.erros_tela for select to authenticated using ((select sou_ativo()));
revoke update, delete on public.erros_tela from anon, authenticated;
grant insert on public.erros_tela to anon, authenticated;
