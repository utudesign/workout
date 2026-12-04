// Real-database check: no duplicates, newest change wins, strangers see nothing.
// Run: node --env-file=.env.local scripts/db-check.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const U = "db_check_user";
const id = "2026-12-03:main:goblet_squat:1";
const row = (updated_at, reps) => ({ user_id: U, id, updated_at, date: "2026-12-03", section: "main", exercise_id: "goblet_squat", set_no: 1, reps, done: true });
let ok = true;
const check = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) ok = false; };

try {
  await admin.from("set_logs").delete().eq("user_id", U);
  // Same row sent 3 times (like a phone retrying after bad internet).
  for (let i = 0; i < 3; i++) {
    const { error } = await admin.from("set_logs").upsert(row("2026-12-03T22:00:00Z", 10), { onConflict: "user_id,id" });
    if (error) throw error;
  }
  let { data } = await admin.from("set_logs").select("*").eq("user_id", U);
  check("sent 3 times -> only 1 row", data.length === 1);

  // Newer change arrives.
  await admin.from("set_logs").upsert(row("2026-12-03T22:05:00Z", 12), { onConflict: "user_id,id" });
  // Older change arrives late (from a phone that was offline).
  await admin.from("set_logs").upsert(row("2026-12-03T22:01:00Z", 8), { onConflict: "user_id,id" });
  ({ data } = await admin.from("set_logs").select("*").eq("user_id", U));
  check("late older change is ignored (reps stay 12)", data.length === 1 && data[0].reps === 12);
  check("server_updated_at is set", !!data[0].server_updated_at);

  // Someone without a login sees nothing and can't write.
  const r1 = await anon.from("set_logs").select("*");
  check("no login -> sees 0 rows", (r1.data ?? []).length === 0);
  const r2 = await anon.from("set_logs").insert({ user_id: U, id: "hack", date: "2026-12-03", section: "main", exercise_id: "x", set_no: 1 });
  check("no login -> cannot write", !!r2.error);
} finally {
  await admin.from("set_logs").delete().eq("user_id", U);
}
console.log(ok ? "\nALL PASS" : "\nSOME FAILED");
process.exit(ok ? 0 : 1);
