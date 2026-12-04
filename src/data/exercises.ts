// All exercises in the app. Pictures come from free-exercise-db (Unlicense / public domain).
// Every exercise has: 2 pictures (start + end), 3 short steps (the main 5 use your own text),
// and 1 "Be careful" tip.

export type Equipment = "none" | "dumbbells" | "home" | "gym";
export type Kind = "weight" | "reps" | "time";

export interface Exercise {
  id: string; // our id
  dbId: string; // free-exercise-db folder name
  name: string;
  area: string; // simple body part
  needs: Equipment; // smallest equipment level needed
  kind: Kind;
  steps: string[];
  careful: string;
  /** default target */
  reps?: number;
  seconds?: number;
  weightKg?: number; // start weight
  stepKg?: number; // how much to add when it is easy
  maxReps?: number; // bodyweight: after this, go to the harder version
  maxSeconds?: number;
  perSide?: "leg" | "arm" | "side"; // "each leg" / "each arm" / "each side"
  weightNote?: string; // e.g. "one dumbbell", "each hand"
  easier?: string;
  harder?: string;
}

export const EQUIPMENT_LEVEL: Record<Equipment, number> = { none: 0, dumbbells: 1, home: 2, gym: 3 };

export const EQUIPMENT_INFO: Record<Equipment, { title: string; text: string; picture: string }> = {
  none: { title: "No equipment", text: "Only my body and the floor.", picture: "Pushups" },
  dumbbells: { title: "Dumbbells", text: "I have some dumbbells (and a chair).", picture: "Goblet_Squat" },
  home: { title: "Home gym", text: "Dumbbells, a bench, bands, maybe a bar.", picture: "One-Arm_Dumbbell_Row" },
  gym: { title: "Full gym", text: "I go to a gym with machines.", picture: "Wide-Grip_Lat_Pulldown" },
};

const list: Exercise[] = [
  // ---------- MAIN 5 (your text) ----------
  {
    id: "goblet_squat", dbId: "Goblet_Squat", name: "Goblet squat", area: "Legs", needs: "dumbbells", kind: "weight",
    steps: [
      "Hold one dumbbell at your chest.",
      "Sit down like sitting in a chair, then stand up.",
      "Feet a little wider than your shoulders.",
      "Keep your chest up and your heels on the floor.",
    ],
    careful: "Go down only as low as feels OK for your knees.",
    reps: 10, weightKg: 12, stepKg: 2.5, weightNote: "one dumbbell", easier: "bodyweight_squat",
  },
  {
    id: "romanian_deadlift", dbId: "Stiff-Legged_Dumbbell_Deadlift", name: "Romanian deadlift", area: "Back of legs and butt",
    needs: "dumbbells", kind: "weight",
    steps: [
      "Hold dumbbells in front of your legs.",
      "Push your hips back and slide the weights down your legs.",
      "Knees bend only a little. Stand up again.",
    ],
    careful: "Keep your back FLAT. Never round your back.",
    reps: 10, weightKg: 10, stepKg: 2.5, weightNote: "each hand", easier: "glute_bridge",
  },
  {
    id: "push_up", dbId: "Pushups", name: "Push-up", area: "Chest and arms", needs: "none", kind: "reps",
    steps: [
      "Body straight like a board, from head to heels.",
      "Lower your chest close to the floor, then push up.",
      "Too hard? Put your hands on a table, or knees on the floor.",
    ],
    careful: "Don't let your hips drop down.",
    reps: 8, maxReps: 15, easier: "incline_push_up", harder: "feet_up_push_up",
  },
  {
    id: "one_arm_row", dbId: "One-Arm_Dumbbell_Row", name: "One-arm dumbbell row", area: "Back", needs: "dumbbells", kind: "weight",
    steps: [
      "One hand and one knee on a bench.",
      "Pull the dumbbell up to your hip, then lower it slowly.",
      "Pull with your elbow.",
    ],
    careful: "Keep your back flat and don't twist your body.",
    reps: 10, weightKg: 12, stepKg: 2, perSide: "arm", weightNote: "one dumbbell", easier: "superman",
  },
  {
    id: "plank", dbId: "Plank", name: "Plank", area: "Belly", needs: "none", kind: "time",
    steps: [
      "Lie face down, then lift your body onto your forearms and toes.",
      "Hold still. Squeeze your belly. Breathe normally.",
      "Start with 20–30 seconds.",
    ],
    careful: "Hips not too high and not too low.",
    seconds: 30, maxSeconds: 60,
  },

  // ---------- EXTRA STRENGTH ----------
  {
    id: "dead_bug", dbId: "Dead_Bug", name: "Dead bug", area: "Belly", needs: "none", kind: "reps",
    steps: [
      "Lie on your back. Arms up to the sky, knees up, bent like a table.",
      "Slowly move one arm back and the other leg out, close to the floor.",
      "Come back and switch sides.",
    ],
    careful: "Keep your lower back pressed down on the floor.",
    reps: 8, maxReps: 12, perSide: "side",
  },
  {
    id: "shoulder_press", dbId: "Dumbbell_Shoulder_Press", name: "Dumbbell shoulder press", area: "Shoulders and arms",
    needs: "dumbbells", kind: "weight",
    steps: [
      "Sit or stand. Hold a dumbbell in each hand at your shoulders.",
      "Push the weights straight up over your head.",
      "Lower them slowly back to your shoulders.",
    ],
    careful: "Don't bend your back backwards. Squeeze your belly.",
    reps: 10, weightKg: 8, stepKg: 1, weightNote: "each hand", easier: "feet_up_push_up",
  },
  {
    id: "lunge", dbId: "Dumbbell_Lunges", name: "Lunge", area: "Legs and butt", needs: "dumbbells", kind: "weight",
    steps: [
      "Stand tall with a dumbbell in each hand.",
      "Take a big step forward and bend both knees.",
      "Push back up to standing. Switch legs.",
    ],
    careful: "Your front knee stays over your foot, not past your toes.",
    reps: 8, weightKg: 6, stepKg: 2.5, perSide: "leg", weightNote: "each hand", easier: "bodyweight_lunge",
  },
  {
    id: "bodyweight_lunge", dbId: "Bodyweight_Walking_Lunge", name: "Lunge (no weights)", area: "Legs and butt", needs: "none",
    kind: "reps",
    steps: [
      "Stand tall, hands on your hips.",
      "Take a big step forward and bend both knees.",
      "Push back up. Switch legs.",
    ],
    careful: "Go slowly. Hold a wall if you lose balance.",
    reps: 8, maxReps: 15, perSide: "leg", harder: "lunge",
  },
  {
    id: "glute_bridge", dbId: "Butt_Lift_Bridge", name: "Glute bridge", area: "Butt and back of legs", needs: "none", kind: "reps",
    steps: [
      "Lie on your back. Knees bent, feet flat on the floor.",
      "Push your hips up until your body is straight from knees to shoulders.",
      "Squeeze your butt, then lower slowly.",
    ],
    careful: "Push with your heels. Don't push your back too high.",
    reps: 12, maxReps: 20, harder: "single_leg_bridge",
  },
  {
    id: "single_leg_bridge", dbId: "Single_Leg_Glute_Bridge", name: "One-leg glute bridge", area: "Butt and back of legs",
    needs: "none", kind: "reps",
    steps: [
      "Lie on your back. One foot on the floor, the other leg up.",
      "Push your hips up with the foot on the floor.",
      "Lower slowly. Switch legs.",
    ],
    careful: "Keep your hips level. Don't twist.",
    reps: 8, maxReps: 15, perSide: "leg", easier: "glute_bridge",
  },
  {
    id: "lat_pulldown", dbId: "Wide-Grip_Lat_Pulldown", name: "Lat pulldown", area: "Back", needs: "home", kind: "weight",
    steps: [
      "Sit at the machine. Hold the bar wide.",
      "Pull the bar down to your upper chest.",
      "Let it go up slowly.",
    ],
    careful: "Don't swing your body. Don't pull behind your head.",
    reps: 10, weightKg: 30, stepKg: 2.5, weightNote: "on the machine", easier: "band_pull_apart",
  },
  {
    id: "band_pull_apart", dbId: "Band_Pull_Apart", name: "Band pull", area: "Upper back", needs: "home", kind: "reps",
    steps: [
      "Hold a band in front of you with straight arms.",
      "Pull the band apart until it touches your chest.",
      "Come back slowly.",
    ],
    careful: "Keep your shoulders down, away from your ears.",
    reps: 12, maxReps: 20,
  },
  {
    id: "two_dumbbell_row", dbId: "Bent_Over_Two-Dumbbell_Row", name: "Bent-over row", area: "Back", needs: "dumbbells",
    kind: "weight",
    steps: [
      "Hold a dumbbell in each hand. Bend forward with a flat back.",
      "Pull both dumbbells up to your belly.",
      "Lower them slowly.",
    ],
    careful: "Keep your back FLAT. Bend your knees a little.",
    reps: 10, weightKg: 8, stepKg: 2, weightNote: "each hand", easier: "superman",
  },
  {
    id: "reverse_fly", dbId: "Reverse_Flyes", name: "Reverse fly", area: "Upper back", needs: "home", kind: "weight",
    steps: [
      "Lie face down on a bench with a light dumbbell in each hand.",
      "Lift your arms out to the sides, like wings.",
      "Lower them slowly.",
    ],
    careful: "Use light weights. Arms almost straight.",
    reps: 12, weightKg: 4, stepKg: 1, weightNote: "each hand",
  },
  {
    id: "superman", dbId: "Superman", name: "Superman", area: "Back", needs: "none", kind: "reps",
    steps: [
      "Lie face down, arms straight in front of you.",
      "Lift your arms, chest and legs a little off the floor.",
      "Hold 2 seconds, then lower slowly.",
    ],
    careful: "Lift only a little. Look at the floor, not up.",
    reps: 10, maxReps: 15, harder: "inverted_row",
  },
  {
    id: "inverted_row", dbId: "Inverted_Row", name: "Body row", area: "Back", needs: "home", kind: "reps",
    steps: [
      "Lie under a strong bar or sturdy table. Hold it with both hands.",
      "Body straight. Pull your chest up to the bar.",
      "Lower yourself slowly.",
    ],
    careful: "Make sure the bar or table is strong and will not move.",
    reps: 8, maxReps: 15, easier: "superman",
  },
  {
    id: "bodyweight_squat", dbId: "Bodyweight_Squat", name: "Squat (no weights)", area: "Legs", needs: "none", kind: "reps",
    steps: [
      "Stand with feet a little wider than your shoulders.",
      "Sit down like sitting in a chair, arms in front of you.",
      "Stand up again.",
    ],
    careful: "Keep your heels on the floor and your chest up.",
    reps: 12, maxReps: 20, harder: "goblet_squat",
  },
  {
    id: "split_squat", dbId: "Split_Squat_with_Dumbbells", name: "Split squat", area: "Legs and butt", needs: "dumbbells",
    kind: "weight",
    steps: [
      "Stand with one foot in front, one foot behind. Dumbbell in each hand.",
      "Bend both knees and go straight down.",
      "Push back up. Do all reps, then switch legs.",
    ],
    careful: "Go down slowly. Your front heel stays on the floor.",
    reps: 8, weightKg: 6, stepKg: 2.5, perSide: "leg", weightNote: "each hand",
  },
  {
    id: "incline_push_up", dbId: "Incline_Push-Up", name: "Push-up on a table", area: "Chest and arms", needs: "none",
    kind: "reps",
    steps: [
      "Put your hands on a table, bench or kitchen counter.",
      "Body straight. Lower your chest to the edge.",
      "Push back up.",
    ],
    careful: "Make sure the table will not slide.",
    reps: 10, maxReps: 15, harder: "push_up",
  },
  {
    id: "feet_up_push_up", dbId: "Push-Ups_With_Feet_Elevated", name: "Push-up, feet up", area: "Chest and shoulders",
    needs: "none", kind: "reps",
    steps: [
      "Put your feet on a chair or bench, hands on the floor.",
      "Lower your head and chest close to the floor.",
      "Push back up.",
    ],
    careful: "This is hard. Keep your body straight and your belly tight.",
    reps: 6, maxReps: 12, easier: "push_up",
  },
  {
    id: "side_plank", dbId: "Side_Bridge", name: "Side plank", area: "Side of belly", needs: "none", kind: "time",
    steps: [
      "Lie on your side on one forearm.",
      "Lift your hips so your body is a straight line.",
      "Hold, then switch sides.",
    ],
    careful: "Too hard? Keep your knees on the floor.",
    seconds: 20, maxSeconds: 45, perSide: "side",
  },

  // ---------- WARM-UP ----------
  {
    id: "arm_circles", dbId: "Arm_Circles", name: "Arm circles", area: "Warm-up", needs: "none", kind: "time",
    steps: ["Stand tall. Arms straight out to the sides.", "Make small circles, then bigger circles.", "Change direction after 30 seconds."],
    careful: "Go easy. No pain.",
    seconds: 60,
  },
  {
    id: "hip_circles", dbId: "Standing_Hip_Circles", name: "Knee lifts and hip circles", area: "Warm-up", needs: "none",
    kind: "time",
    steps: ["Stand tall. Hold a wall if you need.", "Lift one knee and make a big slow circle with it.", "Switch legs."],
    careful: "Move slowly and stay in control.",
    seconds: 60,
  },
  {
    id: "warmup_squat", dbId: "Bodyweight_Squat", name: "Slow squats", area: "Warm-up", needs: "none", kind: "reps",
    steps: ["Feet a little wider than your shoulders.", "Sit down slowly like into a chair.", "Stand up. Easy and slow."],
    careful: "Only go as low as feels OK.",
    reps: 10,
  },
  {
    id: "mountain_climbers", dbId: "Mountain_Climbers", name: "Easy mountain climbers", area: "Warm-up", needs: "none",
    kind: "time",
    steps: ["Start in a push-up position.", "Bring one knee toward your chest, then the other.", "Go slow and easy."],
    careful: "Too hard? Put your hands on a table or chair.",
    seconds: 60,
  },

  // ---------- STRETCHING ----------
  {
    id: "hamstring_stretch", dbId: "Hamstring_Stretch", name: "Back of leg stretch", area: "Stretching", needs: "none",
    kind: "time",
    steps: ["Lie on your back.", "Lift one straight leg and hold it behind the knee.", "Hold 30 seconds. Switch legs."],
    careful: "Feel a soft pull, never pain.",
    seconds: 60,
  },
  {
    id: "hip_flexor_stretch", dbId: "Standing_Hip_Flexors", name: "Front of hip stretch", area: "Stretching", needs: "none",
    kind: "time",
    steps: ["Kneel on one knee, the other foot in front.", "Push your hips gently forward.", "Hold 30 seconds. Switch sides."],
    careful: "Put a towel under your knee.",
    seconds: 60,
  },
  {
    id: "chest_stretch", dbId: "Chest_And_Front_Of_Shoulder_Stretch", name: "Chest stretch", area: "Stretching", needs: "none",
    kind: "time",
    steps: ["Stand next to a wall or door.", "Put your arm on it and turn your body away.", "Hold 30 seconds. Switch arms."],
    careful: "Move slowly. Stop if your shoulder hurts.",
    seconds: 60,
  },
  {
    id: "childs_pose", dbId: "Childs_Pose", name: "Child's pose", area: "Stretching", needs: "none", kind: "time",
    steps: ["Kneel and sit back on your heels.", "Put your arms forward and your head down.", "Breathe slowly and relax."],
    careful: "If your knees hurt, put a pillow under them.",
    seconds: 45,
  },
  {
    id: "calf_stretch", dbId: "Calf_Stretch_Hands_Against_Wall", name: "Calf stretch", area: "Stretching", needs: "none",
    kind: "time",
    steps: ["Hands on a wall. One foot back.", "Keep the back heel on the floor and lean forward.", "Hold 30 seconds. Switch legs."],
    careful: "Good after running. Go slowly.",
    seconds: 60,
  },

  // ---------- RUNNING / WALKING ----------
  {
    id: "run", dbId: "Trail_Running_Walking", name: "Run", area: "Heart and legs", needs: "none", kind: "time",
    steps: ["Start with 3–5 minutes of easy walking.", "Run at a speed where you can still talk.", "Walk 3 minutes at the end to cool down."],
    careful: "Pain in a knee or ankle? Stop and walk.",
  },
  {
    id: "walk", dbId: "Trail_Running_Walking", name: "Easy walk", area: "Rest day", needs: "none", kind: "time",
    steps: ["Walk outside or inside for 20–30 minutes.", "Easy speed. You can talk.", "Enjoy it. This is your rest day."],
    careful: "Rest days help your body get stronger.",
    seconds: 1500,
  },
];

export const EXERCISES: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]));
export const ALL_EXERCISES = list;

export function exercise(id: string): Exercise {
  const e = EXERCISES[id];
  if (!e) throw new Error(`Unknown exercise ${id}`);
  return e;
}

/** All free-exercise-db folders the app uses (for uploading + caching pictures). */
export const ALL_PICTURE_FOLDERS = Array.from(new Set(list.map((e) => e.dbId).concat(Object.values(EQUIPMENT_INFO).map((i) => i.picture))));

export const GITHUB_IMAGE_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

export function pictureUrls(dbId: string): [string, string] {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (base) {
    const b = `${base.replace(/\/$/, "")}/storage/v1/object/public/exercise-images/${dbId}/`;
    return [`${b}0.jpg`, `${b}1.jpg`];
  }
  return [`${GITHUB_IMAGE_BASE}${dbId}/0.jpg`, `${GITHUB_IMAGE_BASE}${dbId}/1.jpg`];
}

export function fallbackPictureUrl(dbId: string, i: 0 | 1) {
  return `${GITHUB_IMAGE_BASE}${dbId}/${i}.jpg`;
}

/** "3 sets × 10 reps", "3 sets × 30 seconds", "8 reps each side" */
export function amountText(e: Exercise, sets: number, reps?: number, seconds?: number) {
  const side = e.perSide ? ` each ${e.perSide}` : "";
  if (e.kind === "time") return `${sets > 1 ? `${sets} sets × ` : ""}${fmtSeconds(seconds ?? e.seconds ?? 30)}${side}`;
  return `${sets > 1 ? `${sets} sets × ` : ""}${reps ?? e.reps} reps${side}`;
}

export function fmtSeconds(s: number) {
  if (s < 60) return `${s} seconds`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}
