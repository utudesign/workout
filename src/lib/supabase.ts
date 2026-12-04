"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Remote } from "./sync";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

let client: SupabaseClient | null = null;
let getToken: () => Promise<string | null> = async () => null;

export function setTokenGetter(fn: () => Promise<string | null>) {
  getToken = fn;
}

/** Supabase client that uses your Clerk login (Supabase "third-party auth"). */
export function supabase(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      accessToken: async () => (await getToken()) ?? null,
    });
  }
  return client;
}

export function supabaseRemote(): Remote | null {
  const sb = supabase();
  if (!sb) return null;
  return {
    async loggedInAs(userId) {
      const token = await getToken();
      if (!token) return false;
      try {
        const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        return payload.sub === userId;
      } catch {
        return false;
      }
    },
    async upsert(table, rows) {
      const { error } = await sb.from(table).upsert(rows, { onConflict: "user_id,id" });
      if (error) throw new Error(`${table}: ${error.message}`);
    },
    async pullSince(table, since) {
      const out: Record<string, unknown>[] = [];
      // small overlap so we never miss a row; merging twice is safe.
      const from = since ? new Date(Date.parse(since) - 5000).toISOString() : null;
      for (let page = 0; page < 50; page++) {
        let q = sb.from(table).select("*").order("server_updated_at", { ascending: true }).range(page * 1000, page * 1000 + 999);
        if (from) q = q.gt("server_updated_at", from);
        const { data, error } = await q;
        if (error) throw new Error(`${table}: ${error.message}`);
        out.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return out;
    },
  };
}
