"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarDays, CloudOff, Cloud, CloudUpload, History, Home, LineChart, Settings } from "lucide-react";
import { useData } from "@/lib/useData";
import { configureSync, getSyncState, loadLastSynced, pendingCount, requestSync, setOnline, subscribeSync } from "@/lib/sync";
import { setTokenGetter, supabaseRemote } from "@/lib/supabase";
import { ALL_PICTURE_FOLDERS, pictureUrls } from "@/data/exercises";
import { cn } from "@/lib/utils";
import { RestTimerBar } from "./RestTimer";
import { TodayScreen } from "./screens/Today";
import { PlanScreen } from "./screens/Plan";
import { HistoryScreen } from "./screens/History";
import { ProgressScreen } from "./screens/Progress";
import { SettingsScreen } from "./screens/Settings";
import { FoodScreen } from "./screens/Food";
import { Onboarding } from "./screens/Onboarding";

type Tab = "today" | "plan" | "history" | "progress" | "settings" | "food";
const TABS: { key: Tab; label: string; icon: typeof Home }[] = [
  { key: "today", label: "Today", icon: Home },
  { key: "plan", label: "Plan", icon: CalendarDays },
  { key: "history", label: "History", icon: History },
  { key: "progress", label: "Progress", icon: LineChart },
  { key: "settings", label: "Settings", icon: Settings },
];
const UID_KEY = "gum_uid";

function SyncBadge() {
  const s = useSyncExternalStore(subscribeSync, getSyncState, getSyncState);
  const pending = useLiveQuery(() => pendingCount(), [], 0);
  if (!s.online)
    return <span className="flex items-center gap-1 rounded-full bg-warn/20 px-3 py-1 text-sm font-semibold text-warn"><CloudOff className="size-4" /> Offline{pending ? ` · ${pending} waiting` : ""}</span>;
  if (pending)
    return <span className="flex items-center gap-1 rounded-full bg-warn/20 px-3 py-1 text-sm font-semibold text-warn"><CloudUpload className="size-4 animate-pulse" /> Waiting to sync</span>;
  return <span className="flex items-center gap-1 rounded-full bg-good/15 px-3 py-1 text-sm font-semibold text-good"><Cloud className="size-4" /> Saved</span>;
}

export function AppShell() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const router = useRouter();
  const data = useData();
  const sync = useSyncExternalStore(subscribeSync, getSyncState, getSyncState);
  const [tab, setTab] = useState<Tab>("today");
  const cachedUid = useSyncExternalStore(
    () => () => {},
    () => { try { return localStorage.getItem(UID_KEY); } catch { return null; } },
    () => null
  );
  const [waited, setWaited] = useState(false);
  const [waitedLong, setWaitedLong] = useState(false);
  const tokenRef = useRef(getToken);
  const loadedRef = useRef(isLoaded);
  useEffect(() => {
    tokenRef.current = getToken;
    loadedRef.current = isLoaded;
  });

  // Remember who is logged in, so the app also opens without internet.
  useEffect(() => {
    void loadLastSynced();
    const t = setTimeout(() => setWaited(true), 6000);
    const t2 = setTimeout(() => setWaitedLong(true), 25000);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    // Only go to the login page when we are online (offline, Clerk can't check).
    if (isLoaded && !isSignedIn && navigator.onLine) router.replace("/sign-in");
  }, [isLoaded, isSignedIn, router]);

  const uid = userId ?? cachedUid;
  useEffect(() => {
    if (userId) try { localStorage.setItem(UID_KEY, userId); } catch {}
    setTokenGetter(async () => {
      try { return (await tokenRef.current()) ?? null; } catch { return null; }
    });
    if (uid) configureSync(supabaseRemote(), uid);
  }, [userId, uid]);

  // Online / offline, and sync when the app comes back to the front.
  useEffect(() => {
    const on = () => {
      setOnline(true);
      // If the app was opened with no internet, the login code could not load.
      // Reload once so we can log in and send the waiting items (they are safe on the phone).
      setTimeout(() => { if (!loadedRef.current && navigator.onLine) location.reload(); }, 3000);
    };
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const vis = () => {
      if (document.visibilityState !== "visible") return;
      if (!loadedRef.current && navigator.onLine) on();
      else requestSync(0);
    };
    document.addEventListener("visibilitychange", vis);
    const iv = setInterval(() => requestSync(0), 60000);
    navigator.storage?.persist?.().catch(() => {});
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      document.removeEventListener("visibilitychange", vis);
      clearInterval(iv);
    };
  }, []);

  // Service worker: works offline, caches pictures, shows reminders.
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(async () => {
      const reg = await navigator.serviceWorker.ready;
      const urls = ALL_PICTURE_FOLDERS.flatMap((f) => pictureUrls(f));
      reg.active?.postMessage({ type: "cache-pictures", urls });
    }).catch(() => {});
  }, []);

  // Tab in the address (#plan) so the back button works.
  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1) as Tab;
      setTab(["today", "plan", "history", "progress", "settings", "food"].includes(h) ? h : "today");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const go = (t: Tab) => {
    if (location.hash.slice(1) !== t) location.hash = t;
    window.scrollTo({ top: 0 });
  };

  if (!uid || !data.loaded) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <div className="text-5xl">💪</div>
          <div className="mt-3 text-2xl font-bold">gum-app</div>
          <div className="mt-2 text-lg text-muted-foreground">{waited && !uid ? "Please connect to the internet to log in the first time." : "Loading…"}</div>
        </div>
      </div>
    );
  }

  const needsOnboarding = !data.profile?.onboarded;
  // Before showing "first start" questions, check the cloud for your saved data,
  // so a new phone never writes over it. (Logged in: wait up to 25 s; otherwise 6 s.)
  if (needsOnboarding && !sync.firstPullDone && sync.online && !(isSignedIn ? waitedLong : waited)) {
    return <div className="grid min-h-dvh place-items-center text-xl text-muted-foreground">Loading your data…</div>;
  }

  return (
    <div className="mx-auto min-h-dvh max-w-lg">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-background/90 px-4 pb-2 pt-safe backdrop-blur">
        <div className="pt-2 text-xl font-black tracking-tight">gum<span className="text-primary">·</span>app</div>
        <div className="pt-2"><SyncBadge /></div>
      </header>
      <main className="px-4 pb-40 pt-2">
        {needsOnboarding ? <Onboarding data={data} /> :
          tab === "today" ? <TodayScreen data={data} openFood={() => go("food")} /> :
          tab === "plan" ? <PlanScreen data={data} /> :
          tab === "history" ? <HistoryScreen data={data} /> :
          tab === "progress" ? <ProgressScreen data={data} /> :
          tab === "food" ? <FoodScreen data={data} back={() => history.back()} /> :
          <SettingsScreen data={data} />}
      </main>
      {!needsOnboarding && (
        <>
          <RestTimerBar />
          <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-safe backdrop-blur">
            <div className="mx-auto grid max-w-lg grid-cols-5">
              {TABS.map(({ key, label, icon: Icon }) => {
                const active = tab === key || (key === "today" && tab === "food");
                return (
                  <button key={key} onClick={() => go(key)} className={cn("flex h-[68px] flex-col items-center justify-center gap-1 text-sm font-semibold", active ? "text-primary" : "text-muted-foreground")}>
                    <Icon className="size-7" strokeWidth={active ? 2.5 : 2} />
                    {label}
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
