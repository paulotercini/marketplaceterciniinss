-- Meu Dia por horário (aprovado pelo Paulo em 10.12.2026): a hora em que cada pessoa planeja cumprir o item no dia.
-- Fica só no CRM (não vai ao Microsoft To Do); vale para o dia e some no seguinte.
create table if not exists public.meudia_horario (
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  dia date not null,
  chave text not null,          -- k<caso>, t<tarefa> ou tc<tarefa do caso>
  hora text not null check (hora ~ '^[0-2][0-9]:[0-5][0-9]$'),
  criado_em timestamptz not null default now(),
  primary key (colaborador_id, dia, chave)
);
alter table public.meudia_horario enable row level security;
drop policy if exists so_colaborador_ativo on public.meudia_horario;
create policy so_colaborador_ativo on public.meudia_horario for all to authenticated
  using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
  with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo));
