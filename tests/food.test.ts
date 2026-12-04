import { describe, expect, it } from "vitest";
import { bmr, dailyCalories, proteinGrams } from "@/lib/food";

describe("food", () => {
  it("Mifflin-St Jeor for a 40 year old man, 174 cm, 90 kg", () => {
    expect(bmr({ sex: "male", age: 40, heightCm: 174, weightKg: 90 })).toBeCloseTo(1792.5);
    const c = dailyCalories({ sex: "male", age: 40, heightCm: 174, weightKg: 90 });
    expect(c.target).toBe(2280);
    expect(proteinGrams(90)).toBe(144);
  });
  it("never too low", () => {
    expect(dailyCalories({ sex: "male", age: 80, heightCm: 150, weightKg: 45 }).target).toBe(1500);
  });
});
