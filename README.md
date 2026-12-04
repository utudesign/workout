# gum-app

Your own personal trainer app for iPhone.

- Plan: strength on Mon / Wed / Fri, runs on Tue / Thu / Sat, stretching and a walk on Sunday.
- Every exercise has 2 pictures (start and end), 3 short steps and 1 "Be careful" tip.
- Everything you tap is saved right away. With no internet, it is saved on the phone first and sent to the cloud later.

## Put it on your iPhone

1. Open the app link in **Safari**.
2. Tap the **Share** button (the square with an arrow up).
3. Tap **Add to Home Screen**, then **Add**.
4. Open **gum-app** from your Home Screen and log in.

## Turn on the reminder (5:10 pm, or your own time)

1. Open gum-app from the Home Screen (not from Safari).
2. Go to **Settings** and tap **Turn on reminders**.
3. Tap **Allow**.
4. Tap **Send a test** to check it works.
5. To change the time: **Settings → Reminder → Time** and **Time zone**. It saves by itself.

If no reminder comes, open iPhone **Settings → Notifications → gum-app** and turn on **Allow Notifications**.

## Your data

- **Settings → Download my data** saves a JSON file and a CSV file. Choose **Save to Files**.
- **Settings → Load backup** brings a file back. Nothing is doubled.
- **Settings → Recently deleted** keeps deleted items for 30 days.

## How it is built (for a developer)

- Next.js (App Router, TypeScript), Tailwind, shadcn/ui. Deployed on Vercel.
- Login: Clerk. Data: Supabase (Postgres with Row Level Security; each row belongs to the Clerk user id).
- Offline first: Dexie (IndexedDB) on the phone, then sync to Supabase (`src/lib/sync.ts`).
  Rows have fixed ids, so sending twice never makes a copy. The newest `updated_at` wins.
- Pictures: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense), copied to the Supabase Storage bucket `exercise-images` (`scripts/upload-images.mjs`).
- Reminder: Supabase `pg_cron` calls `/api/cron/remind` every 5 minutes. Each person has their own
  `reminder_time` and `time_zone`; the endpoint sends once per person per day (`reminder_sent` table). Vercel Cron calls `/api/cron/keepalive` once a day so the database does not sleep.
- Database: `supabase/migrations/`.
- Tests: `npm test`.
