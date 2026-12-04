import { describe, expect, it } from "vitest";
import { nextTarget, type FeedbackRow } from "@/lib/progress";
import { exercise } from "@/data/exercises";

const fb = (date: string, p: Partial<FeedbackRow>): FeedbackRow => ({
  date, exercise_id: "x", feeling: "good", all_done: true, weight_kg: null, reps: null, seconds: null, ...p,
});

describe("getting stronger", () => {
  it("legs +2.5 kg after all reps and Good", () => {
    const t = nextTarget(exercise("goblet_squat"), [fb("2026-12-01", { weight_kg: 12 })]);
    expect(t.weightKg).toBe(14.5);
    expect(t.reason).toMatch(/add 2.5 kg/);
  });
  it("back +2 kg, shoulders +1 kg", () => {
    expect(nextTarget(exercise("one_arm_row"), [fb("d", { weight_kg: 12 })]).weightKg).toBe(14);
    expect(nextTarget(exercise("shoulder_press"), [fb("d", { weight_kg: 8, feeling: "easy" })]).weightKg).toBe(9);
  });
  it("too hard keeps the same", () => {
    expect(nextTarget(exercise("goblet_squat"), [fb("d", { weight_kg: 12, feeling: "hard" })]).weightKg).toBe(12);
  });
  it("not finishing 2 times in a row goes lighter", () => {
    const one = nextTarget(exercise("goblet_squat"), [fb("a", { weight_kg: 20, all_done: false })]);
    expect(one.weightKg).toBe(20);
    const two = nextTarget(exercise("goblet_squat"), [fb("a", { weight_kg: 20, all_done: false }), fb("b", { weight_kg: 20, all_done: false })]);
    expect(two.weightKg).toBe(18);
    expect(two.reason).toMatch(/lighter/);
  });
  it("no weights: more reps, then a harder version", () => {
    expect(nextTarget(exercise("push_up"), [fb("a", {})]).reps).toBe(9);
    const hist = Array.from({ length: 10 }, (_, i) => fb(`2026-12-${String(i + 10)}`, { feeling: "easy" }));
    const t = nextTarget(exercise("push_up"), hist);
    expect(t.upgradeTo).toBe("feet_up_push_up");
  });
  it("easy week: no change", () => {
    expect(nextTarget(exercise("goblet_squat"), [fb("a", { weight_kg: 12, easy_week: true })]).weightKg).toBe(12);
  });
});
