"use client";
import { useState } from "react";
import { Leaf, Shuffle } from "lucide-react";
import { niceDate } from "@/lib/dates";
import { easyWeekText, kindTitle } from "@/lib/plan";
import { slotExercise, type AppData } from "@/lib/useData";
import { BELLY, BELLY_SETS, runPlan, STRETCH, strengthSets, WARMUP, WORKOUT_A, WORKOUT_B } from "@/lib/workouts";
import { Card, HelpWord, Pill } from "../bits";
import { ExerciseCard, Checklist, pinDay } from "../today-parts";
import { BodyCheckCard, HabitsCard, needsBodyCheck, RunCard } from "../cards";
import { ChangeDaySheet } from "./Plan";

export function TodayScreen({ data, openFood }: { data: AppData; openFood: () => void }) {
  const today = data.today;
  const plan = data.calendar.find((d) => d.date === today)!;
  const [changeDay, setChangeDay] = useState(false);
  const [checkHidden, setCheckHidden] = useState(false);
  if (!plan) return null;
  const rest = data.profile?.rest_seconds ?? 75;
  const kind = plan.kind;
  const minutes = kind === "A" || kind === "B" ? data.profile?.minutes ?? 45 : kind === "rest" ? 30 : 40;
  const strength = kind === "A" || kind === "B";
  const slots = kind === "A" ? WORKOUT_A : kind === "B" ? WORKOUT_B : kind === "run" ? BELLY : [];
  const sets = strength ? strengthSets(plan.easyWeek) : BELLY_SETS;

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg text-muted-foreground">{niceDate(today)}</div>
        <h1 className="text-4xl font-black leading-tight">Today: {kindTitle(kind)}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Pill>⏱ {minutes} minutes</Pill>
          {plan.easyWeek && <Pill className="bg-primary/20 text-primary"><Leaf className="size-4" /><HelpWord word="Easy week" /></Pill>}
          <button onClick={() => setChangeDay(true)} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm"><Shuffle className="size-4" /> Change</button>
        </div>
        {plan.note && <p className="mt-3 rounded-2xl bg-muted p-3 text-lg">{plan.note}</p>}
        {plan.easyWeek && <p className="mt-3 rounded-2xl bg-primary/10 p-3 text-lg">{easyWeekText()}</p>}
      </div>

      {needsBodyCheck(data) && !checkHidden && <BodyCheckCard data={data} onDone={() => setCheckHidden(true)} />}

      {strength && <Checklist data={data} date={today} section="warmup" items={WARMUP} kind={kind} title="Warm-up (5 min)" word="Warm-up" />}

      {(kind === "run" || kind === "long_run") && (
        <RunCard data={data} date={today} kind={kind} plan={runPlan(kind, plan.weekNo, plan.easyWeek)} />
      )}

      {kind === "run" && (
        <Card><div className="text-2xl font-bold">Belly exercises (10 min)</div><p className="text-lg text-muted-foreground">After your run, or before. Your choice.</p></Card>
      )}

      {slots.map((slot) => {
        const { exerciseId, target } = slotExercise(data, slot);
        return (
          <ExerciseCard key={`${slot}-${exerciseId}`} data={data} date={today} section={strength ? "main" : "belly"} slot={slot}
            exerciseId={exerciseId} target={target} sets={sets} rest={strength ? rest : 45} kind={kind} easyWeek={plan.easyWeek} />
        );
      })}

      {kind === "rest" && (
        <>
          <Card>
            <div className="text-2xl font-bold">Rest day</div>
            <p className="mt-1 text-lg text-muted-foreground">Today your body rests and gets stronger. Do some easy stretching and take a walk.</p>
          </Card>
          <Checklist data={data} date={today} section="walk" items={["walk"]} kind={kind} title="Walk" />
        </>
      )}

      <Checklist data={data} date={today} section="stretch" items={STRETCH} kind={kind} title="Stretching (5 min)" word="Stretching" />

      <HabitsCard data={data} onOpenFood={openFood} />

      <ChangeDaySheet open={changeDay} onClose={() => setChangeDay(false)} onPick={async (k) => { await pinDay({ ...data, days: [] }, today, k); setChangeDay(false); }} current={kind} />
    </div>
  );
}
