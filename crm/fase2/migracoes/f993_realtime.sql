-- F993 · o CRM recebe pelo Realtime as mudanças destas tabelas (o RLS continua valendo para cada colaborador)
do $$ declare t text; begin
  foreach t in array array['andamentos','anexos','casos','eventos'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t)
    then execute format('alter publication supabase_realtime add table public.%I', t); end if;
  end loop; end $$;
