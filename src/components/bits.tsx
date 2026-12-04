"use client";
import { useEffect, useState, type ReactNode } from "react";
import { X, Minus, Plus, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { WORDS } from "@/data/words";

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cn("rounded-3xl bg-card p-4 shadow-sm ring-1 ring-white/5", onClick && "cursor-pointer active:scale-[0.99] transition", className)}>
      {children}
    </div>
  );
}

/** A panel that slides up from the bottom. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-popover p-5 pb-10 pb-safe animate-in slide-in-from-bottom duration-200">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-2xl font-bold leading-tight">{title}</div>
          <button aria-label="Close" onClick={onClose} className="-mr-1 grid size-11 shrink-0 place-items-center rounded-full bg-muted">
            <X className="size-6" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A word with a small "?" button. Tap it to see the meaning. */
export function HelpWord({ word, children }: { word: keyof typeof WORDS | string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span className="inline-flex items-center gap-1">
        {children ?? word}
        <button
          type="button"
          aria-label={`What is ${word}?`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className="grid size-6 place-items-center rounded-full bg-muted text-sm font-bold text-muted-foreground"
        >
          ?
        </button>
      </span>
      <Sheet open={open} onClose={() => setOpen(false)} title={word}>
        <p className="text-xl leading-relaxed">{WORDS[word] ?? word}</p>
      </Sheet>
    </>
  );
}

export function NumberBox({
  value, onChange, step = 1, min = 0, label, suffix, wide,
}: { value: number | null; onChange: (v: number) => void; step?: number; min?: number; label?: string; suffix?: string; wide?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? (value == null ? "" : String(value));
  const commit = (v: number) => {
    if (Number.isFinite(v)) onChange(Math.max(min, Math.round(v * 100) / 100));
  };
  return (
    <div className="flex flex-col items-center gap-1">
      {label && <div className="text-sm text-muted-foreground">{label}</div>}
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`less ${label ?? ""}`} onClick={() => commit((value ?? 0) - step)} className="grid size-11 place-items-center rounded-xl bg-muted">
          <Minus className="size-5" />
        </button>
        <input
          inputMode="decimal"
          value={text}
          onFocus={(e) => { setDraft(text); e.target.select(); }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => { if (draft != null && draft.trim() !== "") commit(Number(draft.replace(",", "."))); setDraft(null); }}
          className={cn("h-11 rounded-xl bg-background text-center text-xl font-bold ring-1 ring-border", wide ? "w-24" : "w-16")}
          aria-label={label}
        />
        <button type="button" aria-label={`more ${label ?? ""}`} onClick={() => commit((value ?? 0) + step)} className="grid size-11 place-items-center rounded-xl bg-muted">
          <Plus className="size-5" />
        </button>
      </div>
      {suffix && <div className="text-xs text-muted-foreground">{suffix}</div>}
    </div>
  );
}

export function BigCheck({ checked, onClick, label }: { checked: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid size-14 shrink-0 place-items-center rounded-2xl border-2 transition",
        checked ? "border-good bg-good text-black" : "border-muted-foreground/40 bg-background"
      )}
    >
      {checked && <Check className="size-8" strokeWidth={3} />}
    </button>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm", className)}>{children}</span>;
}
