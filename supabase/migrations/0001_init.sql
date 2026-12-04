-- gum-app database
-- Every user table: (user_id, id) primary key, updated_at from the phone,
-- deleted_at for "soft delete", server_updated_at set by the server (for sync).

create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.gum_touch() returns trigger
language plpgsql as $$
begin
  -- Keep the newest change: ignore an older update that arrives late.
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return old;
  end if;
  new.server_updated_at := clock_timestamp();
  return new;
end $$;

do $$
declare
  t text;
  tables text[] := array[
    'profile','workout_days','set_logs','exercise_feedback','exercise_choices',
    'runs','body_checks','habits','push_subscriptions'
  ];
begin
  foreach t in array tables loop
    execute format($f$
      create table if not exists public.%1$I (
        user_id text not null default (auth.jwt() ->> 'sub'),
        id text not null,
        updated_at timestamptz not null default now(),
        deleted_at timestamptz,
        server_updated_at timestamptz not null default clock_timestamp(),
        primary key (user_id, id)
      );
      create index if not exists %1$s_sync_idx on public.%1$I (user_id, server_updated_at);
      alter table public.%1$I enable row level security;
      drop policy if exists "own rows select" on public.%1$I;
      drop policy if exists "own rows insert" on public.%1$I;
      drop policy if exists "own rows update" on public.%1$I;
      create policy "own rows select" on public.%1$I for select to authenticated
        using (user_id = (select auth.jwt() ->> 'sub'));
      create policy "own rows insert" on public.%1$I for insert to authenticated
        with check (user_id = (select auth.jwt() ->> 'sub'));
      create policy "own rows update" on public.%1$I for update to authenticated
        using (user_id = (select auth.jwt() ->> 'sub'))
        with check (user_id = (select auth.jwt() ->> 'sub'));
      drop trigger if exists gum_touch on public.%1$I;
      create trigger gum_touch before insert or update on public.%1$I
        for each row execute function public.gum_touch();
    $f$, t);
  end loop;
end $$;
-- Note: there is NO delete policy. Rows are never really deleted by the app.

alter table public.profile
  add column if not exists sex text default 'male',
  add column if not exists age int default 40,
  add column if not exists height_cm numeric default 174,
  add column if not exists start_weight_kg numeric default 90,
  add column if not exists goal text,
  add column if not exists equipment text,
  add column if not exists minutes int default 45,
  add column if not exists rest_seconds int default 75,
  add column if not exists reminder_on boolean default true,
  add column if not exists start_date date,
  add column if not exists onboarded boolean default false;

alter table public.workout_days
  add column if not exists date date,
  add column if not exists kind text,
  add column if not exists note text;

alter table public.set_logs
  add column if not exists date date,
  add column if not exists section text,
  add column if not exists exercise_id text,
  add column if not exists set_no int,
  add column if not exists target_reps int,
  add column if not exists target_seconds int,
  add column if not exists reps int,
  add column if not exists seconds int,
  add column if not exists weight_kg numeric,
  add column if not exists done boolean default false,
  add column if not exists done_at timestamptz;

alter table public.exercise_feedback
  add column if not exists date date,
  add column if not exists exercise_id text,
  add column if not exists feeling text,
  add column if not exists all_done boolean,
  add column if not exists weight_kg numeric,
  add column if not exists reps int,
  add column if not exists seconds int,
  add column if not exists easy_week boolean default false;

alter table public.exercise_choices
  add column if not exists slot text,
  add column if not exists exercise_id text;

alter table public.runs
  add column if not exists date date,
  add column if not exists kind text,
  add column if not exists distance_mi numeric,
  add column if not exists seconds int,
  add column if not exists note text;

alter table public.body_checks
  add column if not exists date date,
  add column if not exists weight_kg numeric,
  add column if not exists waist_cm numeric;

alter table public.habits
  add column if not exists date date,
  add column if not exists protein boolean default false,
  add column if not exists water int default 0,
  add column if not exists veggies boolean default false,
  add column if not exists sleep boolean default false;

alter table public.push_subscriptions
  add column if not exists endpoint text,
  add column if not exists p256dh text,
  add column if not exists auth text,
  add column if not exists device text;

-- Server-only tables (no policies = only the server key can use them).
create table if not exists public.reminder_log (
  date date primary key,
  sent_at timestamptz not null default now(),
  info text
);
alter table public.reminder_log enable row level security;

create table if not exists public.app_secrets (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;

create table if not exists public.keepalive (
  id int primary key default 1,
  touched_at timestamptz not null default now()
);
alter table public.keepalive enable row level security;
insert into public.keepalive (id) values (1) on conflict do nothing;

-- Picture bucket (public read; only the server key can upload).
insert into storage.buckets (id, name, public)
values ('exercise-images', 'exercise-images', true)
on conflict (id) do update set public = true;
