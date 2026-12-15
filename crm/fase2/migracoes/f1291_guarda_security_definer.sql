-- F1291 · SEG-02 (lote B2 da auditoria de 14/12/2026): as funções SECURITY DEFINER executáveis por
-- authenticated passam a conferir o chamador. Com sessão de login (auth.uid() presente), só colaborador
-- ativo passa; sem sessão (pg_cron, service_role, postgres) segue como antes.
-- Ficam de fora as funções de identidade usadas nas políticas (sou_*, eu_colab): só revelam o próprio usuário.
-- Idempotente: a marca "F1291-guarda" impede a segunda injeção. Função nova SECURITY DEFINER:
-- começar o corpo com "perform public.exigir_colaborador_ativo();" (plpgsql) ou
-- "select public.exigir_colaborador_ativo();" (sql).

create or replace function public.exigir_colaborador_ativo() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.sou_ativo() then
    raise exception 'acesso negado: colaborador inativo ou sem cadastro' using errcode = '42501';
  end if;
end $$;
revoke execute on function public.exigir_colaborador_ativo() from public, anon;
grant execute on function public.exigir_colaborador_ativo() to authenticated, service_role;

do $$
declare
  f record;
  v_src text;
  v_def text;
  v_n int := 0;
begin
  for f in
    select p.oid, p.proname, l.lanname, p.prosrc
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
     where n.nspname = 'public' and p.prosecdef and p.prokind = 'f'
       and p.prorettype <> 'trigger'::regtype
       and l.lanname in ('plpgsql', 'sql')
       and has_function_privilege('authenticated', p.oid, 'EXECUTE')
       and p.proname not in ('exigir_colaborador_ativo', 'sou_ativo', 'sou_admin', 'sou_titular', 'sou_so_leitura', 'eu_colab')
       and p.prosrc !~ 'F1291-guarda'
       and coalesce(p.prosrc, '') <> ''
  loop
    if f.lanname = 'plpgsql' then
      v_src := regexp_replace(f.prosrc, '\mbegin\M',
        'begin perform public.exigir_colaborador_ativo(); -- F1291-guarda' || chr(10), 'i');
    else
      v_src := 'select public.exigir_colaborador_ativo(); -- F1291-guarda' || chr(10) || f.prosrc;
    end if;
    if v_src = f.prosrc then
      raise notice 'F1291: % sem begin, ficou como estava', f.proname;
      continue;
    end if;
    v_def := pg_get_functiondef(f.oid);
    -- troca só o corpo: a posição do prosrc dentro da definição
    v_def := overlay(v_def placing v_src from position(f.prosrc in v_def) for length(f.prosrc));
    execute v_def;
    v_n := v_n + 1;
  end loop;
  raise notice 'F1291: % funções com a guarda', v_n;
end $$;
