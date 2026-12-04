"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Flame, Trophy, Trash2 } from "lucide-react";
import { EXERCISES } from "@/data/exercises";
import { addDays, monthName, niceDate, weekday } from "@/lib/dates";
import { kindTitle, streak, type Status } from "@/lib/plan";
import { softDelete, nowIso } from "@/lib/store";
import type { AppData } from "@/lib/useData";
import { cn } from "@/lib/utils";
import { Card, HelpWord, Sheet } from "../bits";
import { Button } from "../ui/button";
import { fmtTime } from "../cards";

const COLORS: Record<Status, string> = {
  done: "bg-good text-black",
  partly: "bg-warn text-black",
  missed: "bg-bad text-white",
  rest: "bg-muted text-muted-foreground",
  today: "ring-2 ring-primary",
  future: "text-muted-foreground",
};

export function bests(data: AppData) {
  const out: Record<string, { label: string; date: string; score: number }> = {};
  for (const s of data.sets) {
    if (!s.done || (s.section !== "main" && s.section !== "belly")) continue;
    const e = EXERCISES[s.exercise_id];
    if (!e) continue;
    let score = 0;
    let label = "";
    if (e.kind === "weight") { score = Number(s.weight_kg ?? 0) * 1000 + (s.reps ?? 0); label = `${s.weight_kg} kg × ${s.reps} reps`; }
    else if (e.kind === "reps") { score = s.reps ?? 0; label = `${s.reps} reps`; }
    else { score = s.seconds ?? 0; label = `${s.seconds} seconds`; }
    if (!out[e.id] || score > out[e.id].score) out[e.id] = { label, date: s.date, score };
  }
  const runs = data.runs.filter((r) => r.kind === "2mile" && r.seconds && Number(r.distance_mi) >= 2);
  const bestRun = runs.sort((a, b) => (a.seconds ?? 0) - (b.seconds ?? 0))[0];
  return { lifts: out, bestRun };
}

export function DayDetails({ data, date, onClose }: { data: AppData; date: string; onClose: () => void }) {
  const plan = data.calendar.find((d) => d.date === date);
  const sets = data.sets.filter((s) => s.date === date && s.done);
  const run = data.runs.find((r) => r.date === date);
  const fb = data.feedback.filter((f) => f.date === date);
  const byEx = new Map<string, typeof sets>();
  for (const s of sets) byEx.set(s.exercise_id, [...(byEx.get(s.exercise_id) ?? []), s]);
  const [confirm, setConfirm] = useState(false);
  const deleteDay = async () => {
    const stamp = nowIso();
    await softDelete("set_logs", data.sets.filter((s) => s.date === date).map((s) => s.id), stamp);
    await softDelete("runs", data.runs.filter((r) => r.date === date).map((r) => r.id), stamp);
    await softDelete("exercise_feedback", fb.map((f) => f.id), stamp);
    await softDelete("workout_days", data.days.filter((d) => d.date === date).map((d) => d.id), stamp);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={niceDate(date)}>
      {plan && <div className="mb-3 text-xl text-muted-foreground">{kindTitle(plan.kind)}</div>}
      {!sets.length && !run && <p className="text-lg">Nothing saved on this day.</p>}
      {run && <Card className="mb-3"><div className="text-xl font-bold">🏃 Run: {run.distance_mi} miles</div><div className="text-lg">Time: {fmtTime(run.seconds)}</div></Card>}
      <div className="space-y-3">
        {[...byEx.entries()].map(([id, ss]) => {
          const e = EXERCISES[id];
          const f = fb.find((x) => x.exercise_id === id);
          return (
            <Card key={id}>
              <div className="text-xl font-bold">{e?.name ?? id}</div>
              <div className="text-base text-muted-foreground">{ss[0].section === "warmup" ? "Warm-up" : ss[0].section === "stretch" ? "Stretching" : ""}</div>
              {(ss[0].section === "main" || ss[0].section === "belly") && (
                <ul className="mt-1 text-lg">
                  {ss.sort((a, b) => a.set_no - b.set_no).map((s) => (
                    <li key={s.id}>Set {s.set_no}: {e?.kind === "time" ? `${s.seconds} s` : `${s.reps} reps`}{s.weight_kg != null ? ` × ${s.weight_kg} kg` : ""}</li>
                  ))}
                </ul>
              )}
              {f && <div className="mt-1 text-base">Felt: <b>{f.feeling === "easy" ? "Too easy" : f.feeling === "good" ? "Good" : "Too hard"}</b></div>}
            </Card>
          );
        })}
      </div>
      {(sets.length > 0 || run) && (
        confirm ? (
          <div className="mt-5 space-y-2 rounded-2xl bg-bad/10 p-4">
            <p className="text-lg">Delete this day&apos;s workout? You can bring it back from Settings → Recently deleted for 30 days.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button size="big" variant="secondary" onClick={() => setConfirm(false)}>No, keep it</Button>
              <Button size="big" variant="destructive" onClick={deleteDay}>Yes, delete</Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" size="big" className="mt-5 w-full text-bad" onClick={() => setConfirm(true)}><Trash2 /> Delete this day</Button>
        )
      )}
    </Sheet>
  );
}

export function HistoryScreen({ data }: { data: AppData }) {
  const [y0, m0] = data.today.split("-").map(Number);
  const [ym, setYm] = useState({ y: y0, m: m0 - 1 });
  const [open, setOpen] = useState<string | null>(null);
  const first = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-01`;
  const lead = (weekday(first) + 6) % 7; // Monday first
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const cal = new Map(data.calendar.map((d) => [d.date, d]));
  const s = streak(data.calendar, data.today);
  const { lifts, bestRun } = bests(data);
  const move = (n: number) => setYm(({ y, m }) => { const t = new Date(y, m + n, 1); return { y: t.getFullYear(), m: t.getMonth() }; });

  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-black">History</h1>
      <Card className="flex items-center gap-4">
        <Flame className="size-12 text-orange-400" />
        <div>
          <div className="text-4xl font-black">{s} {s === 1 ? "day" : "days"}</div>
          <div className="text-lg text-muted-foreground"><HelpWord word="Streak">in a row</HelpWord></div>
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button aria-label="Last month" onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full bg-muted"><ChevronLeft /></button>
          <div className="text-2xl font-bold">{monthName(ym.m)} {ym.y}</div>
          <button aria-label="Next month" onClick={() => move(1)} className="grid size-11 place-items-center rounded-full bg-muted"><ChevronRight /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-sm text-muted-foreground">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const date = addDays(first, i);
            const p = cal.get(date);
            return (
              <button key={date} onClick={() => setOpen(date)}
                className={cn("aspect-square rounded-xl text-lg font-bold", p ? COLORS[p.status] : "text-muted-foreground/50", date === data.today && "ring-2 ring-primary")}>
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-base">
          <span className="flex items-center gap-2"><i className="size-4 rounded bg-good" /> Done</span>
          <span className="flex items-center gap-2"><i className="size-4 rounded bg-warn" /> Partly done</span>
          <span className="flex items-center gap-2"><i className="size-4 rounded bg-bad" /> Missed</span>
          <span className="flex items-center gap-2"><i className="size-4 rounded bg-muted" /> Rest day</span>
        </div>
      </Card>

      <Card>
        <div className="mb-2 flex items-center gap-2 text-2xl font-bold"><Trophy className="size-7 text-yellow-400" /> My best results</div>
        {bestRun && <div className="flex justify-between border-b border-border py-2 text-lg"><span>2-mile run</span><b>{fmtTime(bestRun.seconds)}</b></div>}
        {Object.entries(lifts).map(([id, b]) => (
          <div key={id} className="flex justify-between gap-2 border-b border-border py-2 text-lg last:border-0">
            <span>{EXERCISES[id]?.name}</span><b className="text-right">{b.label}</b>
          </div>
        ))}
        {!bestRun && !Object.keys(lifts).length && <p className="text-lg text-muted-foreground">Your best results will show here after your first workout.</p>}
      </Card>
      {open && <DayDetails data={data} date={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
