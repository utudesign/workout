import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { buildCalendar, NO_ACTIVITY, type DayActivity, type DayKind } from "@/lib/plan";
import { addDays, DEFAULT_TIME_ZONE, zonedNow } from "@/lib/dates";
import { runPlan } from "@/lib/workouts";

export function serviceDb(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase server key is missing (SUPABASE_SERVICE_ROLE_KEY).");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** VAPID keys for Web Push. Made once and kept in the database (server-only table). */
export async function vapidKeys(db = serviceDb()) {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  const read = async () => {
    const { data, error } = await db.from("app_secrets").select("key,value").in("key", ["vapid_public", "vapid_private"]);
    if (error) throw new Error(error.message);
    const m = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
    return m.vapid_public && m.vapid_private ? { publicKey: m.vapid_public as string, privateKey: m.vapid_private as string } : null;
  };
  const have = await read();
  if (have) return have;
  const k = generateVAPIDKeys();
  await db.from("app_secrets").upsert(
    [{ key: "vapid_public", value: k.publicKey }, { key: "vapid_private", value: k.privateKey }],
    { onConflict: "key", ignoreDuplicates: true }
  );
  return (await read())!;
}

/** "Today: Workout A – 45 minutes" for this user (in their own time zone), or null on rest days. */
export async function todayMessage(db: SupabaseClient, userId: string) {
  const profile = await db.from("profile").select("*").eq("user_id", userId).eq("id", "me").maybeSingle();
  const { date: today } = zonedNow(profile.data?.time_zone || DEFAULT_TIME_ZONE);
  const since = addDays(today, -21);
  const [days, sets, runs] = await Promise.all([
    db.from("workout_days").select("date,kind").eq("user_id", userId).is("deleted_at", null).gte("date", since),
    db.from("set_logs").select("date,section,done").eq("user_id", userId).is("deleted_at", null).eq("done", true).gte("date", since),
    db.from("runs").select("date").eq("user_id", userId).is("deleted_at", null).gte("date", since),
  ]);
  const p = profile.data;
  if (!p || p.reminder_on === false) return null;
  const pinned: Record<string, DayKind> = {};
  for (const d of days.data ?? []) pinned[d.date] = d.kind;
  const activity: Record<string, DayActivity> = {};
  for (const s of sets.data ?? []) {
    const a = (activity[s.date] ??= { ...NO_ACTIVITY });
    if (s.section === "main") a.mainDone++;
    else if (s.section === "belly") a.bellyDone++;
  }
  for (const r of runs.data ?? []) (activity[r.date] ??= { ...NO_ACTIVITY }).runLogged = true;
  const start = p.start_date && p.start_date > since ? p.start_date : since;
  // Start counting weeks from the real start date
  const cal = buildCalendar({ startDate: p.start_date ?? start, end: today, today, pinned, activity });
  const t = cal.find((d) => d.date === today);
  if (!t || t.kind === "rest") return null;
  const minutes = p.minutes ?? 45;
  if (t.kind === "A" || t.kind === "B") return `Today: Workout ${t.kind} – ${minutes} minutes`;
  const run = runPlan(t.kind, t.weekNo, t.easyWeek);
  return t.kind === "run" ? `Today: ${run.title} + belly – 40 minutes` : `Today: ${run.title}`;
}

export async function sendTo(db: SupabaseClient, userId: string, body: string, origin: string) {
  const keys = await vapidKeys(db);
  const { data: subs } = await db.from("push_subscriptions").select("id,endpoint,p256dh,auth").eq("user_id", userId).is("deleted_at", null);
  let sent = 0;
  for (const s of subs ?? []) {
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: "gum-app 💪", body, url: "/" }),
        { vapidDetails: { subject: origin.startsWith("https://") ? origin : "mailto:gum-app@example.com", publicKey: keys.publicKey, privateKey: keys.privateKey }, TTL: 3600 }
      );
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) {
        // This phone's push address is gone. Hide it (soft delete).
        await db.from("push_subscriptions").update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("user_id", userId).eq("id", s.id);
      }
    }
  }
  return sent;
}
