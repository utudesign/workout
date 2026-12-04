"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "./db";
import { addDays, todayKey } from "./dates";
import { buildCalendar, NO_ACTIVITY, type DayActivity, type DayKind, type DayPlan } from "./plan";
import type { RowTypes } from "./tables";
import { EXERCISES, type Equipment } from "@/data/exercises";
import { exerciseForSlot, fits, type SlotKey } from "./workouts";
import { nextTarget, type FeedbackRow, type Target } from "./progress";

export interface AppData {
  loaded: boolean;
  today: string;
  profile: RowTypes["profile"] | null;
  equipment: Equipment;
  startDate: string;
  sets: RowTypes["set_logs"][];
  feedback: RowTypes["exercise_feedback"][];
  choices: RowTypes["exercise_choices"][];
  runs: RowTypes["runs"][];
  body: RowTypes["body_checks"][];
  habits: RowTypes["habits"][];
  days: RowTypes["workout_days"][];
  subs: RowTypes["push_subscriptions"][];
  calendar: DayPlan[];
  activity: Record<string, DayActivity>;
  currentWeightKg: number;
  /** everything incl. deleted rows, for "Recently deleted" and backup */
  all: { [K in keyof RowTypes]: RowTypes[K][] };
}

const alive = <T extends { deleted_at: string | null }>(r: T[]) => r.filter((x) => !x.deleted_at);

export function useData(): AppData {
  const raw = useLiveQuery(async () => {
    const d = db();
    const [profile, workout_days, set_logs, exercise_feedback, exercise_choices, runs, body_checks, habits, push_subscriptions] = await Promise.all([
      d.profile.toArray(), d.workout_days.toArray(), d.set_logs.toArray(), d.exercise_feedback.toArray(), d.exercise_choices.toArray(),
      d.runs.toArray(), d.body_checks.toArray(), d.habits.toArray(), d.push_subscriptions.toArray(),
    ]);
    return { profile, workout_days, set_logs, exercise_feedback, exercise_choices, runs, body_checks, habits, push_subscriptions };
  }, []);

  const today = todayKey();
  return useMemo<AppData>(() => {
    const all = raw ?? { profile: [], workout_days: [], set_logs: [], exercise_feedback: [], exercise_choices: [], runs: [], body_checks: [], habits: [], push_subscriptions: [] };
    const profile = all.profile.find((p) => p.id === "me") ?? null;
    const sets = alive(all.set_logs);
    const runs = alive(all.runs);
    const days = alive(all.workout_days);
    const activity: Record<string, DayActivity> = {};
    const act = (date: string) => (activity[date] ??= { ...NO_ACTIVITY });
    for (const s of sets) {
      if (!s.done) continue;
      const a = act(s.date);
      if (s.section === "main") a.mainDone++;
      else if (s.section === "belly") a.bellyDone++;
      else if (s.section === "warmup") a.warmupDone++;
      else if (s.section === "stretch") a.stretchDone++;
      else if (s.section === "walk") a.walkDone = true;
    }
    for (const r of runs) act(r.date).runLogged = true;
    const pinned: Record<string, DayKind> = {};
    for (const d of days) pinned[d.date] = d.kind as DayKind;

    const dates = [...Object.keys(activity), ...Object.keys(pinned)].sort();
    let startDate = profile?.start_date || today;
    if (dates[0] && dates[0] < startDate) startDate = dates[0];
    if (startDate > today) startDate = today;
    const calendar = buildCalendar({ startDate, end: addDays(today, 13), today, pinned, activity });

    const body = alive(all.body_checks).sort((a, b) => a.date.localeCompare(b.date));
    const lastWeight = [...body].reverse().find((b) => b.weight_kg)?.weight_kg;
    return {
      loaded: !!raw,
      today,
      profile,
      equipment: (profile?.equipment ?? "dumbbells") as Equipment,
      startDate,
      sets,
      feedback: alive(all.exercise_feedback),
      choices: alive(all.exercise_choices),
      runs,
      body,
      habits: alive(all.habits),
      days,
      subs: alive(all.push_subscriptions),
      calendar,
      activity,
      currentWeightKg: Number(lastWeight ?? profile?.start_weight_kg ?? 90),
      all,
    };
  }, [raw, today]);
}

export function feedbackFor(data: AppData, exerciseId: string, beforeDate?: string): FeedbackRow[] {
  return data.feedback
    .filter((f) => f.exercise_id === exerciseId && (!beforeDate || f.date < beforeDate))
    .map((f) => ({ ...f, weight_kg: f.weight_kg == null ? null : Number(f.weight_kg) }));
}

/** Which exercise to do for a slot today, and the target (weight / reps / seconds). */
export function slotExercise(data: AppData, slot: SlotKey): { exerciseId: string; target: Target } {
  const choices = Object.fromEntries(data.choices.map((c) => [c.slot, c.exercise_id]));
  let id = exerciseForSlot(slot, data.equipment, choices);
  let target = nextTarget(EXERCISES[id], feedbackFor(data, id, data.today));
  // Ready for a harder version? Use it (unless you picked this exercise yourself after your last try).
  if (target.upgradeTo && EXERCISES[target.upgradeTo] && fits(EXERCISES[target.upgradeTo], data.equipment)) {
    const choice = data.choices.find((c) => c.slot === slot);
    const lastTry = feedbackFor(data, id, data.today).map((f) => f.date).sort().pop() ?? "";
    const pickedAfter = choice && choice.exercise_id === id && choice.updated_at.slice(0, 10) > lastTry;
    if (!pickedAfter) {
      const reason = target.reason;
      id = target.upgradeTo;
      target = nextTarget(EXERCISES[id], feedbackFor(data, id, data.today));
      target = { ...target, reason: `${reason} New: ${EXERCISES[id].name}.` };
    }
  }
  return { exerciseId: id, target };
}
