-- FinControl 4.0 — banco na nuvem (Supabase).
-- Rode este script UMA vez em: Supabase > SQL Editor > New query > Run.
-- Cada pessoa só enxerga e altera a própria cópia (Row Level Security).

create table if not exists public.fincontrol_snapshots (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  device     text
);

alter table public.fincontrol_snapshots enable row level security;

drop policy if exists "dono le"      on public.fincontrol_snapshots;
drop policy if exists "dono cria"    on public.fincontrol_snapshots;
drop policy if exists "dono altera"  on public.fincontrol_snapshots;
drop policy if exists "dono apaga"   on public.fincontrol_snapshots;

create policy "dono le"     on public.fincontrol_snapshots for select using (auth.uid() = user_id);
create policy "dono cria"   on public.fincontrol_snapshots for insert with check (auth.uid() = user_id);
create policy "dono altera" on public.fincontrol_snapshots for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dono apaga"  on public.fincontrol_snapshots for delete using (auth.uid() = user_id);

-- Limite de tamanho por pessoa (evita abuso do banco gratuito): 5 MB por cópia.
alter table public.fincontrol_snapshots drop constraint if exists fincontrol_snapshots_size;
alter table public.fincontrol_snapshots add constraint fincontrol_snapshots_size check (pg_column_size(data) < 5 * 1024 * 1024);
