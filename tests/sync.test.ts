import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { GumDB, setDb, db } from "@/lib/db";
import { save, softDelete } from "@/lib/store";
import { configureSync, syncNow, _resetSyncForTests, pendingCount, type Remote } from "@/lib/sync";
import type { TableName } from "@/lib/tables";

// A fake cloud that behaves like Supabase: primary key (user_id, id), newest updated_at wins.
function fakeCloud() {
  const tables: Record<string, Map<string, Record<string, unknown>>> = {};
  let clock = 0;
  let offline = false;
  const remote: Remote = {
    async upsert(table, rows) {
      if (offline) throw new Error("Failed to fetch");
      const t = (tables[table] ??= new Map());
      for (const r of rows) {
        const key = `${r.user_id}|${r.id}`;
        const old = t.get(key);
        if (old && Date.parse(r.updated_at as string) < Date.parse(old.updated_at as string)) continue;
        t.set(key, { ...r, server_updated_at: new Date(Date.UTC(2026, 0, 1) + ++clock * 1000).toISOString() });
      }
    },
    async pullSince(table, since) {
      if (offline) throw new Error("Failed to fetch");
      return [...(tables[table as TableName]?.values() ?? [])].filter((r) => !since || (r.server_updated_at as string) > since);
    },
  };
  return { remote, tables, setOffline: (v: boolean) => (offline = v) };
}

beforeEach(async () => {
  _resetSyncForTests();
  const d = new GumDB(`test-${Math.random()}`);
  setDb(d);
  await d.open();
});

describe("sync – never lose, never duplicate", () => {
  it("offline: saves on the phone, then sends when back online, without duplicates", async () => {
    const cloud = fakeCloud();
    cloud.setOffline(true);
    configureSync(cloud.remote, "user_1");
    await save("set_logs", "2026-12-07:main:goblet_squat:1", { date: "2026-12-07", section: "main", exercise_id: "goblet_squat", set_no: 1, reps: 10, weight_kg: 12, done: true });
    await save("set_logs", "2026-12-07:main:goblet_squat:2", { date: "2026-12-07", section: "main", exercise_id: "goblet_squat", set_no: 2, reps: 10, weight_kg: 12, done: true });
    await syncNow(); // fails, offline
    expect(await pendingCount()).toBe(2);
    expect(cloud.tables.set_logs?.size ?? 0).toBe(0);

    cloud.setOffline(false);
    await syncNow();
    await syncNow(); // twice on purpose
    expect(await pendingCount()).toBe(0);
    expect(cloud.tables.set_logs.size).toBe(2);
    const row = cloud.tables.set_logs.get("user_1|2026-12-07:main:goblet_squat:1")!;
    expect(row.reps).toBe(10);
    expect(row.user_id).toBe("user_1");
  });

  it("a change made while sending is not lost", async () => {
    const cloud = fakeCloud();
    configureSync(cloud.remote, "u");
    await save("habits", "2026-12-07", { date: "2026-12-07", water: 1, protein: false, veggies: false, sleep: false });
    const p = syncNow();
    await save("habits", "2026-12-07", { water: 2 });
    await p;
    await syncNow();
    expect(cloud.tables.habits.get("u|2026-12-07")!.water).toBe(2);
    expect(await pendingCount()).toBe(0);
  });

  it("delete only hides the row (soft delete), and it reaches the cloud", async () => {
    const cloud = fakeCloud();
    configureSync(cloud.remote, "u");
    await save("body_checks", "2026-12-07", { date: "2026-12-07", weight_kg: 90, waist_cm: 100 });
    await syncNow();
    await softDelete("body_checks", ["2026-12-07"]);
    await syncNow();
    const r = cloud.tables.body_checks.get("u|2026-12-07")!;
    expect(r.deleted_at).toBeTruthy();
    expect(r.weight_kg).toBe(90);
    expect(await db().body_checks.count()).toBe(1);
  });

  it("pull: a new phone gets everything from the cloud", async () => {
    const cloud = fakeCloud();
    configureSync(cloud.remote, "u");
    await save("runs", "2026-12-08:2mile", { date: "2026-12-08", kind: "2mile", distance_mi: 2, seconds: 1260 });
    await syncNow();
    // new phone
    _resetSyncForTests();
    const d2 = new GumDB(`phone2-${Math.random()}`);
    setDb(d2);
    await d2.open();
    configureSync(cloud.remote, "u");
    await syncNow();
    const run = await d2.runs.get("2026-12-08:2mile");
    expect(run?.seconds).toBe(1260);
    expect(run?._dirty).toBe(0);
  });
});

describe("sync – not logged in yet", () => {
  it("does not say 'saved' and keeps rows waiting until the login is ready", async () => {
    const cloud = fakeCloud();
    let loggedIn = false;
    configureSync({ ...cloud.remote, loggedInAs: async (u) => loggedIn && u === "u" }, "u");
    await save("runs", "2026-12-08", { date: "2026-12-08", kind: "easy", distance_mi: 2, seconds: 1200 });
    await syncNow();
    const { getSyncState } = await import("@/lib/sync");
    expect(getSyncState().firstPullDone).toBe(false);
    expect(getSyncState().lastSyncedAt).toBe(null);
    expect(await pendingCount()).toBe(1);

    loggedIn = true;
    await syncNow();
    expect(getSyncState().firstPullDone).toBe(true);
    expect(await pendingCount()).toBe(0);
    expect(cloud.tables.runs.size).toBe(1);
  });
});
