-- Call the reminder endpoint at 21:10 and 22:10 UTC (one of them is 5:10 pm New York time,
-- in summer or winter). The endpoint itself checks the time and only sends once per day.
select cron.unschedule('gum-remind') where exists (select 1 from cron.job where jobname = 'gum-remind');
select cron.schedule(
  'gum-remind',
  '10 21,22 * * *',
  $$select net.http_get('https://gum-app-black.vercel.app/api/cron/remind')$$
);
