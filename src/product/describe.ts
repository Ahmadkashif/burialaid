/** Says what changed between two versions of a family, in words for the history. */
import { dollars, long, states } from "../engine/index.ts";
import type { Doc } from "./doc.ts";
import { fundShort, kindName, payerName, stateName } from "./words.ts";

const label: Partial<Record<keyof Doc, string>> = {
  first: "first name", middle: "middle name", last: "last name", died: "date of death", state: "state", born: "date of birth", buried: "date of burial", street: "address", city: "city", zip: "zip code", county: "county", deathPlace: "place of death",
  child: "parents' answer", spouse: "answer about the spouse", childOnBenefits: "answer about children", worked: "answer about work", veteran: "answer about military service", discharge: "answer about the discharge", vaLink: "answer about VA", vaBar: "answer about VA exclusions",
  resting: "resting place", enrolled: "answer about state help", next: "contact's details", cemetery: "cemetery's details", crematory: "crematory's details", service: "service record", va: "VA claim details", notes: "notes",
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
type Item = { id: string; amount?: number; benefit?: number };
function list<T extends Item>(old: T[], now: T[], name: (x: T) => string): string[] {
  const out: string[] = [];
  const money = (x: T) => dollars(x.amount ?? x.benefit ?? 0);
  for (const n of now) {
    const o = old.find((x) => x.id === n.id);
    if (!o) out.push(`Added ${name(n)}, ${money(n)}`);
    else if (!same(o, n)) out.push(money(o) !== money(n) ? `Changed ${name(n)} from ${money(o)} to ${money(n)}` : `Changed ${name(n)}`);
  }
  for (const o of old) if (!now.some((x) => x.id === o.id)) out.push(`Took off ${name(o)}, ${money(o)}`);
  return out;
}
const plain = (k: keyof Doc, v: unknown): string | null =>
  v === "" ? "blank" : k === "state" ? stateName(String(v)) : k === "enrolled" ? Object.values(states).flatMap((s) => s.enrolled).find((e) => e.id === v)?.label ?? "none" : typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) ? long(v) : typeof v === "string" && ["first", "middle", "last", "city", "zip"].includes(k) ? v : v === "yes" ? "yes" : v === "no" ? "no" : v === "unsure" ? "not sure" : null;

export function describe(old: Doc, now: Doc): string[] {
  const out = [
    ...list(old.lines, now.lines, (l) => l.label || kindName[l.kind]),
    ...list(old.payments, now.payments, (p) => `payment (${payerName[p.from].toLowerCase()})`),
    ...list(old.policies, now.policies, () => "life insurance"),
  ];
  for (const c of ["state", "va", "ssa"] as const) if (!same(old.claims[c], now.claims[c])) out.push(now.claims[c] ? `Marked the ${c === "state" ? "state" : c === "va" ? "VA" : "Social Security"} claim as sent on ${long(now.claims[c].sent)}` : `Marked the ${c === "state" ? "state" : c === "va" ? "VA" : "Social Security"} claim as not sent`);
  for (const f of Object.keys(fundShort) as (keyof typeof fundShort)[]) if (!same(old.outcomes[f], now.outcomes[f])) {
    const o = now.outcomes[f];
    out.push(!o ? `${fundShort[f]}: answer cleared` : o.result === "paid" ? `${fundShort[f]} paid ${dollars(o.amount ?? 0)}` : `${fundShort[f]} turned down`);
  }
  if (!same(old.papers, now.papers)) {
    const had = new Set(old.papers.map((p) => p.name)), has = new Set(now.papers.map((p) => p.name));
    for (const p of now.papers) if (!had.has(p.name)) out.push(`Paper ready: ${p.name}`);
    for (const p of old.papers) if (!has.has(p.name)) out.push(`Paper not ready: ${p.name}`);
    if (!out.length) out.push("Changed the attached papers");
  }
  for (const k of Object.keys(label) as (keyof Doc)[]) if (!same(old[k], now[k])) { const v = plain(k, now[k]); out.push(`Changed ${label[k]}${v ? ` to ${v}` : ""}`); }
  return out;
}
