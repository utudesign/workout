-- Each person picks their own reminder time and time zone.
alter table public.profile
  add column if not exists reminder_time text default '17:10',
  add column if not exists time_zone text default 'America/New_York';

-- One reminder per person per day (in their own time zone). Server only: no policies.
create table if not exists public.reminder_sent (
  user_id text not null,
  date date not null,
  sent_at timestamptz not null default now(),
  info text,
  primary key (user_id, date)
);
alter table public.reminder_sent enable row level security;

-- Check every 5 minutes; the app sends only when it is each person's time.
select cron.unschedule('gum-remind') where exists (select 1 from cron.job where jobname = 'gum-remind');
select cron.schedule(
  'gum-remind',
  '*/5 * * * *',
  $$select net.http_get('https://gum-app-black.vercel.app/api/cron/remind')$$
);
