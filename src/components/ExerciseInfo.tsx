"use client";
import { AlertTriangle } from "lucide-react";
import { EXERCISES } from "@/data/exercises";
import { Pictures } from "./Pictures";
import { Sheet } from "./bits";
import type { ReactNode } from "react";

export function ExerciseInfoSheet({ exerciseId, open, onClose, extra }: { exerciseId: string; open: boolean; onClose: () => void; extra?: ReactNode }) {
  const e = EXERCISES[exerciseId];
  if (!e) return null;
  return (
    <Sheet open={open} onClose={onClose} title={e.name}>
      <Pictures dbId={e.dbId} />
      <p className="mt-2 text-center text-sm text-muted-foreground">Swipe the picture, or tap Start / End.</p>
      <div className="mt-3 text-lg text-muted-foreground">{e.area}</div>
      <ol className="mt-3 space-y-3">
        {e.steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-xl leading-snug">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex gap-3 rounded-2xl bg-warn/15 p-4 text-xl text-warn">
        <AlertTriangle className="mt-0.5 size-7 shrink-0" />
        <div><b>Be careful:</b> {e.careful}</div>
      </div>
      {extra}
    </Sheet>
  );
}
