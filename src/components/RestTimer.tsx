"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Timer, X, Plus } from "lucide-react";
import { HelpWord } from "./bits";

// One rest timer for the whole app.
let endsAt: number | null = null;
let total = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let audio: AudioContext | null = null;

/** iPhone only plays sound after a tap, so we "unlock" sound on the first tap. */
export function unlockSound() {
  try {
    if (!audio) audio = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
}

export function beep(times = 3) {
  try {
    unlockSound();
    if (!audio) return;
    const ctx = audio;
    for (let n = 0; n < times; n++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.value = 880;
      const t = ctx.currentTime + n * 0.35;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.3);
    }
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
}

export function startRest(seconds: number) {
  unlockSound();
  total = seconds;
  endsAt = Date.now() + seconds * 1000;
  emit();
}
export function stopRest() {
  endsAt = null;
  emit();
}
function addRest(s: number) {
  if (endsAt) {
    endsAt += s * 1000;
    total += s;
    emit();
  }
}

export function RestTimerBar() {
  const end = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => endsAt, () => null);
  const [now, setNow] = useState(() => Date.now());
  const beeped = useRef<number | null>(null);
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= end && beeped.current !== end) {
        beeped.current = end;
        beep();
        setTimeout(() => endsAt === end && stopRest(), 4000);
      }
    }, 250);
    return () => clearInterval(t);
  }, [end]);
  if (!end) return null;
  const left = Math.max(0, Math.ceil((end - Math.max(now, end - total * 1000)) / 1000));
  const done = left === 0;
  const pct = total ? (left / total) * 100 : 0;
  return (
    <div className="fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg px-3">
      <div className={`relative overflow-hidden rounded-2xl p-3 shadow-2xl ring-1 ${done ? "bg-good text-black ring-good" : "bg-popover ring-white/10"}`}>
        {!done && <div className="absolute inset-y-0 left-0 bg-primary/20 transition-all" style={{ width: `${pct}%` }} />}
        <div className="relative flex items-center gap-3">
          <Timer className="size-8 shrink-0" />
          <div className="flex-1">
            <div className="text-sm opacity-80"><HelpWord word="Rest">Rest</HelpWord></div>
            <div className="text-3xl font-black tabular-nums">{done ? "Go! Next set" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</div>
          </div>
          {!done && (
            <button onClick={() => addRest(15)} className="grid h-12 place-items-center rounded-xl bg-muted px-3 text-base font-bold text-foreground">
              <span className="flex items-center"><Plus className="size-4" />15s</span>
            </button>
          )}
          <button aria-label="Stop rest timer" onClick={stopRest} className="grid size-12 place-items-center rounded-xl bg-muted text-foreground">
            <X className="size-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
