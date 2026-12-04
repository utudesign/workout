import Dexie, { type Table } from "dexie";
import type { RowTypes, TableName } from "./tables";

export interface Meta { key: string; value: unknown }

export class GumDB extends Dexie {
  profile!: Table<RowTypes["profile"], string>;
  workout_days!: Table<RowTypes["workout_days"], string>;
  set_logs!: Table<RowTypes["set_logs"], string>;
  exercise_feedback!: Table<RowTypes["exercise_feedback"], string>;
  exercise_choices!: Table<RowTypes["exercise_choices"], string>;
  runs!: Table<RowTypes["runs"], string>;
  body_checks!: Table<RowTypes["body_checks"], string>;
  habits!: Table<RowTypes["habits"], string>;
  push_subscriptions!: Table<RowTypes["push_subscriptions"], string>;
  meta!: Table<Meta, string>;

  constructor(name = "gum-app") {
    super(name);
    this.version(1).stores({
      profile: "id, _dirty",
      workout_days: "id, date, _dirty",
      set_logs: "id, date, exercise_id, _dirty",
      exercise_feedback: "id, date, exercise_id, _dirty",
      exercise_choices: "id, _dirty",
      runs: "id, date, _dirty",
      body_checks: "id, date, _dirty",
      habits: "id, date, _dirty",
      push_subscriptions: "id, _dirty",
      meta: "key",
    });
  }

  t<T extends TableName>(name: T): Table<RowTypes[T], string> {
    return this.table(name) as Table<RowTypes[T], string>;
  }
}

let _db: GumDB | null = null;
export function db(): GumDB {
  if (!_db) _db = new GumDB();
  return _db;
}
/** For tests. */
export function setDb(d: GumDB) {
  _db = d;
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db().meta.get(key))?.value as T | undefined;
}
export async function setMeta(key: string, value: unknown) {
  await db().meta.put({ key, value });
}
