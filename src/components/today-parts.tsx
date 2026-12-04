"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, Pencil, Play, RefreshCw, Info, Check } from "lucide-react";
import { amountText, EXERCISES, fmtSeconds } from "@/data/exercises";
import { cn } from "@/lib/utils";
import { save, nowIso } from "@/lib/store";
import { nextTarget, type Target } from "@/lib/progress";
import { feedbackFor, type AppData } from "@/lib/useData";
import { alternatives, type SlotKey } from "@/lib/workouts";
import type { DayKind } from "@/lib/plan";
import type { SetLog } from "@/lib/tables";
import { BigCheck, Card, HelpWord, NumberBox, Sheet } from "./bits";
import { Pictures } from "./Pictures";
import { ExerciseInfoSheet } from "./ExerciseInfo";
import { beep, startRest, unlockSound } from "./RestTimer";
import { Button } from "./ui/button";

export async function pinDay(data: AppData, date: string, kind: DayKind) {
  if (!data.days.find((d) => d.date === date)) await save("workout_days", date, { date, kind, note: null });
}

export function setId(date: string, section: string, exerciseId: string, n: number) {
  return `${date}:${section}:${exerciseId}:${n}`;
}

function kgText(w: number | null | undefined, note?: string) {
  if (w == null) return "";
  return `${w} kg${note ? ` (${note})` : ""}`;
}

/** Hold timer for exercises like plank: tap Start, it counts down and checks the set when done. */
function HoldButton({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [end, setEnd] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= end) {
        setEnd(null);
        beep(2);
        doneRef.current();
      }
    }, 200);
    return () => clearInterval(t);
  }, [end]);
  if (end) {
    const left = Math.max(0, Math.ceil((end - now) / 1000));
    return (
      <button onClick={() => setEnd(null)} className="h-12 min-w-20 rounded-xl bg-primary px-3 text-2xl font-black tabular-nums text-primary-foreground">
        {left}s
      </button>
    );
  }
  return (
    <button
      onClick={() => {
        unlockSound();
        const n = Date.now();
        setNow(n);
        setEnd(n + seconds * 1000);
      }}
      className="flex h-12 items-center gap-1 rounded-xl bg-muted px-3 font-semibold"
    >
      <Play className="size-5" /> Start
    </button>
  );
}

export function ExerciseCard({
  data, date, section, slot, exerciseId, target, sets, rest, kind, easyWeek,
}: {
  data: AppData; date: string; section: "main" | "belly"; slot: SlotKey; exerciseId: string; target: Target;
  sets: number; rest: number; kind: DayKind; easyWeek: boolean;
}) {
  const e = EXERCISES[exerciseId];
  const [info, setInfo] = useState(false);
  const [change, setChange] = useState(false);
  const [edit, setEdit] = useState<number | null>(null);
  const logs: (SetLog | undefined)[] = Array.from({ length: sets }, (_, i) => data.sets.find((s) => s.id === setId(date, section, exerciseId, i + 1)));
  const doneCount = logs.filter((l) => l?.done).length;
  const fbId = `${date}:${exerciseId}`;
  const fb = data.feedback.find((f) => f.id === fbId);

  const valuesFor = (i: number) => {
    const l = logs[i];
    return {
      reps: l?.reps ?? target.reps ?? null,
      seconds: l?.seconds ?? target.seconds ?? null,
      weight: l?.weight_kg ?? target.weightKg ?? null,
    };
  };

  const writeSet = async (i: number, fields: Partial<SetLog>) => {
    const v = valuesFor(i);
    await pinDay(data, date, kind);
    await save("set_logs", setId(date, section, exerciseId, i + 1), {
      date, section, exercise_id: exerciseId, set_no: i + 1,
      target_reps: target.reps ?? null, target_seconds: target.seconds ?? null,
      reps: e.kind === "time" ? null : v.reps, seconds: e.kind === "time" ? v.seconds : null,
      weight_kg: e.kind === "weight" ? v.weight : null,
      done: logs[i]?.done ?? false, done_at: logs[i]?.done_at ?? null,
      ...fields,
    });
  };

  const toggle = async (i: number) => {
    unlockSound();
    const isDone = !!logs[i]?.done;
    await writeSet(i, { done: !isDone, done_at: isDone ? null : nowIso() });
    if (!isDone) startRest(e.kind === "time" ? Math.min(rest, 45) : rest);
  };

  const giveFeedback = async (feeling: "easy" | "good" | "hard") => {
    const allDone = logs.every((l, i) => {
      if (!l?.done) return false;
      const v = valuesFor(i);
      if (e.kind === "time") return (v.seconds ?? 0) >= (target.seconds ?? 0);
      return (v.reps ?? 0) >= (target.reps ?? 0);
    });
    const weights = logs.filter((l) => l?.done && l.weight_kg != null).map((l) => Number(l!.weight_kg));
    await save("exercise_feedback", fbId, {
      date, exercise_id: exerciseId, feeling, all_done: allDone,
      weight_kg: e.kind === "weight" ? (weights.length ? Math.max(...weights) : target.weightKg ?? null) : null,
      reps: target.reps ?? null, seconds: target.seconds ?? null, easy_week: easyWeek,
    });
  };

  // What happens next time (includes today's feedback)
  const next = fb ? nextTarget(e, [...feedbackFor(data, exerciseId, date), { ...fb, weight_kg: fb.weight_kg == null ? null : Number(fb.weight_kg) }]) : null;
  const nextText = next
    ? e.kind === "weight" ? `Next time: ${next.weightKg} kg.` : e.kind === "time" ? `Next time: ${next.seconds} seconds.` : `Next time: ${next.reps} reps.`
    : "";

  const alts = alternatives(slot, data.equipment).filter((id) => id !== exerciseId);

  return (
    <Card className={cn("p-0 overflow-hidden", doneCount === sets && "ring-2 ring-good/60")}>
      <div onClick={() => setInfo(true)} className="cursor-pointer">
        <Pictures dbId={e.dbId} rounded="rounded-none" />
      </div>
      <div className="p-4">
        <button onClick={() => setInfo(true)} className="flex w-full items-start justify-between text-left">
          <div>
            <div className="text-2xl font-bold leading-tight">{e.name}</div>
            <div className="text-base text-muted-foreground">{e.area}</div>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-sm font-semibold"><Info className="size-4" />How to</span>
        </button>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-lg">
          <span className="font-semibold">
            {sets} <HelpWord word="Set">sets</HelpWord> × {e.kind === "time" ? fmtSeconds(target.seconds ?? 30) : <>{target.reps} <HelpWord word="Rep">reps</HelpWord></>}
            {e.perSide ? ` each ${e.perSide}` : ""}
          </span>
          {e.kind === "weight" && <span className="font-semibold text-primary">{kgText(target.weightKg, e.weightNote)}</span>}
          <span className="text-muted-foreground"><HelpWord word="Rest">Rest</HelpWord> {rest}s</span>
        </div>
        {target.reason && !fb && <p className="mt-2 text-base text-muted-foreground">{target.reason}</p>}

        <div className="mt-4 space-y-2">
          {logs.map((l, i) => {
            const v = valuesFor(i);
            return (
              <div key={i} className={cn("flex items-center gap-3 rounded-2xl p-2", l?.done ? "bg-good/10" : "bg-background")}>
                <BigCheck checked={!!l?.done} onClick={() => toggle(i)} label={`Set ${i + 1} done`} />
                <button onClick={() => setEdit(i)} className="flex flex-1 items-center justify-between text-left">
                  <div>
                    <div className="text-sm text-muted-foreground">Set {i + 1}</div>
                    <div className="text-xl font-bold">
                      {e.kind === "time" ? `${v.seconds} s` : `${v.reps} reps`}
                      {e.kind === "weight" && <span className="font-normal text-muted-foreground"> · {v.weight} kg</span>}
                    </div>
                  </div>
                  <Pencil className="size-5 text-muted-foreground" />
                </button>
                {e.kind === "time" && !l?.done && <HoldButton seconds={v.seconds ?? 30} onDone={() => toggle(i)} />}
              </div>
            );
          })}
        </div>

        {doneCount > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-lg font-semibold">How was it?</div>
            <div className="grid grid-cols-3 gap-2">
              {([["easy", "Too easy", "😄"], ["good", "Good", "🙂"], ["hard", "Too hard", "😓"]] as const).map(([k, label, icon]) => (
                <button key={k} onClick={() => giveFeedback(k)}
                  className={cn("flex h-16 flex-col items-center justify-center rounded-2xl text-base font-semibold ring-1 ring-border", fb?.feeling === k ? "bg-primary text-primary-foreground ring-primary" : "bg-muted")}>
                  <span className="text-xl">{icon}</span>{label}
                </button>
              ))}
            </div>
            {next && (
              <p className="mt-3 rounded-2xl bg-primary/10 p-3 text-lg">
                <b>{nextText}</b> {next.reason}
              </p>
            )}
          </div>
        )}

        {alts.length > 0 && (
          <Button variant="ghost" size="big" className="mt-3 w-full" onClick={() => setChange(true)}>
            <RefreshCw /> Change exercise
          </Button>
        )}
      </div>

      <ExerciseInfoSheet exerciseId={exerciseId} open={info} onClose={() => setInfo(false)} />

      <Sheet open={change} onClose={() => setChange(false)} title="Change exercise">
        <p className="mb-3 text-lg text-muted-foreground">Pick one that works for you. These fit your equipment.</p>
        <div className="space-y-3">
          {alts.map((id) => (
            <button key={id} onClick={async () => { await save("exercise_choices", slot, { slot, exercise_id: id }); setChange(false); }}
              className="w-full overflow-hidden rounded-2xl bg-card text-left ring-1 ring-border">
              <Pictures dbId={EXERCISES[id].dbId} rounded="rounded-none" />
              <div className="flex items-center justify-between p-3">
                <div>
                  <div className="text-xl font-bold">{EXERCISES[id].name}</div>
                  <div className="text-muted-foreground">{EXERCISES[id].area}</div>
                </div>
                <ChevronRight />
              </div>
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={edit != null} onClose={() => setEdit(null)} title={edit != null ? `Set ${edit + 1}: what did you do?` : ""}>
        {edit != null && (
          <div className="space-y-5">
            <p className="text-lg text-muted-foreground">Change the numbers to what you really did. It saves by itself.</p>
            <div className="flex flex-wrap justify-center gap-6">
              {e.kind === "time" ? (
                <NumberBox label="Seconds" value={valuesFor(edit).seconds} step={5} onChange={(v) => writeSet(edit, { seconds: v })} />
              ) : (
                <NumberBox label="Reps" value={valuesFor(edit).reps} onChange={(v) => writeSet(edit, { reps: v })} />
              )}
              {e.kind === "weight" && (
                <NumberBox label="Weight (kg)" value={valuesFor(edit).weight} step={e.stepKg && e.stepKg < 2 ? 0.5 : 1} wide onChange={(v) => writeSet(edit, { weight_kg: v })} />
              )}
            </div>
            <Button size="xl" className="w-full" onClick={() => setEdit(null)}><Check /> OK</Button>
          </div>
        )}
      </Sheet>
    </Card>
  );
}

/** Warm-up / stretching / walk list: one checkbox per item. */
export function Checklist({ data, date, section, items, kind, title, word }: {
  data: AppData; date: string; section: "warmup" | "stretch" | "walk"; items: string[]; kind: DayKind; title: string; word?: string;
}) {
  const [info, setInfo] = useState<string | null>(null);
  const done = items.filter((id) => data.sets.find((s) => s.id === setId(date, section, id, 1))?.done).length;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-2xl font-bold">{word ? <HelpWord word={word}>{title}</HelpWord> : title}</div>
        <div className="text-lg text-muted-foreground">{done}/{items.length}</div>
      </div>
      <div className="space-y-3">
        {items.map((id) => {
          const e = EXERCISES[id];
          const log = data.sets.find((s) => s.id === setId(date, section, id, 1));
          return (
            <div key={id} className={cn("flex items-center gap-3 rounded-2xl p-2", log?.done ? "bg-good/10" : "bg-background")}>
              <button onClick={() => setInfo(id)} className="w-28 shrink-0"><Pictures dbId={e.dbId} rounded="rounded-xl" /></button>
              <button onClick={() => setInfo(id)} className="flex-1 text-left">
                <div className="text-lg font-bold leading-tight">{e.name}</div>
                <div className="text-base text-muted-foreground">{amountText(e, 1)}</div>
              </button>
              <BigCheck checked={!!log?.done} label={`${e.name} done`} onClick={async () => {
                await pinDay(data, date, kind);
                await save("set_logs", setId(date, section, id, 1), {
                  date, section, exercise_id: id, set_no: 1, target_reps: e.reps ?? null, target_seconds: e.seconds ?? null,
                  reps: e.reps ?? null, seconds: e.seconds ?? null, weight_kg: null, done: !log?.done, done_at: log?.done ? null : nowIso(),
                });
              }} />
            </div>
          );
        })}
      </div>
      {info && <ExerciseInfoSheet exerciseId={info} open onClose={() => setInfo(null)} />}
    </Card>
  );
}
