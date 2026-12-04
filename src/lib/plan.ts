import { addDays, DAY_NAMES, daysBetween, mondayOf, weekday } from "./dates";
import { BELLY, BELLY_SETS, strengthSets, WORKOUT_A } from "./workouts";

export type DayKind = "A" | "B" | "run" | "long_run" | "rest";
export type Template = "strength" | "run" | "long_run" | "rest";

/** 0 = Sunday. Mon/Wed/Fri strength, Tue/Thu run + belly, Sat longer run, Sun rest. */
export const WEEK_TEMPLATE: Template[] = ["rest", "strength", "run", "strength", "run", "strength", "long_run"];

export interface DayActivity {
  mainDone: number; // strength sets done
  bellyDone: number;
  warmupDone: number;
  stretchDone: number;
  runLogged: boolean;
  walkDone: boolean;
}

export const NO_ACTIVITY: DayActivity = { mainDone: 0, bellyDone: 0, warmupDone: 0, stretchDone: 0, runLogged: false, walkDone: false };

export type Status = "done" | "partly" | "missed" | "rest" | "today" | "future";

export interface DayPlan {
  date: string;
  kind: DayKind;
  template: Template;
  weekNo: number;
  easyWeek: boolean;
  note?: string; // why the day changed
  pinned: boolean;
  status: Status;
}

export function weekNumber(startDate: string, date: string): number {
  return Math.floor(daysBetween(mondayOf(startDate), mondayOf(date)) / 7) + 1;
}

export function isEasyWeek(startDate: string, date: string): boolean {
  const n = weekNumber(startDate, date);
  return n > 0 && n % 5 === 0;
}

export function kindTitle(kind: DayKind): string {
  switch (kind) {
    case "A": return "Workout A";
    case "B": return "Workout B";
    case "run": return "Run + belly";
    case "long_run": return "Longer run";
    case "rest": return "Rest: stretch + walk";
  }
}

export function isStrength(k: DayKind) {
  return k === "A" || k === "B";
}

export function dayStatus(kind: DayKind, a: DayActivity, date: string, today: string, easyWeek: boolean): Status {
  const any = a.mainDone + a.bellyDone + a.warmupDone + a.stretchDone > 0 || a.runLogged || a.walkDone;
  let full = false;
  if (isStrength(kind)) full = a.mainDone >= WORKOUT_A.length * strengthSets(easyWeek);
  else if (kind === "run") full = a.runLogged && a.bellyDone >= BELLY.length * BELLY_SETS;
  else if (kind === "long_run") full = a.runLogged;
  else full = any;
  if (full) return "done";
  if (any) return "partly";
  if (kind === "rest") return "rest";
  if (date === today) return "today";
  if (date > today) return "future";
  return "missed";
}

/**
 * Works out every day from the program start to `end`.
 * - A and B take turns.
 * - A missed strength day moves to the next day (not Sunday).
 * - Never two strength days in a row.
 * - Days you already started keep their type ("pinned").
 * - Future days assume you will do what is planned.
 */
export function buildCalendar(opts: {
  startDate: string;
  end: string;
  today: string;
  pinned: Record<string, DayKind>;
  activity: Record<string, DayActivity>;
}): DayPlan[] {
  const { startDate, end, today, pinned, activity } = opts;
  const out: DayPlan[] = [];
  let lastStrength: DayKind = "B"; // so the first one is A
  let weekPlanned = 0; // planned strength days before this day, this week
  let weekDone = 0;
  let yesterdayStrength = false;

  for (let d = startDate; d <= end; d = addDays(d, 1)) {
    const wd = weekday(d);
    if (wd === 1 || d === startDate) {
      weekPlanned = 0;
      weekDone = 0;
    }
    const template = WEEK_TEMPLATE[wd];
    const weekNo = weekNumber(startDate, d);
    const easyWeek = weekNo % 5 === 0;
    const a = activity[d] ?? NO_ACTIVITY;
    let kind: DayKind;
    let note: string | undefined;

    if (pinned[d]) {
      kind = pinned[d];
    } else {
      const missed = weekPlanned - weekDone;
      const wantStrength =
        (template === "strength" && !yesterdayStrength) ||
        (template !== "strength" && template !== "rest" && missed > 0 && !yesterdayStrength);
      if (wantStrength) {
        kind = lastStrength === "A" ? "B" : "A";
        if (template !== "strength") note = "A strength day was missed this week, so it moved to today.";
      } else if (template === "strength") {
        kind = "run";
        note = `You did strength yesterday. Two strength days in a row is too much, so today is a run day.`;
      } else {
        kind = template;
      }
    }

    // Count it. Past/today: only if you really did it. Future: assume you will.
    const strength = isStrength(kind);
    const didIt = d > today ? strength : strength && a.mainDone > 0;
    // Today, not done yet: assume you will do it, so future days look right.
    const countIt = didIt || (d === today && strength);
    if (countIt) {
      lastStrength = kind;
      weekDone++;
    }
    yesterdayStrength = countIt;
    if (template === "strength") weekPlanned++;

    out.push({
      date: d, kind, template, weekNo, easyWeek, note, pinned: !!pinned[d],
      status: dayStatus(kind, a, d, today, easyWeek),
    });
  }
  return out;
}

/** Days in a row where you did something. Rest days don't break the streak. */
export function streak(days: DayPlan[], today: string): number {
  const byDate = new Map(days.map((d) => [d.date, d]));
  let n = 0;
  let d = today;
  const t = byDate.get(today);
  if (t && !(t.status === "done" || t.status === "partly")) d = addDays(today, -1);
  for (;;) {
    const p = byDate.get(d);
    if (!p) break;
    if (p.status === "done" || p.status === "partly") n++;
    else if (p.status !== "rest") break;
    d = addDays(d, -1);
  }
  return n;
}

export function easyWeekText() {
  return "Every 5th week is an easy week. You do fewer sets and the same weights. Your body gets stronger while it rests, not only while you train. After the easy week you come back fresh and stronger.";
}

export function dayName(date: string) {
  return DAY_NAMES[weekday(date)];
}
