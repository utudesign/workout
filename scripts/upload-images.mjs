// Copies the exercise pictures we use from free-exercise-db (public domain) to Supabase Storage.
// Run: node --env-file=.env.local scripts/upload-images.mjs
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const src = readFileSync(new URL("../src/data/exercises.ts", import.meta.url), "utf8");
const folders = [...new Set([...src.matchAll(/(?:dbId|picture): "([^"]+)"/g)].map((m) => m[1]))];
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY);
const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
let ok = 0;
for (const f of folders) {
  for (const i of [0, 1]) {
    const res = await fetch(`${BASE}${f}/${i}.jpg`);
    if (!res.ok) { console.error("missing", f, i, res.status); continue; }
    const buf = Buffer.from(await res.arrayBuffer());
    const { error } = await sb.storage.from("exercise-images").upload(`${f}/${i}.jpg`, buf, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
    if (error) console.error(f, i, error.message); else ok++;
  }
}
console.log(`uploaded ${ok} pictures for ${folders.length} exercises`);
