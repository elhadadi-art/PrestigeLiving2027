import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Postgres checks table privileges BEFORE Row Level Security. Recent Supabase projects no
// longer grant them automatically on tables created in SQL, so a policy without a matching
// GRANT fails with "permission denied for table ..." (error 42501).

const dir = path.resolve(__dirname, "../../supabase/migrations");
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(path.join(dir, f), "utf8"))
  .join("\n")
  .replace(/--.*$/gm, "")
  .toLowerCase();

const list = (s: string | undefined) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);

/** "select:anon:public.properties" for every privilege granted on a public table. */
function tableGrants(): Set<string> {
  const out = new Set<string>();
  for (const m of sql.matchAll(/grant\s+([\w\s,]+?)\s+on\s+(?:table\s+)?([\w.,\s]+?)\s+to\s+([\w\s,]+?);/g)) {
    const [, privs, tables, roles] = m;
    for (const p of list(privs)) for (const t of list(tables)) for (const r of list(roles)) {
      out.add(`${p}:${r}:${t}`);
    }
  }
  return out;
}

describe("Supabase migrations", () => {
  it("grants every privilege that a public-table policy relies on", () => {
    const grants = tableGrants();
    const missing: string[] = [];
    for (const m of sql.matchAll(/create policy\s+"[^"]+"\s+on\s+(public\.\w+)\s+for\s+(\w+)\s+to\s+([\w\s,]+?)\s+(?:using|with)/g)) {
      const [, table, cmd, roles] = m;
      for (const role of list(roles)) {
        const key = `${cmd}:${role}:${table}`;
        if (!grants.has(key) && !grants.has(`all:${role}:${table}`)) missing.push(key);
      }
    }
    expect(missing).toEqual([]);
  });

  it("lets the roles used in policies execute public.is_admin()", () => {
    const m = sql.match(/grant\s+execute\s+on\s+function\s+public\.is_admin\(\)\s+to\s+([\w\s,]+?);/);
    expect(m && list(m[1]).sort()).toEqual(["anon", "authenticated"]);
  });

  it("never lets visitors read the admins table", () => {
    expect(tableGrants().has("select:anon:public.admins")).toBe(false);
  });
});
