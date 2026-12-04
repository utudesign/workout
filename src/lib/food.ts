export interface BodyInfo {
  sex: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
}

/** Mifflin–St Jeor: calories your body uses at full rest. */
export function bmr(b: BodyInfo) {
  const base = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age;
  return b.sex === "male" ? base + 5 : base - 161;
}

/** Calories per day to lose weight slowly: daily use (training every day) minus about 500. Never too low. */
export function dailyCalories(b: BodyInfo) {
  const use = bmr(b) * 1.55;
  const min = b.sex === "male" ? 1500 : 1200;
  const target = Math.max(min, use - 500);
  return { use: Math.round(use / 10) * 10, target: Math.round(target / 10) * 10, min };
}

export function proteinGrams(weightKg: number) {
  return Math.round(weightKg * 1.6);
}

export const PROTEIN_FOODS = [
  { icon: "🥚", name: "2 eggs", grams: 12 },
  { icon: "🍗", name: "Chicken breast (150 g)", grams: 45 },
  { icon: "🐟", name: "Fish (150 g)", grams: 35 },
  { icon: "🥛", name: "Greek yogurt (1 cup)", grams: 20 },
  { icon: "🫘", name: "Beans (1 cup)", grams: 15 },
];
