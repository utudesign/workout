import { serviceDb } from "@/lib/server/push";

export const dynamic = "force-dynamic";

// Vercel Cron calls this once a day so the free Supabase project never goes to sleep.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "not allowed" }, { status: 401 });
  }
  const db = serviceDb();
  const { error } = await db.from("keepalive").upsert({ id: 1, touched_at: new Date().toISOString() });
  const { count } = await db.from("profile").select("id", { count: "exact", head: true });
  return Response.json({ ok: !error, error: error?.message ?? null, profiles: count, at: new Date().toISOString() });
}
