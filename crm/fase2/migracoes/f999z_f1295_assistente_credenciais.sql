-- F1295 · lote B2 da auditoria (CON-02, SEG-06, SEG-24, HON-03/ACE-04)
-- Nome f999z_: precisa rodar depois de f513 (que define cfg_sensivel e sou_titular) na ordem alfabética.
create or replace function public.sou_assistente() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from colaboradores where auth_id = auth.uid() and papel = 'assistente_ia');
$$;

do $$ begin
  if to_regclass('public.credenciais') is not null then
    -- CON-02: o assistente (conector) não lê senha de cliente
    drop policy if exists sem_assistente on public.credenciais;
    create policy sem_assistente on public.credenciais as restrictive for select to authenticated
      using (not (select public.sou_assistente()));
  end if;
  if to_regclass('public.credencial_vis') is not null then
    drop policy if exists sem_assistente on public.credencial_vis;
    create policy sem_assistente on public.credencial_vis as restrictive for select to authenticated
      using (not (select public.sou_assistente()));
    -- SEG-06: registro de visualização só se acrescenta; mudar ou apagar, apenas o administrador
    drop policy if exists vis_sem_mudar on public.credencial_vis;
    create policy vis_sem_mudar on public.credencial_vis as restrictive for update to authenticated
      using ((select public.sou_admin())) with check ((select public.sou_admin()));
    drop policy if exists vis_sem_apagar on public.credencial_vis;
    create policy vis_sem_apagar on public.credencial_vis as restrictive for delete to authenticated
      using ((select public.sou_admin()));
  end if;
end $$;

-- SEG-24: titular exige também papel de administrador
create or replace function public.sou_titular() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from colaboradores where auth_id = auth.uid() and inicial = 'P' and papel = 'admin' and ativo);
$$;

-- HON-03/ACE-04: a transição de níveis passa a ser chave sensível (gravação só pelo administrador)
create or replace function public.cfg_sensivel(p_chave text) returns boolean
language sql immutable as $$
  select p_chave = 'gh_token' or p_chave = 'crm_transicao' or p_chave like 'push\_%'
      or (p_chave like 'zap\_%' and p_chave <> 'zap_comando');
$$;
