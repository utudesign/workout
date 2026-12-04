import { DEFAULT_TIME_ZONE, reminderDue, zonedNow } from "@/lib/dates";
import { sendTo, serviceDb, todayMessage } from "@/lib/server/push";

export const dynamic = "force-dynamic";

// Called by Supabase pg_cron every 5 minutes. Each person has their own reminder time
// and time zone (Settings → Reminder). We send when it is that time for them
// (up to 30 minutes late), and only once per day per person. So calling it often is safe.
export async function GET(req: Request) {
  const db = serviceDb();
  const { data: profiles, error } = await db
    .from("profile")
    .select("user_id, reminder_on, reminder_time, time_zone")
    .eq("id", "me")
    .is("deleted_at", null);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const origin = new URL(req.url).origin;
  const results: Record<string, unknown>[] = [];
  for (const p of profiles ?? []) {
    if (p.reminder_on === false) continue;
    const local = zonedNow(p.time_zone || DEFAULT_TIME_ZONE);
    if (!reminderDue(local, p.reminder_time)) continue;

    // Claim today for this person. If it was already claimed, we sent it before.
    const { data: claimed, error: claimErr } = await db
      .from("reminder_sent")
      .upsert({ user_id: p.user_id, date: local.date }, { onConflict: "user_id,date", ignoreDuplicates: true })
      .select();
    if (claimErr) { results.push({ error: claimErr.message }); continue; }
    if (!claimed?.length) continue;

    const msg = await todayMessage(db, p.user_id);
    const r = msg ? { msg, sent: await sendTo(db, p.user_id, msg, origin) } : { rest: true };
    results.push(r);
    await db.from("reminder_sent").update({ info: JSON.stringify(r).slice(0, 1000) }).eq("user_id", p.user_id).eq("date", local.date);
  }
  return Response.json({ ok: true, checked: profiles?.length ?? 0, sent: results });
}
