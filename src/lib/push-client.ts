"use client";
import { save } from "./store";
import { syncNow } from "./sync";

function b64ToBytes(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function idFor(endpoint: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(buf)).slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

/** Ask for permission and save this phone's push address. */
export async function turnOnReminders(): Promise<string> {
  if (!pushSupported()) return "This phone can't get reminders here. Add the app to your Home Screen first (see the steps below).";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "Notifications are not allowed. Go to iPhone Settings → Notifications → gum-app → Allow.";
  const reg = await navigator.serviceWorker.ready;
  const res = await fetch("/api/push/key");
  if (!res.ok) return "Could not reach the server. Try again with internet.";
  const { publicKey } = await res.json();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  const j = sub.toJSON();
  await save("push_subscriptions", await idFor(sub.endpoint), {
    endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "", device: navigator.userAgent.slice(0, 120),
  });
  await save("profile", "me", { reminder_on: true });
  await syncNow();
  return "ok";
}

export async function sendTest(token: string | null) {
  await syncNow();
  const r = await fetch("/api/push/test", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const j = await r.json().catch(() => ({}));
  return r.ok ? `Sent to ${j.sent ?? 0} device(s).` : j.error ?? "Could not send.";
}
