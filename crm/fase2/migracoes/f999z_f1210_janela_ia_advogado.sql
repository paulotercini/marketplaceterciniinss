-- F1210 · janela do botão IA do advogado (Paulo, 12.12.2026): tempo sem resposta no expediente e fora dele,
-- silêncio depois de mensagem do advogado, assuntos; golpe, urgência e agendamento vão à IA de imediato
alter table colaboradores add column if not exists zap_ia_cfg jsonb not null
  default '{"exp_min":120,"fora_min":30,"silencio":"dia","assuntos":{"agenda":true,"andamento":true,"documentos":true,"consulta":true,"honorarios":false}}'::jsonb;

-- 'agora' (a IA segue), 'esperar' (ainda no prazo do advogado), 'calar' (o advogado conduz) ou null (regra geral)
create or replace function public.zap_ia_adv_estado(p_conversa uuid, p_momento timestamptz, p_texto text)
returns text language plpgsql stable security definer set search_path to 'public' as $$
declare k colaboradores; v_cfg jsonb; v_min int; v_sil interval;
begin
  select co.* into k from zap_conversas c join colaboradores co on co.id = c.atendente_id where c.id = p_conversa;
  if not found or not coalesce(k.zap_ia_assumidas, false) or k.zap_offline_desde is not null then return null; end if;
  if coalesce(p_texto, '') ~* '(golpe|pix|ligaram|liga[cç][aã]o|urgen|socorro|prazo|agend|marcar|remarc|desmarc|cancel|hor[aá]rio|consulta|per[ií]cia|audi[eê]ncia)' then
    return 'agora';
  end if;
  v_cfg := coalesce(k.zap_ia_cfg, '{}'::jsonb);
  v_sil := case coalesce(v_cfg->>'silencio', 'dia') when '4h' then interval '4 hours' when '24h' then interval '24 hours' else null end;
  if exists (select 1 from zap_mensagens x where x.conversa_id = p_conversa and x.direcao = 'saida' and not x.por_bot
               and x.autor_id = k.id and x.momento < p_momento
               and (case when v_sil is null
                         then (x.momento at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date
                         else x.momento > now() - v_sil end)) then
    return 'calar';
  end if;
  v_min := case when zap_no_horario() then coalesce((v_cfg->>'exp_min')::int, 120) else coalesce((v_cfg->>'fora_min')::int, 30) end;
  if v_min <= 0 then return 'calar'; end if;   -- "nunca"
  if p_momento > now() - make_interval(mins => v_min) then return 'esperar'; end if;
  return 'agora';
end $$;
revoke execute on function public.zap_ia_adv_estado(uuid, timestamptz, text) from public, anon, authenticated;

create or replace function public.zap_minha_ia_cfg(p_cfg jsonb)
returns void language sql security definer set search_path to 'public' as $$
  update colaboradores set zap_ia_cfg = coalesce(zap_ia_cfg, '{}'::jsonb) || p_cfg where auth_id = auth.uid() and ativo
$$;
revoke execute on function public.zap_minha_ia_cfg(jsonb) from public, anon;
grant execute on function public.zap_minha_ia_cfg(jsonb) to authenticated;

do $do$
declare d text := pg_get_functiondef('public.zap_plantao_vencidas()'::regprocedure);
        b text;
        a text := $a$    elsif exists (select 1 from zap_conversas c where c.id = r.conversa_id and (c.automatica or c.sem_ia)) then$a$;
begin
  if position('zap_ia_adv_estado' in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'F1210: trecho do zap_plantao_vencidas não encontrado'; end if;
  d := replace(d, a, $b$    elsif r.bot_ia = 'plantao:espera' and zap_ia_adv_estado(r.conversa_id, r.momento, r.texto) = 'esperar' then
      continue;   -- F1210 · ainda no prazo do advogado
    elsif r.bot_ia = 'plantao:espera' and zap_ia_adv_estado(r.conversa_id, r.momento, r.texto) = 'calar' then
      update zap_mensagens set bot_ia = 'plantao:advogado' where id = r.id;
$b$ || a);
  -- golpe, urgência e agendamento na conversa do advogado com a IA ligada: em 1 minuto, não nos 20 gerais
  b := $c$            order by m.criado_em loop$c$;
  if position(b in d) = 0 then raise exception 'F1210: ordem do zap_plantao_vencidas não encontrada'; end if;
  d := replace(d, b, $c$               or (m.bot_ia = 'plantao:espera' and m.criado_em < now() - interval '1 minute'
                   and zap_ia_adv_estado(m.conversa_id, m.momento, m.texto) = 'agora')
$c$ || b);
  execute d;
end $do$;
