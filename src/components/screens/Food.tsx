"use client";
import { ArrowLeft, Stethoscope } from "lucide-react";
import { dailyCalories, proteinGrams, PROTEIN_FOODS } from "@/lib/food";
import type { AppData } from "@/lib/useData";
import { Card, HelpWord } from "../bits";
import { HabitsCard } from "../cards";

export function FoodScreen({ data, back }: { data: AppData; back: () => void }) {
  const p = data.profile;
  const w = data.currentWeightKg;
  const c = dailyCalories({ sex: (p?.sex ?? "male") as "male", age: p?.age ?? 40, heightCm: Number(p?.height_cm ?? 174), weightKg: w });
  const protein = proteinGrams(w);
  return (
    <div className="space-y-4">
      <button onClick={back} className="flex items-center gap-2 text-lg text-muted-foreground"><ArrowLeft /> Back</button>
      <h1 className="text-4xl font-black">Food and habits</h1>
      <Card>
        <div className="text-lg text-muted-foreground">Eat about</div>
        <div className="text-5xl font-black text-primary">{c.target}</div>
        <div className="text-xl font-semibold"><HelpWord word="Calories">calories</HelpWord> per day</div>
        <p className="mt-3 text-lg">Your body uses about {c.use} calories a day (you train every day). Eating about 500 less helps you lose weight slowly and safely: about 0.5 kg per week.</p>
        <p className="mt-2 text-base text-muted-foreground">Based on your weight now: {w} kg. It updates when you add a new weight.</p>
        <p className="mt-2 text-base text-muted-foreground">Never eat less than {c.min} calories a day.</p>
      </Card>
      <Card>
        <div className="text-lg text-muted-foreground"><HelpWord word="Protein">Protein</HelpWord> goal</div>
        <div className="text-5xl font-black text-primary">{protein} g</div>
        <p className="mt-2 text-lg">That is 1.6 g for each kg you weigh. Protein helps you keep and build muscle while you lose fat.</p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          {PROTEIN_FOODS.map((f) => (
            <div key={f.name} className="flex items-center gap-3 rounded-2xl bg-background p-3">
              <span className="text-4xl">{f.icon}</span>
              <span className="flex-1 text-lg font-semibold">{f.name}</span>
              <span className="text-lg text-muted-foreground">≈ {f.grams} g</span>
            </div>
          ))}
        </div>
      </Card>
      <HabitsCard data={data} />
      <Card className="flex gap-3 bg-warn/10">
        <Stethoscope className="size-8 shrink-0 text-warn" />
        <p className="text-lg"><b>Talk to your doctor before big changes</b> to how you eat or train.</p>
      </Card>
    </div>
  );
}
