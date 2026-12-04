-- F1068 · zap_relogio já roda pela ponte a cada 30 s; o cron por minuto duplicava a carga (sem ponte não há envio)
do $$ begin if exists (select 1 from cron.job where jobname='zap-relogio') then perform cron.unschedule('zap-relogio'); end if; end $$;
