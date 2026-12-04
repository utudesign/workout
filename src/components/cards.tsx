"use client";
import { useState } from "react";
import { Scale, Utensils, ChevronRight } from "lucide-react";
import { EXERCISES } from "@/data/exercises";
import { addDays, daysBetween } from "@/lib/dates";
import { save } from "@/lib/store";
import type { AppData } from "@/lib/useData";
import type { DayKind } from "@/lib/plan";
import type { RunPlan } from "@/lib/workouts";
import { dailyCalories, proteinGrams } from "@/lib/food";
import { cn } from "@/lib/utils";
import { BigCheck, Card, HelpWord, NumberBox } from "./bits";
import { Pictures } from "./Pictures";
import { ExerciseInfoSheet } from "./ExerciseInfo";
import { pinDay } from "./today-parts";
import { Button } from "./ui/button";

export function fmtTime(sec: number | null | undefined) {
  if (!sec) return "–";
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function RunCard({ data, date, plan, kind }: { data: AppData; date: string; plan: RunPlan; kind: DayKind }) {
  const id = `${date}:run`;
  const run = data.runs.find((r) => r.id === id);
  const [info, setInfo] = useState(false);
  const write = async (fields: Record<string, unknown>) => {
    await pinDay(data, date, kind);
    await save("runs", id, { date, kind: plan.kind, distance_mi: run?.distance_mi ?? plan.miles, seconds: run?.seconds ?? null, note: null, ...fields });
  };
  const sec = run?.seconds ?? 0;
  return (
    <Card className={cn("p-0 overflow-hidden", run && "ring-2 ring-good/60")}>
      <button className="block w-full" onClick={() => setInfo(true)}><Pictures dbId={EXERCISES.run.dbId} rounded="rounded-none" /></button>
      <div className="p-4">
        <div className="text-2xl font-bold">{plan.title}</div>
        <p className="mt-1 text-lg text-muted-foreground">{plan.text}</p>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-background p-2">
          <BigCheck checked={!!run} label="Run done" onClick={() => (run ? undefined : write({}))} />
          <div className="text-xl font-bold">{run ? "Run done!" : "I did my run"}</div>
        </div>
        {run && (
          <div className="mt-4 space-y-3">
            <div className="text-lg font-semibold">Your time (it saves by itself):</div>
            <div className="flex flex-wrap justify-center gap-4">
              <NumberBox label="Minutes" value={Math.floor(sec / 60)} onChange={(m) => write({ seconds: Math.round(m) * 60 + (sec % 60) })} />
              <NumberBox label="Seconds" value={sec % 60} step={5} onChange={(s) => write({ seconds: Math.floor(sec / 60) * 60 + Math.min(59, Math.round(s)) })} />
              <NumberBox label="Miles" value={Number(run.distance_mi)} step={0.25} onChange={(d) => write({ distance_mi: d })} />
            </div>
          </div>
        )}
      </div>
      <ExerciseInfoSheet exerciseId="run" open={info} onClose={() => setInfo(false)} />
    </Card>
  );
}

export function needsBodyCheck(data: AppData) {
  const last = data.body[data.body.length - 1];
  return !last || daysBetween(last.date, data.today) >= 7;
}

export function BodyCheckCard({ data, onDone }: { data: AppData; onDone?: () => void }) {
  const today = data.today;
  const row = data.body.find((b) => b.id === today);
  const last = [...data.body].reverse().find((b) => b.id !== today);
  const [w, setW] = useState<number | null>(row?.weight_kg ?? last?.weight_kg ?? data.currentWeightKg);
  const [waist, setWaist] = useState<number | null>(row?.waist_cm ?? last?.waist_cm ?? null);
  return (
    <Card className="ring-2 ring-primary/40">
      <div className="flex items-center gap-2 text-2xl font-bold"><Scale className="size-7" /> Weekly check</div>
      <p className="mt-1 text-lg text-muted-foreground">Once a week, in the morning if you can. Weigh yourself and measure your <HelpWord word="Waist">waist</HelpWord>.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-6">
        <NumberBox label="Weight (kg)" value={w} step={0.1} wide onChange={setW} />
        <NumberBox label="Waist (cm)" value={waist} step={0.5} wide onChange={setWaist} />
      </div>
      <Button size="xl" className="mt-4 w-full" onClick={async () => {
        await save("body_checks", today, { date: today, weight_kg: w, waist_cm: waist });
        onDone?.();
      }}>{row ? "Update" : "Save my check"}</Button>
    </Card>
  );
}

export function HabitsCard({ data, onOpenFood }: { data: AppData; onOpenFood?: () => void }) {
  const today = data.today;
  const h = data.habits.find((x) => x.id === today);
  const w = data.currentWeightKg;
  const p = data.profile;
  const cal = dailyCalories({ sex: (p?.sex ?? "male") as "male", age: p?.age ?? 40, heightCm: Number(p?.height_cm ?? 174), weightKg: w });
  const write = (fields: Record<string, unknown>) =>
    save("habits", today, { date: today, protein: h?.protein ?? false, water: h?.water ?? 0, veggies: h?.veggies ?? false, sleep: h?.sleep ?? false, ...fields });
  const items: [string, string, boolean, () => void][] = [
    ["🍗", `Protein goal (${proteinGrams(w)} g)`, !!h?.protein, () => write({ protein: !h?.protein })],
    ["🥦", "Vegetables", !!h?.veggies, () => write({ veggies: !h?.veggies })],
    ["😴", "Sleep 7+ hours", !!h?.sleep, () => write({ sleep: !h?.sleep })],
  ];
  return (
    <Card>
      <button onClick={onOpenFood} className="flex w-full items-center justify-between text-left">
        <div className="flex items-center gap-2 text-2xl font-bold"><Utensils className="size-7" /> Food and habits</div>
        <ChevronRight className="text-muted-foreground" />
      </button>
      <p className="mt-1 text-lg text-muted-foreground">About <b className="text-foreground">{cal.target} <HelpWord word="Calories">calories</HelpWord></b> a day.</p>
      <div className="mt-3 space-y-2">
        {items.map(([icon, label, on, fn]) => (
          <div key={label} className={cn("flex items-center gap-3 rounded-2xl p-2", on ? "bg-good/10" : "bg-background")}>
            <BigCheck checked={on} onClick={fn} label={label} />
            <span className="text-2xl">{icon}</span>
            <span className="text-lg font-semibold">{label}</span>
          </div>
        ))}
        <div className="rounded-2xl bg-background p-3">
          <div className="text-lg font-semibold">💧 Water: {h?.water ?? 0} of 8 glasses</div>
          <div className="mt-2 grid grid-cols-8 gap-1">
            {Array.from({ length: 8 }, (_, i) => (
              <button key={i} aria-label={`${i + 1} glasses`} onClick={() => write({ water: (h?.water ?? 0) === i + 1 ? i : i + 1 })}
                className={cn("h-11 rounded-lg text-xl", i < (h?.water ?? 0) ? "bg-sky-500/80" : "bg-muted")}>
                {i < (h?.water ?? 0) ? "💧" : ""}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function nextDays(data: AppData, n: number) {
  return data.calendar.filter((d) => d.date > data.today && d.date <= addDays(data.today, n));
}
