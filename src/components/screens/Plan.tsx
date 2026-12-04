"use client";
import { CheckCircle2, Circle, CircleDashed, Leaf, XCircle, Moon } from "lucide-react";
import { addDays, DAY_NAMES, mondayOf, shortDate, weekday } from "@/lib/dates";
import { easyWeekText, kindTitle, type DayKind, type DayPlan, type Status } from "@/lib/plan";
import type { AppData } from "@/lib/useData";
import { cn } from "@/lib/utils";
import { Card, HelpWord, Sheet } from "../bits";

export function StatusIcon({ s, className }: { s: Status; className?: string }) {
  const c = cn("size-7 shrink-0", className);
  if (s === "done") return <CheckCircle2 className={cn(c, "text-good")} />;
  if (s === "partly") return <CircleDashed className={cn(c, "text-warn")} />;
  if (s === "missed") return <XCircle className={cn(c, "text-bad")} />;
  if (s === "rest") return <Moon className={cn(c, "text-muted-foreground")} />;
  return <Circle className={cn(c, "text-muted-foreground")} />;
}

const KIND_TEXT: Record<DayKind, string> = {
  A: "Full-body strength: squat, push-up, row, bridge, plank",
  B: "Full-body strength: Romanian deadlift, press, lunge, pull, dead bug",
  run: "2-mile run + 10 minutes belly exercises",
  long_run: "Run with fast and slow parts, or a longer easy run",
  rest: "Stretching and walking",
};

export function ChangeDaySheet({ open, onClose, onPick, current }: { open: boolean; onClose: () => void; onPick: (k: DayKind) => void; current: DayKind }) {
  return (
    <Sheet open={open} onClose={onClose} title="Change today's workout">
      <p className="mb-3 text-lg text-muted-foreground">Busy or tired? Pick another workout for today. The plan moves the rest by itself. Try not to do strength two days in a row.</p>
      <div className="space-y-2">
        {(["A", "B", "run", "long_run", "rest"] as DayKind[]).map((k) => (
          <button key={k} onClick={() => onPick(k)} className={cn("w-full rounded-2xl p-4 text-left ring-1 ring-border", k === current ? "bg-primary text-primary-foreground" : "bg-card")}>
            <div className="text-xl font-bold">{kindTitle(k)}</div>
            <div className="opacity-80">{KIND_TEXT[k]}</div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function DayRow({ d, today }: { d: DayPlan; today: string }) {
  const isToday = d.date === today;
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl p-3", isToday ? "bg-primary/15 ring-2 ring-primary" : "bg-background")}>
      <div className="w-14 shrink-0 text-center">
        <div className="text-sm text-muted-foreground">{DAY_NAMES[weekday(d.date)].slice(0, 3)}</div>
        <div className="text-lg font-bold">{shortDate(d.date).split(" ")[1]}</div>
      </div>
      <div className="flex-1">
        <div className="text-xl font-bold">{kindTitle(d.kind)}{isToday && <span className="ml-2 text-base text-primary">Today</span>}</div>
        <div className="text-base text-muted-foreground">{KIND_TEXT[d.kind]}</div>
        {d.note && d.date >= today && <div className="mt-1 text-base text-warn">{d.note}</div>}
      </div>
      {d.date <= today && <StatusIcon s={d.status} />}
    </div>
  );
}

export function PlanScreen({ data }: { data: AppData }) {
  const mon = mondayOf(data.today);
  const weeks = [0, 1].map((w) => data.calendar.filter((d) => d.date >= addDays(mon, w * 7) && d.date <= addDays(mon, w * 7 + 6)));
  const todayPlan = data.calendar.find((d) => d.date === data.today);
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-black">My week</h1>
      <Card>
        <ul className="space-y-1 text-lg">
          <li>💪 <b>Mon, Wed, Fri:</b> strength (Workout A and B take turns)</li>
          <li>🏃 <b>Tue, Thu:</b> 2-mile run + 10 min belly</li>
          <li>⚡ <b>Sat:</b> fast/slow run or longer easy run</li>
          <li>🧘 <b>Sun:</b> stretching and walking (rest day)</li>
        </ul>
        <p className="mt-3 text-base text-muted-foreground">Missed a day? The workout moves to the next day by itself. Never two strength days in a row.</p>
      </Card>
      {weeks.map((days, w) => (
        <Card key={w}>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-2xl font-bold">{w === 0 ? "This week" : "Next week"}</div>
            {days[0]?.easyWeek && <span className="flex items-center gap-1 text-primary"><Leaf className="size-5" /><HelpWord word="Easy week" /></span>}
          </div>
          {days[0] && <div className="mb-2 text-base text-muted-foreground">Week {days[0].weekNo}</div>}
          <div className="space-y-2">{days.map((d) => <DayRow key={d.date} d={d} today={data.today} />)}</div>
        </Card>
      ))}
      <Card>
        <div className="flex items-center gap-2 text-2xl font-bold"><Leaf className="size-6 text-primary" /> Why an easy week?</div>
        <p className="mt-2 text-lg">{easyWeekText()}</p>
        {todayPlan && <p className="mt-2 text-base text-muted-foreground">You are in week {todayPlan.weekNo}. Next easy week: week {Math.ceil(todayPlan.weekNo / 5) * 5 || 5}.</p>}
      </Card>
    </div>
  );
}
