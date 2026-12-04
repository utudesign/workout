import { newYorkNow } from "@/lib/dates";
import { sendTo, serviceDb, todayMessage } from "@/lib/server/push";

export const dynamic = "force-dynamic";

// Called by Supabase pg_cron at 21:10 and 22:10 UTC (one of them is 5:10 pm in New York,
// summer or winter). It only sends between 5:00 and 5:40 pm New York time, once a day.
// So calling it more often is safe.
export async function GET(req: Request) {
  const ny = newYorkNow();
  const minutes = ny.hour * 60 + ny.minute;
  if (minutes < 17 * 60 || minutes > 17 * 60 + 40) {
    return Response.json({ skipped: "not 5:10 pm in New York", ny });
  }
  const db = serviceDb();
  const { data: claimed, error } = await db.from("reminder_log").upsert({ date: ny.date }, { onConflict: "date", ignoreDuplicates: true }).select();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!claimed?.length) return Response.json({ skipped: "already sent today", ny });

  const { data: profiles } = await db.from("profile").select("user_id").eq("id", "me").is("deleted_at", null);
  const origin = new URL(req.url).origin;
  const results: Record<string, unknown>[] = [];
  for (const p of profiles ?? []) {
    const msg = await todayMessage(db, p.user_id);
    if (!msg) { results.push({ rest: true }); continue; }
    results.push({ msg, sent: await sendTo(db, p.user_id, msg, origin) });
  }
  await db.from("reminder_log").update({ info: JSON.stringify(results).slice(0, 2000) }).eq("date", ny.date);
  return Response.json({ ok: true, ny, results });
}
