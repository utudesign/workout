import { Exercise } from "@/data/exercises";

export type Feeling = "easy" | "good" | "hard";

export interface FeedbackRow {
  date: string;
  exercise_id: string;
  feeling: Feeling;
  all_done: boolean;
  weight_kg: number | null;
  reps: number | null;
  seconds: number | null;
  easy_week?: boolean | null;
}

export interface Target {
  weightKg?: number;
  reps?: number;
  seconds?: number;
  reason: string;
  upgradeTo?: string; // harder exercise
}

function roundKg(x: number) {
  return Math.max(0, Math.round(x * 2) / 2);
}

/**
 * What to do next time, from your past feedback for this exercise (oldest first).
 * - All reps done + Good/Too easy: a little more.
 * - Too hard: the same.
 * - Could not finish 2 times in a row: a little lighter.
 */
export function nextTarget(e: Exercise, history: FeedbackRow[]): Target {
  let weight = e.weightKg;
  let reps = e.reps;
  let seconds = e.seconds;
  let fails = 0;
  let reason =
    e.kind === "weight"
      ? "This is a start weight. Change it if it feels too heavy or too light."
      : "Start here. Do what you can with good form.";
  let upgradeTo: string | undefined;

  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  for (const f of sorted) {
    upgradeTo = undefined;
    const used = f.weight_kg ?? weight;
    if (e.kind === "weight" && used != null) weight = used;
    if (f.easy_week) {
      reason = "Easy week: we keep the same.";
      continue;
    }
    const step = e.stepKg ?? 2;
    if (f.all_done && (f.feeling === "good" || f.feeling === "easy")) {
      fails = 0;
      const felt = f.feeling === "easy" ? "too easy" : "good";
      if (e.kind === "weight" && weight != null) {
        weight = roundKg(weight + step);
        reason = `You did all reps and it felt ${felt}, so we add ${step} kg.`;
      } else if (e.kind === "reps" && reps != null) {
        const max = e.maxReps ?? 15;
        if (reps >= max && e.harder) {
          upgradeTo = e.harder;
          reason = `You did ${reps} reps easily. You are ready for a harder version!`;
        } else {
          const add = f.feeling === "easy" ? 2 : 1;
          reps = Math.min(max, reps + add);
          reason = `You did all reps and it felt ${felt}, so we add ${add} rep${add > 1 ? "s" : ""}.`;
        }
      } else if (e.kind === "time" && seconds != null) {
        const max = e.maxSeconds ?? 60;
        if (seconds >= max) {
          reason = `${seconds} seconds is great. Keep holding ${seconds} seconds with good form.`;
          if (e.harder) upgradeTo = e.harder;
        } else {
          const add = f.feeling === "easy" ? 10 : 5;
          seconds = Math.min(max, seconds + add);
          reason = `It felt ${felt}, so we add ${add} seconds.`;
        }
      }
    } else if (f.all_done && f.feeling === "hard") {
      fails = 0;
      reason = "It felt too hard, so we keep the same next time.";
    } else {
      fails++;
      if (fails >= 2) {
        fails = 0;
        if (e.kind === "weight" && weight != null) {
          weight = roundKg(weight * 0.9);
          reason = "You could not finish 2 times in a row, so we go a little lighter. That is OK!";
        } else if (e.kind === "reps" && reps != null) {
          reps = Math.max(4, reps - 2);
          reason = "You could not finish 2 times in a row, so we do 2 reps less. That is OK!";
        } else if (seconds != null) {
          seconds = Math.max(15, seconds - 10);
          reason = "You could not finish 2 times in a row, so we hold 10 seconds less. That is OK!";
        }
      } else {
        reason = "You did not finish all reps. We keep the same next time. You can do it!";
      }
    }
  }
  return { weightKg: weight, reps, seconds, reason, upgradeTo };
}
