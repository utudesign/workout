// The tables we sync between the phone and Supabase, and their columns.
export const TABLES = {
  profile: ["sex", "age", "height_cm", "start_weight_kg", "goal", "equipment", "minutes", "rest_seconds", "reminder_on", "start_date", "onboarded", "reminder_time", "time_zone"],
  workout_days: ["date", "kind", "note"],
  set_logs: ["date", "section", "exercise_id", "set_no", "target_reps", "target_seconds", "reps", "seconds", "weight_kg", "done", "done_at"],
  exercise_feedback: ["date", "exercise_id", "feeling", "all_done", "weight_kg", "reps", "seconds", "easy_week"],
  exercise_choices: ["slot", "exercise_id"],
  runs: ["date", "kind", "distance_mi", "seconds", "note"],
  body_checks: ["date", "weight_kg", "waist_cm"],
  habits: ["date", "protein", "water", "veggies", "sleep"],
  push_subscriptions: ["endpoint", "p256dh", "auth", "device"],
} as const;

export type TableName = keyof typeof TABLES;
export const TABLE_NAMES = Object.keys(TABLES) as TableName[];
export const COMMON = ["id", "updated_at", "deleted_at"] as const;

export interface BaseRow {
  id: string;
  updated_at: string;
  deleted_at: string | null;
  _dirty?: 0 | 1;
}

export interface Profile extends BaseRow {
  sex: "male" | "female";
  age: number;
  height_cm: number;
  start_weight_kg: number;
  goal: string;
  equipment: "none" | "dumbbells" | "home" | "gym" | null;
  minutes: number;
  rest_seconds: number;
  reminder_on: boolean;
  start_date: string;
  onboarded: boolean;
  /** "17:10" = 5:10 pm. Empty = 5:10 pm. */
  reminder_time?: string | null;
  /** Like "America/New_York". Empty = New York. */
  time_zone?: string | null;
}
export interface WorkoutDay extends BaseRow { date: string; kind: string; note: string | null }
export interface SetLog extends BaseRow {
  date: string; section: "warmup" | "main" | "belly" | "stretch" | "walk"; exercise_id: string; set_no: number;
  target_reps: number | null; target_seconds: number | null; reps: number | null; seconds: number | null;
  weight_kg: number | null; done: boolean; done_at: string | null;
}
export interface Feedback extends BaseRow {
  date: string; exercise_id: string; feeling: "easy" | "good" | "hard"; all_done: boolean;
  weight_kg: number | null; reps: number | null; seconds: number | null; easy_week: boolean;
}
export interface Choice extends BaseRow { slot: string; exercise_id: string }
export interface Run extends BaseRow { date: string; kind: string; distance_mi: number; seconds: number | null; note: string | null }
export interface BodyCheck extends BaseRow { date: string; weight_kg: number | null; waist_cm: number | null }
export interface Habits extends BaseRow { date: string; protein: boolean; water: number; veggies: boolean; sleep: boolean }
export interface PushSub extends BaseRow { endpoint: string; p256dh: string; auth: string; device: string | null }

export interface RowTypes {
  profile: Profile; workout_days: WorkoutDay; set_logs: SetLog; exercise_feedback: Feedback;
  exercise_choices: Choice; runs: Run; body_checks: BodyCheck; habits: Habits; push_subscriptions: PushSub;
}
