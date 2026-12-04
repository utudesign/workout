"use client";
import { useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { TrendingDown, TrendingUp, Trash2 } from "lucide-react";
import { shortDate } from "@/lib/dates";
import { softDelete } from "@/lib/store";
import type { AppData } from "@/lib/useData";
import { Card, HelpWord } from "../bits";
import { BodyCheckCard, fmtTime } from "../cards";

function Chart({ points, unit, color }: { points: { date: string; v: number }[]; unit: string; color: string }) {
  if (points.length < 2) return <p className="py-6 text-center text-lg text-muted-foreground">The chart shows after 2 entries.</p>;
  const vals = points.map((p) => p.v);
  const pad = Math.max(1, (Math.max(...vals) - Math.min(...vals)) * 0.2);
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <LineChart data={points.map((p) => ({ ...p, label: shortDate(p.date) }))} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#aaa", fontSize: 13 }} tickLine={false} axisLine={false} minTickGap={20} />
          <YAxis domain={[Math.floor(Math.min(...vals) - pad), Math.ceil(Math.max(...vals) + pad)]} tick={{ fill: "#aaa", fontSize: 13 }} tickLine={false} axisLine={false} width={44} />
          <Tooltip contentStyle={{ background: "#222", border: "none", borderRadius: 12, color: "#fff" }} formatter={(v) => [`${v} ${unit}`, ""]} />
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={3} dot={{ r: 4, fill: color }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Change({ first, last, unit, label }: { first?: number | null; last?: number | null; unit: string; label: string }) {
  if (first == null || last == null) return null;
  const d = Math.round((last - first) * 10) / 10;
  const down = d < 0;
  return (
    <div className="rounded-2xl bg-background p-3 text-center">
      <div className="text-base text-muted-foreground">{label}</div>
      <div className={`flex items-center justify-center gap-1 text-3xl font-black ${d === 0 ? "" : down ? "text-good" : "text-warn"}`}>
        {d !== 0 && (down ? <TrendingDown /> : <TrendingUp />)}{d > 0 ? "+" : ""}{d} {unit}
      </div>
    </div>
  );
}

export function ProgressScreen({ data }: { data: AppData }) {
  const [showForm, setShowForm] = useState(false);
  const startW = Number(data.profile?.start_weight_kg ?? 0) || null;
  const weights = data.body.filter((b) => b.weight_kg != null).map((b) => ({ date: b.date, v: Number(b.weight_kg) }));
  const waists = data.body.filter((b) => b.waist_cm != null).map((b) => ({ date: b.date, v: Number(b.waist_cm) }));
  const runs = data.runs.filter((r) => r.seconds && r.kind === "2mile").sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({ date: r.date, v: Math.round(((r.seconds ?? 0) / 60) * 10) / 10 }));
  const firstWeight = startW ?? weights[0]?.v;
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-black">Progress</h1>
      <Card>
        <div className="text-2xl font-bold">Since day 1</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Change label="Weight" first={firstWeight} last={weights.at(-1)?.v ?? firstWeight} unit="kg" />
          <Change label="Waist" first={waists[0]?.v} last={waists.at(-1)?.v} unit="cm" />
        </div>
        {!waists.length && <p className="mt-2 text-base text-muted-foreground">Do your weekly check to see your change.</p>}
      </Card>

      {showForm ? <BodyCheckCard data={data} onDone={() => setShowForm(false)} /> : (
        <button onClick={() => setShowForm(true)} className="h-14 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground">+ Add weight and waist</button>
      )}

      <Card><div className="text-2xl font-bold">Weight (kg)</div><Chart points={startW && weights[0]?.date !== data.startDate ? [{ date: data.startDate, v: startW }, ...weights] : weights} unit="kg" color="oklch(0.84 0.19 135)" /></Card>
      <Card><div className="text-2xl font-bold"><HelpWord word="Waist">Waist (cm)</HelpWord></div><Chart points={waists} unit="cm" color="oklch(0.8 0.15 220)" /></Card>
      <Card>
        <div className="text-2xl font-bold">2-mile run time (minutes)</div>
        <p className="text-base text-muted-foreground">Lower is faster.</p>
        <Chart points={runs} unit="min" color="oklch(0.85 0.16 60)" />
      </Card>

      {data.body.length > 0 && (
        <Card>
          <div className="mb-2 text-2xl font-bold">My checks</div>
          {[...data.body].reverse().map((b) => (
            <div key={b.id} className="flex items-center justify-between border-b border-border py-2 text-lg last:border-0">
              <span>{shortDate(b.date)}</span>
              <span>{b.weight_kg ?? "–"} kg · {b.waist_cm ?? "–"} cm</span>
              <button aria-label="Delete" onClick={() => softDelete("body_checks", [b.id])} className="grid size-10 place-items-center rounded-full text-muted-foreground"><Trash2 className="size-5" /></button>
            </div>
          ))}
        </Card>
      )}
      {data.runs.length > 0 && (
        <Card>
          <div className="mb-2 text-2xl font-bold">My runs</div>
          {[...data.runs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12).map((r) => (
            <div key={r.id} className="flex justify-between border-b border-border py-2 text-lg last:border-0">
              <span>{shortDate(r.date)}</span><span>{r.distance_mi} mi · {fmtTime(r.seconds)}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
