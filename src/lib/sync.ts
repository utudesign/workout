// Sync engine (Rule 3: never lose data).
// 1. Every change is saved on the phone first with _dirty = 1.
// 2. push(): send dirty rows to Supabase with "upsert" on (user_id, id).
//    The same row sent twice just overwrites itself -> never duplicated.
//    A row is only marked clean if it did not change while we were sending.
// 3. pull(): get rows changed on the server since last time. The newest updated_at wins.
import { db, getMeta, setMeta } from "./db";
import { COMMON, TABLES, TABLE_NAMES, type BaseRow, type TableName } from "./tables";

export interface Remote {
  upsert(table: TableName, rows: Record<string, unknown>[]): Promise<void>;
  pullSince(table: TableName, since: string | null): Promise<Record<string, unknown>[]>;
  /** True only when we are really logged in as this user. Without it, the cloud would
   *  answer "no data" and we could think a new phone has nothing saved. */
  loggedInAs?(userId: string): Promise<boolean>;
}

export interface SyncState {
  online: boolean;
  syncing: boolean;
  ready: boolean; // we can talk to the cloud (logged in + keys)
  error: string | null;
  lastSyncedAt: string | null;
  firstPullDone: boolean;
}

let state: SyncState = { online: true, syncing: false, ready: false, error: null, lastSyncedAt: null, firstPullDone: false };
const listeners = new Set<() => void>();
let remote: Remote | null = null;
let userId: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;
let again = false;
let failures = 0;

function set(p: Partial<SyncState>) {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
}
export function getSyncState() {
  return state;
}
export function subscribeSync(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function configureSync(r: Remote | null, uid: string | null) {
  remote = r;
  userId = uid;
  set({ ready: !!(r && uid) });
  if (r && uid) requestSync(0);
}

export async function loadLastSynced() {
  const v = await getMeta<string>("lastSyncedAt");
  const f = await getMeta<boolean>("firstPullDone");
  set({ lastSyncedAt: v ?? null, firstPullDone: !!f });
}

export function setOnline(on: boolean) {
  set({ online: on });
  if (on) requestSync(0);
}

/** Ask for a sync soon. Many quick taps = one sync. */
export function requestSync(delay = 400) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void syncNow();
  }, delay);
}

export async function syncNow(): Promise<void> {
  if (!remote || !userId) return;
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    set({ syncing: true });
    try {
      if (remote!.loggedInAs && !(await remote!.loggedInAs(userId!))) throw new Error("Not logged in yet");
      do {
        again = false;
        await push();
        await pull();
      } while (again);
      const now = new Date().toISOString();
      await setMeta("lastSyncedAt", now);
      await setMeta("firstPullDone", true);
      failures = 0;
      set({ error: null, lastSyncedAt: now, firstPullDone: true });
    } catch (e) {
      failures++;
      set({ error: e instanceof Error ? e.message : String(e) });
      // Try again later: 10 s, 20 s, 40 s ... max 5 minutes.
      requestSync(Math.min(300000, 10000 * 2 ** (failures - 1)));
    } finally {
      running = null;
      set({ syncing: false });
    }
  })();
  return running;
}

function toRemote(table: TableName, row: Record<string, unknown>) {
  const out: Record<string, unknown> = { user_id: userId };
  for (const c of [...COMMON, ...TABLES[table]]) out[c] = row[c] === undefined ? null : row[c];
  return out;
}

const TIME_COLS = new Set(["updated_at", "deleted_at", "done_at"]);
function fromRemote(table: TableName, r: Record<string, unknown>) {
  const out: Record<string, unknown> = { _dirty: 0 };
  for (const c of [...COMMON, ...TABLES[table]]) {
    let v = r[c];
    if (v != null && TIME_COLS.has(c)) v = new Date(v as string).toISOString();
    if (typeof v === "string" && (c === "weight_kg" || c === "waist_cm" || c === "height_cm" || c === "start_weight_kg" || c === "distance_mi")) v = Number(v);
    out[c] = v ?? null;
  }
  return out as unknown as BaseRow;
}

async function push() {
  for (const table of TABLE_NAMES) {
    const t = db().t(table);
    const dirty = (await t.where("_dirty").equals(1).toArray()) as unknown as Record<string, unknown>[];
    for (let i = 0; i < dirty.length; i += 200) {
      const chunk = dirty.slice(i, i + 200);
      await remote!.upsert(table, chunk.map((r) => toRemote(table, r)));
      // Mark clean only if nothing changed while we were sending.
      await db().transaction("rw", t, async () => {
        for (const sent of chunk) {
          const cur = (await t.get(sent.id as string)) as unknown as Record<string, unknown> | undefined;
          if (cur && cur.updated_at === sent.updated_at && cur._dirty === 1) {
            await t.put({ ...cur, _dirty: 0 } as never);
          }
        }
      });
    }
  }
}

async function pull() {
  for (const table of TABLE_NAMES) {
    const key = `cursor:${table}`;
    const since = (await getMeta<string>(key)) ?? null;
    const rows = await remote!.pullSince(table, since);
    if (!rows.length) continue;
    await mergeRemote(table, rows);
    const max = rows.reduce((m, r) => ((r.server_updated_at as string) > m ? (r.server_updated_at as string) : m), since ?? "");
    await setMeta(key, max);
  }
}

/** Put cloud rows into the phone. The newest change wins. Also used by "Load backup". */
export async function mergeRemote(table: TableName, rows: Record<string, unknown>[], markDirty = false) {
  const t = db().t(table);
  await db().transaction("rw", t, async () => {
    for (const r of rows) {
      const incoming = fromRemote(table, r);
      if (markDirty) incoming._dirty = 1;
      const local = (await t.get(incoming.id)) as BaseRow | undefined;
      if (!local) {
        await t.put(incoming as never);
        continue;
      }
      const newer = Date.parse(incoming.updated_at) > Date.parse(local.updated_at);
      const same = Date.parse(incoming.updated_at) === Date.parse(local.updated_at);
      if (newer || (same && !local._dirty)) await t.put(incoming as never);
    }
  });
}

export async function pendingCount(): Promise<number> {
  let n = 0;
  for (const table of TABLE_NAMES) n += await db().t(table).where("_dirty").equals(1).count();
  return n;
}

/** For tests */
export function _resetSyncForTests() {
  remote = null;
  userId = null;
  running = null;
  again = false;
  failures = 0;
  if (timer) clearTimeout(timer);
  timer = null;
  state = { online: true, syncing: false, ready: false, error: null, lastSyncedAt: null, firstPullDone: false };
}
