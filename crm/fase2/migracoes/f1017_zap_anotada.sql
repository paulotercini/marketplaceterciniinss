-- F1017 · Anotar pelo WhatsApp (aprovado pelo Paulo em 03.12.2026): as mensagens que a equipe resumiu
-- à mão numa anotação ficam marcadas, e o resumo automático das 22h não as repete.
alter table public.zap_mensagens add column if not exists anotada_em timestamptz;

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.zap_resumo_pegar(uuid,date)'::regprocedure);
  n := replace(d, $r$and m.apagada_em is null
$r$, $r$and m.apagada_em is null and m.anotada_em is null
$r$);
  if n <> d then execute n; end if;
end $$;
