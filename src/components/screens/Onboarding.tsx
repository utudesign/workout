"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Equipment } from "@/data/exercises";
import { DEFAULT_REMINDER_TIME, deviceTimeZone, todayKey } from "@/lib/dates";
import { save } from "@/lib/store";
import type { AppData } from "@/lib/useData";
import { NumberBox } from "../bits";
import { Button } from "../ui/button";
import { EquipmentPicker } from "./Settings";

const DEFAULT_GOAL = "Lose belly fat, build some muscle, be healthy. Not bodybuilding.";

export function Onboarding({ data }: { data: AppData }) {
  const p = data.profile;
  const [step, setStep] = useState(0);
  const [age, setAge] = useState(p?.age ?? 40);
  const [height, setHeight] = useState(Number(p?.height_cm ?? 174));
  const [weight, setWeight] = useState(Number(p?.start_weight_kg ?? 90));
  const [equipment, setEquipment] = useState<Equipment | null>((p?.equipment as Equipment) ?? null);

  if (step === 0) {
    return (
      <div className="space-y-5 py-4">
        <div className="text-6xl">💪</div>
        <h1 className="text-4xl font-black leading-tight">Welcome to gum-app!</h1>
        <p className="text-xl">Your own coach. Every day around 5:15 pm, max 45 minutes.</p>
        <div className="space-y-4 rounded-3xl bg-card p-4">
          <div className="text-2xl font-bold">About me</div>
          <p className="text-lg text-muted-foreground">Man, turning 40. Check the numbers. You can change them later.</p>
          <div className="grid grid-cols-2 gap-4">
            <NumberBox label="Age" value={age} onChange={(v) => setAge(Math.round(v))} />
            <NumberBox label="Height (cm)" value={height} onChange={setHeight} wide />
            <NumberBox label="Weight (kg)" value={weight} step={0.5} onChange={setWeight} wide />
          </div>
          <p className="text-lg"><b>Goal:</b> {DEFAULT_GOAL}</p>
        </div>
        <Button size="xl" className="w-full" onClick={() => setStep(1)}>Next <ArrowRight /></Button>
      </div>
    );
  }
  return (
    <div className="space-y-5 py-4">
      <h1 className="text-4xl font-black leading-tight">What equipment do you have?</h1>
      <p className="text-xl text-muted-foreground">I will choose exercises that fit.</p>
      <EquipmentPicker value={equipment} onPick={setEquipment} />
      <Button size="xl" className="w-full" disabled={!equipment} onClick={async () => {
        await save("profile", "me", {
          sex: "male", age, height_cm: height, start_weight_kg: weight, goal: DEFAULT_GOAL, equipment, minutes: 45,
          rest_seconds: 75, reminder_on: true, start_date: todayKey(), onboarded: true,
          reminder_time: DEFAULT_REMINDER_TIME, time_zone: deviceTimeZone(),
        });
      }}>Let&apos;s start! <ArrowRight /></Button>
    </div>
  );
}
