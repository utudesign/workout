import { Equipment, EQUIPMENT_LEVEL, EXERCISES, Exercise } from "@/data/exercises";

export type SlotKey =
  | "squat" | "push" | "row" | "bridge" | "plank"
  | "hinge" | "press" | "lunge" | "pull" | "deadbug" | "side";

export interface Slot {
  key: SlotKey;
  options: string[]; // exercise ids, in order of "most like the original"
  byEquipment: Record<Equipment, string>;
}

const same = (id: string): Record<Equipment, string> => ({ none: id, dumbbells: id, home: id, gym: id });

export const SLOTS: Record<SlotKey, Slot> = {
  squat: { key: "squat", options: ["goblet_squat", "split_squat", "bodyweight_squat"],
    byEquipment: { none: "bodyweight_squat", dumbbells: "goblet_squat", home: "goblet_squat", gym: "goblet_squat" } },
  push: { key: "push", options: ["push_up", "incline_push_up", "feet_up_push_up"], byEquipment: same("push_up") },
  row: { key: "row", options: ["one_arm_row", "two_dumbbell_row", "inverted_row", "superman"],
    byEquipment: { none: "superman", dumbbells: "one_arm_row", home: "one_arm_row", gym: "one_arm_row" } },
  bridge: { key: "bridge", options: ["glute_bridge", "single_leg_bridge"], byEquipment: same("glute_bridge") },
  plank: { key: "plank", options: ["plank", "side_plank", "dead_bug"], byEquipment: same("plank") },
  hinge: { key: "hinge", options: ["romanian_deadlift", "single_leg_bridge", "glute_bridge"],
    byEquipment: { none: "single_leg_bridge", dumbbells: "romanian_deadlift", home: "romanian_deadlift", gym: "romanian_deadlift" } },
  press: { key: "press", options: ["shoulder_press", "feet_up_push_up", "incline_push_up"],
    byEquipment: { none: "incline_push_up", dumbbells: "shoulder_press", home: "shoulder_press", gym: "shoulder_press" } },
  lunge: { key: "lunge", options: ["lunge", "split_squat", "bodyweight_lunge"],
    byEquipment: { none: "bodyweight_lunge", dumbbells: "lunge", home: "lunge", gym: "lunge" } },
  pull: { key: "pull", options: ["lat_pulldown", "band_pull_apart", "reverse_fly", "two_dumbbell_row", "inverted_row", "superman"],
    byEquipment: { none: "superman", dumbbells: "two_dumbbell_row", home: "band_pull_apart", gym: "lat_pulldown" } },
  deadbug: { key: "deadbug", options: ["dead_bug", "plank", "side_plank"], byEquipment: same("dead_bug") },
  side: { key: "side", options: ["side_plank", "plank", "dead_bug"], byEquipment: same("side_plank") },
};

export const WORKOUT_A: SlotKey[] = ["squat", "push", "row", "bridge", "plank"];
export const WORKOUT_B: SlotKey[] = ["hinge", "press", "lunge", "pull", "deadbug"];
export const BELLY: SlotKey[] = ["plank", "deadbug", "side"];
export const WARMUP = ["arm_circles", "hip_circles", "warmup_squat", "mountain_climbers"];
export const STRETCH = ["hamstring_stretch", "hip_flexor_stretch", "chest_stretch", "childs_pose", "calf_stretch"];

export function fits(e: Exercise, equipment: Equipment) {
  return EQUIPMENT_LEVEL[e.needs] <= EQUIPMENT_LEVEL[equipment];
}

/** The exercise used for a slot: your own choice if it fits your equipment, else the default. */
export function exerciseForSlot(slot: SlotKey, equipment: Equipment, choices: Record<string, string>): string {
  const chosen = choices[slot];
  if (chosen && EXERCISES[chosen] && fits(EXERCISES[chosen], equipment)) return chosen;
  return SLOTS[slot].byEquipment[equipment];
}

/** Other exercises you can pick for "Change exercise". */
export function alternatives(slot: SlotKey, equipment: Equipment): string[] {
  return SLOTS[slot].options.filter((id) => fits(EXERCISES[id], equipment));
}

export function strengthSets(easyWeek: boolean) {
  return easyWeek ? 2 : 3;
}
export const BELLY_SETS = 2;

export interface RunPlan {
  kind: "2mile" | "intervals" | "long";
  title: string;
  miles: number;
  text: string;
}

export function runPlan(kind: "run" | "long_run", weekNo: number, easyWeek: boolean): RunPlan {
  if (kind === "run") {
    return easyWeek
      ? { kind: "2mile", title: "Easy run – 1.5 miles", miles: 1.5, text: "Easy week: run a little less, nice and slow." }
      : { kind: "2mile", title: "Run – 2 miles", miles: 2, text: "Run at a speed where you can still talk." };
  }
  if (easyWeek) return { kind: "long", title: "Easy run – 2 miles", miles: 2, text: "Easy week: slow and relaxed." };
  return weekNo % 2 === 1
    ? { kind: "intervals", title: "Fast and slow run – about 2.5 miles", miles: 2.5,
        text: "Warm up 5 minutes. Then 6 times: run fast for 1 minute, then slow for 2 minutes. Cool down 5 minutes." }
    : { kind: "long", title: "Longer easy run – 3 miles", miles: 3, text: "Slow and easy. You should be able to talk the whole time." };
}
