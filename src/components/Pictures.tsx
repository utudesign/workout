"use client";
import { useEffect, useRef, useState } from "react";
import { fallbackPictureUrl, pictureUrls } from "@/data/exercises";
import { cn } from "@/lib/utils";

/**
 * Start + end picture. Switches by itself like a small animation.
 * Swipe or tap the dots to see one picture; tap again to start the animation.
 */
export function Pictures({ dbId, className, auto = true, rounded = "rounded-2xl" }: { dbId: string; className?: string; auto?: boolean; rounded?: string }) {
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const main = pictureUrls(dbId);
  const urls = [0, 1].map((k) => (failed[`${dbId}/${k}`] ? fallbackPictureUrl(dbId, k as 0 | 1) : main[k]));
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(auto);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setI((x) => (x ? 0 : 1)), 1300);
    return () => clearInterval(t);
  }, [playing]);

  const onErr = (k: 0 | 1) => setFailed((f) => (f[`${dbId}/${k}`] ? f : { ...f, [`${dbId}/${k}`]: true }));

  return (
    <div className={cn("relative overflow-hidden bg-black select-none", rounded, className)}
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (startX.current == null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 30) {
          setPlaying(false);
          setI(dx < 0 ? 1 : 0);
        }
      }}
    >
      <div className="relative aspect-[850/569] w-full">
        {[0, 1].map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={k}
            src={urls[k]}
            alt={k === 0 ? "Start position" : "End position"}
            onError={() => onErr(k as 0 | 1)}
            draggable={false}
            className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-500", i === k ? "opacity-100" : "opacity-0")}
          />
        ))}
      </div>
      <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2">
        {(["Start", "End"] as const).map((label, k) => (
          <button
            key={label}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!playing && i === k) setPlaying(true);
              else {
                setPlaying(false);
                setI(k);
              }
            }}
            className={cn("rounded-full px-3 py-1 text-sm font-semibold backdrop-blur", i === k ? "bg-white text-black" : "bg-black/50 text-white")}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
