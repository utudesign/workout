// Every save goes to the phone first (IndexedDB), marked "dirty".
// The sync engine then sends it to the cloud. No "Save" button needed.
import { db } from "./db";
import type { RowTypes, TableName } from "./tables";
import { requestSync } from "./sync";

export function nowIso() {
  return new Date().toISOString();
}

/** Save (create or change) one row. Fields you don't pass are kept. */
export async function save<T extends TableName>(table: T, id: string, fields: Partial<Omit<RowTypes[T], "id">>) {
  const t = db().t(table);
  await db().transaction("rw", t, async () => {
    const old = await t.get(id);
    const row = {
      ...(old ?? { deleted_at: null }),
      ...fields,
      id,
      updated_at: nowIso(),
      _dirty: 1,
    } as RowTypes[T];
    await t.put(row);
  });
  requestSync();
}

/** "Delete" = hide. The row stays for 30 days in Recently deleted (and is never really removed). */
export async function softDelete<T extends TableName>(table: T, ids: string[], stamp = nowIso()) {
  const t = db().t(table);
  await db().transaction("rw", t, async () => {
    for (const id of ids) {
      const old = await t.get(id);
      if (old) await t.put({ ...old, deleted_at: stamp, updated_at: nowIso(), _dirty: 1 } as RowTypes[T]);
    }
  });
  requestSync();
}

export async function restore<T extends TableName>(table: T, ids: string[]) {
  const t = db().t(table);
  await db().transaction("rw", t, async () => {
    for (const id of ids) {
      const old = await t.get(id);
      if (old) await t.put({ ...old, deleted_at: null, updated_at: nowIso(), _dirty: 1 } as RowTypes[T]);
    }
  });
  requestSync();
}

export function alive<T extends { deleted_at: string | null }>(rows: T[]): T[] {
  return rows.filter((r) => !r.deleted_at);
}
