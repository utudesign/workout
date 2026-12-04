import { createClient } from "@supabase/supabase-js";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const U = "remind_check_user";
const tz = "America/Los_Angeles";
const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
const g = (t) => p.find((x) => x.type === t).value;
const now = `${String(Number(g("hour")) % 24).padStart(2, "0")}:${g("minute")}`;
const date = `${g("year")}-${g("month")}-${g("day")}`;
let ok = true; const check = (n, c) => { console.log(`${c ? "PASS" : "FAIL"}  ${n}`); if (!c) ok = false; };
const call = async () => (await fetch("https://gum-app-black.vercel.app/api/cron/remind")).json();
try {
  await db.from("reminder_sent").delete().eq("user_id", U);
  // Reminder time = a few hours from now -> not sent.
  await db.from("profile").upsert({ user_id: U, id: "me", updated_at: new Date().toISOString(), onboarded: true, start_date: date, reminder_on: true, reminder_time: "03:00", time_zone: tz });
  let r = await call();
  let rows = (await db.from("reminder_sent").select("*").eq("user_id", U)).data;
  check(`time not reached (${tz} now ${now}, set 03:00) -> nothing sent`, rows.length === 0);
  // Reminder time = now in Los Angeles -> sent once.
  await db.from("profile").update({ reminder_time: now, updated_at: new Date().toISOString() }).eq("user_id", U).eq("id", "me");
  r = await call();
  console.log("  answer:", JSON.stringify(r.sent));
  rows = (await db.from("reminder_sent").select("*").eq("user_id", U)).data;
  check(`time reached -> claimed once for ${date} (LA date)`, rows.length === 1 && rows[0].date === date);
  check(`message: ${rows[0]?.info}`, /Today:/.test(rows[0]?.info ?? ""));
  // Called again -> no second reminder.
  await call(); await call();
  rows = (await db.from("reminder_sent").select("*").eq("user_id", U)).data;
  check("called 2 more times -> still only 1 reminder", rows.length === 1);
} finally {
  await db.from("reminder_sent").delete().eq("user_id", U);
  await db.from("profile").delete().eq("user_id", U);
}
console.log(ok ? "\nALL PASS" : "\nSOME FAILED");
