import { describe, expect, it } from "vitest";
import { clockMinutes, niceClock, niceTimeZone, reminderDue, zonedNow } from "@/lib/dates";

describe("reminder time", () => {
  it("reads and shows the time in simple form", () => {
    expect(clockMinutes("17:10")).toBe(17 * 60 + 10);
    expect(niceClock("17:10")).toBe("5:10 pm");
    expect(niceClock("06:05")).toBe("6:05 am");
    expect(niceClock("00:30")).toBe("12:30 am");
    expect(niceClock(null)).toBe("5:10 pm");
    expect(niceClock("garbage")).toBe("5:10 pm");
    expect(niceTimeZone("America/Los_Angeles")).toBe("Los Angeles");
    expect(niceTimeZone("Not/AZone")).toBe("New York");
  });

  it("is due from the chosen time until 30 minutes after", () => {
    expect(reminderDue({ hour: 17, minute: 5 }, "17:10")).toBe(false);
    expect(reminderDue({ hour: 17, minute: 10 }, "17:10")).toBe(true);
    expect(reminderDue({ hour: 17, minute: 39 }, "17:10")).toBe(true);
    expect(reminderDue({ hour: 17, minute: 40 }, "17:10")).toBe(false);
    expect(reminderDue({ hour: 6, minute: 0 }, "06:00")).toBe(true);
  });

  it("uses each person's own time zone (winter and summer)", () => {
    const winter = new Date("2026-12-04T22:12:00Z");
    expect(zonedNow("America/New_York", winter)).toMatchObject({ date: "2026-12-04", hour: 17, minute: 12 });
    expect(zonedNow("America/Los_Angeles", winter)).toMatchObject({ hour: 14, minute: 12 });
    expect(zonedNow("Asia/Ulaanbaatar", winter)).toMatchObject({ date: "2026-12-05", hour: 6 });
    const summer = new Date("2026-07-01T21:12:00Z");
    expect(zonedNow("America/New_York", summer)).toMatchObject({ hour: 17, minute: 12 });
    expect(zonedNow("Bad/Zone", summer)).toMatchObject({ hour: 17 }); // falls back to New York
  });
});
