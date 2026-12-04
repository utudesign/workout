import { db } from "./db";
import { mergeRemote, requestSync } from "./sync";
import { COMMON, TABLES, TABLE_NAMES, type TableName } from "./tables";

export async function exportAll() {
  const tables: Record<string, unknown[]> = {};
  for (const t of TABLE_NAMES) {
    const rows = await db().t(t).toArray();
    tables[t] = rows.map((r) => {
      const o: Record<string, unknown> = {};
      for (const c of [...COMMON, ...TABLES[t]]) o[c] = (r as unknown as Record<string, unknown>)[c] ?? null;
      return o;
    });
  }
  return { app: "gum-app", version: 1, exported_at: new Date().toISOString(), tables };
}

function csvCell(v: unknown) {
  if (v == null) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(data: Awaited<ReturnType<typeof exportAll>>) {
  const cols = ["table", ...COMMON, ...Array.from(new Set(TABLE_NAMES.flatMap((t) => [...TABLES[t]])))];
  const lines = [cols.join(",")];
  for (const t of TABLE_NAMES) {
    for (const r of data.tables[t] as Record<string, unknown>[]) {
      lines.push(cols.map((c) => (c === "table" ? t : csvCell(r[c]))).join(","));
    }
  }
  return lines.join("\n");
}

/** Save a file. On iPhone this opens the Share sheet → "Save to Files" (iCloud Drive). */
export async function saveFile(name: string, text: string, type: string) {
  const file = new File([text], name, { type });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Load a backup file. It merges: the newest change wins, nothing is doubled. */
export async function importBackup(text: string): Promise<number> {
  const data = JSON.parse(text);
  if (data?.app !== "gum-app" || !data.tables) throw new Error("This is not a gum-app backup file.");
  let n = 0;
  for (const t of TABLE_NAMES) {
    const rows = (data.tables[t] ?? []) as Record<string, unknown>[];
    const valid = rows.filter((r) => typeof r.id === "string" && typeof r.updated_at === "string");
    await mergeRemote(t as TableName, valid, true);
    n += valid.length;
  }
  requestSync(0);
  return n;
}
