"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useAuth, useClerk } from "@clerk/nextjs";
import { useLiveQuery } from "dexie-react-hooks";
import { Bell, CloudUpload, Download, Upload, Undo2, Smartphone, Info, LogOut, RefreshCw, User, Dumbbell } from "lucide-react";
import { EQUIPMENT_INFO, EXERCISES, type Equipment } from "@/data/exercises";
import { DEFAULT_REMINDER_TIME, DEFAULT_TIME_ZONE, daysBetween, deviceTimeZone, isTimeZone, niceClock, niceTimeZone, shortDate, timeAgo, todayKey } from "@/lib/dates";
import { exportAll, importBackup, saveFile, toCsv } from "@/lib/backup";
import { restore, save } from "@/lib/store";
import { getSyncState, pendingCount, subscribeSync, syncNow } from "@/lib/sync";
import { isStandalone, sendTest, turnOnReminders } from "@/lib/push-client";
import type { AppData } from "@/lib/useData";
import type { TableName } from "@/lib/tables";
import { cn } from "@/lib/utils";
import { Card, NumberBox } from "../bits";
import { Pictures } from "../Pictures";
import { Button } from "../ui/button";

function Section({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2 text-2xl font-bold"><Icon className="size-7" /> {title}</div>
      {children}
    </Card>
  );
}

export function EquipmentPicker({ value, onPick }: { value: Equipment | null; onPick: (e: Equipment) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {(Object.keys(EQUIPMENT_INFO) as Equipment[]).map((k) => (
        <button key={k} onClick={() => onPick(k)} className={cn("overflow-hidden rounded-2xl text-left ring-2", value === k ? "ring-primary" : "ring-transparent bg-background")}>
          <Pictures dbId={EQUIPMENT_INFO[k].picture} rounded="rounded-none" auto={false} />
          <div className={cn("p-3", value === k && "bg-primary text-primary-foreground")}>
            <div className="text-xl font-bold">{EQUIPMENT_INFO[k].title}</div>
            <div className="text-base opacity-80">{EQUIPMENT_INFO[k].text}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

function deletedGroups(data: AppData) {
  const groups = new Map<string, { stamp: string; items: { table: TableName; id: string; date?: string }[] }>();
  for (const [table, rows] of Object.entries(data.all) as [TableName, { id: string; deleted_at: string | null; date?: string }[]][]) {
    for (const r of rows) {
      if (!r.deleted_at || daysBetween(r.deleted_at.slice(0, 10), todayKey()) > 30) continue;
      const g = groups.get(r.deleted_at) ?? { stamp: r.deleted_at, items: [] };
      g.items.push({ table, id: r.id, date: r.date });
      groups.set(r.deleted_at, g);
    }
  }
  return [...groups.values()].sort((a, b) => b.stamp.localeCompare(a.stamp)).map((g) => {
    const date = g.items.find((i) => i.date)?.date;
    const tables = new Set(g.items.map((i) => i.table));
    let label = "Item";
    if (tables.has("body_checks")) label = `Weekly check (${date ? shortDate(date) : ""})`;
    else if (tables.has("set_logs") || tables.has("runs") || tables.has("workout_days")) label = `Workout on ${date ? shortDate(date) : ""}`;
    else if (tables.has("push_subscriptions")) label = "Reminder device";
    return { ...g, label };
  });
}

const COMMON_ZONES = [
  "America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles",
  "America/Anchorage", "Pacific/Honolulu", "Europe/London", "Europe/Berlin", "Asia/Ulaanbaatar", "Asia/Tokyo", "Australia/Sydney",
];
function timeZoneList(current: string, device: string): string[] {
  let all: string[] = [];
  try { all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []; } catch {}
  return [...new Set([current, device, ...COMMON_ZONES, ...all])].filter(isTimeZone).sort();
}

function ReminderTime({ time, zone, onChange }: { time: string; zone: string; onChange: (f: Record<string, unknown>) => void }) {
  const device = deviceTimeZone();
  const zones = timeZoneList(zone, device);
  return (
    <div className="mt-3 grid gap-3">
      <label className="grid gap-1 text-lg">
        <span className="font-semibold">Time</span>
        <input
          type="time"
          value={time}
          onChange={(e) => e.target.value && onChange({ reminder_time: e.target.value })}
          className="h-14 rounded-xl border border-border bg-background px-4 text-2xl font-bold [color-scheme:dark]"
        />
      </label>
      <label className="grid gap-1 text-lg">
        <span className="font-semibold">Time zone</span>
        <select
          value={zone}
          onChange={(e) => onChange({ time_zone: e.target.value })}
          className="h-14 rounded-xl border border-border bg-background px-3 text-lg [color-scheme:dark]"
        >
          {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
        </select>
      </label>
      {zone !== device && (
        <Button size="big" variant="secondary" onClick={() => onChange({ time_zone: device })}>
          Use this phone&apos;s time zone ({niceTimeZone(device)})
        </Button>
      )}
    </div>
  );
}

export function SettingsScreen({ data }: { data: AppData }) {
  const p = data.profile;
  const sync = useSyncExternalStore(subscribeSync, getSyncState, getSyncState);
  const pending = useLiveQuery(() => pendingCount(), [], 0);
  const { getToken } = useAuth();
  const clerk = useClerk();
  const [msg, setMsg] = useState("");
  const [pushMsg, setPushMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const setP = (f: Record<string, unknown>) => save("profile", "me", f);
  const groups = deletedGroups(data);
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-black">Settings</h1>

      <Section icon={CloudUpload} title="Saving">
        <div className="text-lg">Last saved to cloud:</div>
        <div className="text-2xl font-bold">{timeAgo(sync.lastSyncedAt)}</div>
        <div className="mt-2 text-lg text-muted-foreground">
          {pending ? `${pending} change${pending > 1 ? "s" : ""} waiting to sync.` : "Everything is saved in the cloud."}
          {!sync.online && " No internet now. Your data is safe on this phone."}
        </div>
        {sync.error && sync.online && <div className="mt-1 text-base text-warn">Will try again soon. ({sync.error})</div>}
        <Button size="big" variant="secondary" className="mt-3 w-full" onClick={() => syncNow()}><RefreshCw className={cn(sync.syncing && "animate-spin")} /> Sync now</Button>
      </Section>

      <Section icon={User} title="About me">
        <div className="grid grid-cols-2 gap-4">
          <NumberBox label="Age" value={p?.age ?? 40} onChange={(v) => setP({ age: Math.round(v) })} />
          <NumberBox label="Height (cm)" value={Number(p?.height_cm ?? 174)} onChange={(v) => setP({ height_cm: v })} wide />
          <NumberBox label="Start weight (kg)" value={Number(p?.start_weight_kg ?? 90)} step={0.5} onChange={(v) => setP({ start_weight_kg: v })} wide />
          <NumberBox label="Rest (seconds)" value={p?.rest_seconds ?? 75} step={15} onChange={(v) => setP({ rest_seconds: Math.round(v) })} wide />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {(["male", "female"] as const).map((s) => (
            <button key={s} onClick={() => setP({ sex: s })} className={cn("h-12 rounded-xl text-lg font-semibold", (p?.sex ?? "male") === s ? "bg-primary text-primary-foreground" : "bg-muted")}>{s === "male" ? "Man" : "Woman"}</button>
          ))}
        </div>
        <label className="mt-4 block text-lg">My goal
          <textarea defaultValue={p?.goal ?? ""} onBlur={(e) => setP({ goal: e.target.value })} rows={2} className="mt-1 w-full rounded-xl bg-background p-3 text-lg ring-1 ring-border" />
        </label>
        <p className="mt-2 text-base text-muted-foreground">Training: every day, max {p?.minutes ?? 45} minutes. I can run 2 miles a day.</p>
      </Section>

      <Section icon={Dumbbell} title="My equipment">
        <EquipmentPicker value={(p?.equipment ?? null) as Equipment | null} onPick={(e) => setP({ equipment: e })} />
      </Section>

      <Section icon={Bell} title="Reminder">
        <p className="text-lg">
          On workout days at <b>{niceClock(p?.reminder_time || DEFAULT_REMINDER_TIME)}</b> ({niceTimeZone(p?.time_zone || DEFAULT_TIME_ZONE)} time) you get: “Today: Workout A – 45 minutes”.
        </p>
        <ReminderTime time={p?.reminder_time || DEFAULT_REMINDER_TIME} zone={p?.time_zone || DEFAULT_TIME_ZONE} onChange={setP} />
        <p className="mt-1 text-base text-muted-foreground">{data.subs.length ? `Reminders are on for ${data.subs.length} device(s).` : "Reminders are off on this phone."}</p>
        <div className="mt-3 grid gap-2">
          <Button size="big" onClick={async () => { const r = await turnOnReminders().catch((e) => String(e)); setPushMsg(r === "ok" ? "Reminders are on! ✅" : r); }}>
            <Bell /> Turn on reminders
          </Button>
          {data.subs.length > 0 && (
            <>
              <Button size="big" variant="secondary" onClick={async () => setPushMsg(await sendTest(await getToken()))}>Send a test reminder</Button>
              <label className="flex items-center justify-between rounded-xl bg-background p-3 text-lg">
                Reminders on
                <input type="checkbox" className="size-6 accent-[var(--primary)]" checked={p?.reminder_on ?? true} onChange={(e) => setP({ reminder_on: e.target.checked })} />
              </label>
            </>
          )}
        </div>
        {pushMsg && <p className="mt-2 text-lg">{pushMsg}</p>}
        {!isStandalone() && (
          <div className="mt-3 rounded-xl bg-background p-3 text-base">
            <b>iPhone:</b> reminders only work when the app is on your Home Screen (iOS 16.4 or newer).
          </div>
        )}
      </Section>

      <Section icon={Download} title="My data">
        <p className="text-lg">Save all your data as a file to your iPhone Files or iCloud Drive.</p>
        <div className="mt-3 grid gap-2">
          <Button size="big" onClick={async () => { const d = await exportAll(); await saveFile(`gum-app-backup-${stamp}.json`, JSON.stringify(d, null, 1), "application/json"); }}>
            <Download /> Download my data (JSON)
          </Button>
          <Button size="big" variant="secondary" onClick={async () => { const d = await exportAll(); await saveFile(`gum-app-backup-${stamp}.csv`, toCsv(d), "text/csv"); }}>
            <Download /> Download as table (CSV)
          </Button>
          <Button size="big" variant="secondary" onClick={() => fileRef.current?.click()}><Upload /> Load backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try { setMsg(`Loaded ${await importBackup(await f.text())} entries. Newer entries were kept. Nothing was doubled.`); }
            catch (err) { setMsg(err instanceof Error ? err.message : "Could not read the file."); }
          }} />
        </div>
        <p className="mt-2 text-base text-muted-foreground">On iPhone: tap Download → “Save to Files” → iCloud Drive → Save.</p>
        {msg && <p className="mt-2 text-lg">{msg}</p>}
      </Section>

      <Section icon={Undo2} title="Recently deleted">
        {groups.length === 0 && <p className="text-lg text-muted-foreground">Nothing here. Deleted things stay here for 30 days.</p>}
        <div className="space-y-2">
          {groups.map((g) => (
            <div key={g.stamp} className="flex items-center justify-between gap-2 rounded-xl bg-background p-3">
              <div>
                <div className="text-lg font-semibold">{g.label}</div>
                <div className="text-sm text-muted-foreground">Deleted {timeAgo(g.stamp)}</div>
              </div>
              <Button size="big" variant="secondary" onClick={async () => {
                const byTable = new Map<TableName, string[]>();
                g.items.forEach((i) => byTable.set(i.table, [...(byTable.get(i.table) ?? []), i.id]));
                for (const [t, ids] of byTable) await restore(t, ids);
              }}>Bring back</Button>
            </div>
          ))}
        </div>
      </Section>

      <Section icon={Smartphone} title="Put the app on your iPhone">
        <ol className="list-decimal space-y-1 pl-6 text-lg">
          <li>Open this page in <b>Safari</b>.</li>
          <li>Tap the <b>Share</b> button (square with arrow).</li>
          <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
          <li>Tap <b>Add</b>. Open gum-app from your Home Screen.</li>
          <li>Log in one time. You stay logged in.</li>
          <li>Go to Settings → <b>Turn on reminders</b> → <b>Allow</b>.</li>
        </ol>
      </Section>

      <Section icon={Info} title="Credits">
        <p className="text-base text-muted-foreground">
          Exercise pictures: <a className="underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">free-exercise-db</a> by yuhonas — public domain (Unlicense). The text in this app is written in simple English for you. {Object.keys(EXERCISES).length} exercises.
        </p>
      </Section>

      <Button size="big" variant="ghost" className="w-full" onClick={() => clerk.signOut({ redirectUrl: "/sign-in" })}><LogOut /> Log out</Button>
    </div>
  );
}
