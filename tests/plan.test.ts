import { describe, expect, it } from "vitest";
import { buildCalendar, NO_ACTIVITY, streak, type DayActivity } from "@/lib/plan";
import { addDays } from "@/lib/dates";

const MON = "2026-12-07"; // a Monday
const did = (n = 15): DayActivity => ({ ...NO_ACTIVITY, mainDone: n });

describe("weekly plan", () => {
  it("normal week: Mon A, Tue run, Wed B, Thu run, Fri A, Sat long run, Sun rest", () => {
    const cal = buildCalendar({ startDate: MON, end: addDays(MON, 6), today: MON, pinned: {}, activity: {} });
    expect(cal.map((d) => d.kind)).toEqual(["A", "run", "B", "run", "A", "long_run", "rest"]);
  });

  it("missed Monday moves to Tuesday, and never two strength days in a row", () => {
    const today = addDays(MON, 1); // Tuesday
    const cal = buildCalendar({ startDate: MON, end: addDays(MON, 6), today, pinned: {}, activity: {} });
    const kinds = cal.map((d) => d.kind);
    expect(kinds[0]).toBe("A"); // Monday (missed)
    expect(cal[0].status).toBe("missed");
    expect(kinds[1]).toBe("A"); // moved to Tuesday
    expect(cal[1].note).toMatch(/moved/);
    for (let i = 1; i < kinds.length; i++) {
      const s = (k: string) => k === "A" || k === "B";
      expect(s(kinds[i]) && s(kinds[i - 1]) && cal[i - 1].status !== "missed").toBe(false);
    }
    expect(kinds[2]).toBe("run"); // Wednesday becomes a run day
    expect(kinds[3]).toBe("B"); // Thursday strength
    expect(kinds[6]).toBe("rest"); // Sunday stays rest
  });

  it("pinned days keep their type", () => {
    const cal = buildCalendar({ startDate: MON, end: addDays(MON, 2), today: addDays(MON, 2), pinned: { [MON]: "B" }, activity: { [MON]: did() } });
    expect(cal[0].kind).toBe("B");
    expect(cal[0].status).toBe("done");
    expect(cal[2].kind).toBe("A");
  });

  it("every 5th week is an easy week", () => {
    const cal = buildCalendar({ startDate: MON, end: addDays(MON, 7 * 5), today: MON, pinned: {}, activity: {} });
    expect(cal.find((d) => d.weekNo === 4)!.easyWeek).toBe(false);
    expect(cal.find((d) => d.weekNo === 5)!.easyWeek).toBe(true);
  });

  it("streak counts days in a row, rest days don't break it", () => {
    const today = addDays(MON, 7); // next Monday
    const activity: Record<string, DayActivity> = {};
    for (let i = 1; i <= 5; i++) activity[addDays(MON, i)] = { ...did(), runLogged: true, bellyDone: 6 };
    // Sat (i=5) included; Sun rest
    const cal = buildCalendar({ startDate: MON, end: today, today, pinned: {}, activity });
    expect(streak(cal, today)).toBe(5);
  });
});
