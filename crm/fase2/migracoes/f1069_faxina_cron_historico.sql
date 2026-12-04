-- destrutiva-confirmada: Paulo, 04.12.2026 19:48 UTC (cartão "Apagar e limpar diariamente"; só histórico técnico do cron com mais de 7 dias)
-- F1069 · o histórico do cron passava de 100 mil linhas e era lido inteiro pelo próprio cron
delete from cron.job_run_details where end_time < now() - interval '7 days';
select cron.schedule('faxina-cron', '20 6 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
