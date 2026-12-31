/** Gets the blank official forms from the agencies and keeps them outside this repository. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { officialForms } from "../forms.ts";

export type Official = keyof typeof officialForms;
const folder = () => resolve(/* turbopackIgnore: true */ process.env.FORMS_DIR || join(process.env.DATA_DIR || "data", "forms"));
const good = (id: Official, b: Uint8Array) => createHash("sha256").update(b).digest("hex") === officialForms[id].sha256;
const failedAt = new Map<Official, number>(), coming = new Map<Official, Promise<Uint8Array | null>>();

/** Agency sites can be slow, so a download gets ten minutes and goes on after the person printing has stopped waiting. */
async function download(id: Official, path: string): Promise<Uint8Array | null> {
  const f = officialForms[id];
  try {
    const res = await fetch(f.url, { signal: AbortSignal.timeout(600_000), headers: { "user-agent": "Mozilla/5.0 (compatible; form-download)" } });
    if (!res.ok) throw new Error(`${f.url} answered ${res.status}`);
    const b = new Uint8Array(await res.arrayBuffer());
    if (!good(id, b)) throw new Error(`${f.name} is not the edition we know. Check the field map before using it.`);
    mkdirSync(folder(), { recursive: true });
    writeFileSync(`${path}.part`, b); renameSync(`${path}.part`, path);
    return b;
  } catch (e) { failedAt.set(id, Date.now()); console.error("Blank form:", (e as Error).message); return null; } finally { coming.delete(id); }
}

/** The blank form, or null when it can't be had in 15 seconds or the agency has changed it. The caller then prints a claim sheet. */
export async function blankForm(id: Official, { again = false } = {}): Promise<Uint8Array | null> {
  const path = join(folder(), officialForms[id].file);
  if (existsSync(path)) { const b = readFileSync(path); if (good(id, b)) return b; }
  if (process.env.FORMS_FETCH === "no") return null;
  if (!again && Date.now() - (failedAt.get(id) ?? 0) < 600_000) return null; // don't ask a site that just failed on every print
  const job = coming.get(id) ?? download(id, path);
  coming.set(id, job);
  if (again) return job;
  let timer: ReturnType<typeof setTimeout>;
  const enough = new Promise<null>((done) => { timer = setTimeout(done, 15_000, null); });
  return Promise.race([job, enough]).finally(() => clearTimeout(timer));
}
