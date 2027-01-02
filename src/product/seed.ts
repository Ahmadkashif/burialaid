import { addDays } from "../engine/dates.ts";
import type { Scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";
import { addFamily, saveHome } from "./families.ts";
import { Home, readDoc } from "./doc.ts";

/** The last working day on or before `x`. Offices and cemeteries are closed at weekends, on Christmas Day and on New Year's Day. */
const workday = (x: string): string => ([0, 6].includes(new Date(`${x}T00:00:00Z`).getUTCDay()) || /12-25|01-01/.test(x) ? workday(addDays(x, -1)) : x);
/** When things happened in the sample, counted back from today. */
export function sampleDays(now: string) {
  const ago = (n: number) => addDays(now, -n), day = (n: number) => (/12-25|01-01/.test(ago(n)) ? ago(n + 1) : ago(n));
  const brandt = { died: day(6), buried: workday(ago(1)) }, kept = workday(ago(12));
  return { brandt, reyes: { died: day(20), asked: workday(addDays(kept, -1)), buried: kept, va: workday(ago(7)) }, fernleigh: { died: day(41), buried: workday(ago(33)) } };
}
/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name is made up. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  const days = sampleDays(today({ id }));
  saveHome({ id, data }, Home.parse({ name: "Larkfield Funeral Home (sample)", street: "210 Mill Road", city: "Sampleton", state: "WI", zip: "53000", phone: "414-555-0110", fax: "414-555-0111", email: "office@larkfield.example.com", taxId: "00-0000000", contact: "June Ellery", title: "Funeral director", license: "SAMPLE-1" }));
  // The one to open first: $215 over Wisconsin's limit, a veteran, and a widow at home.
  addFamily(data, readDoc({
    first: "Walter", middle: "James", last: "Brandt", ...days.brandt, born: "1947-03-14", state: "WI", street: "18 Alder Street", city: "Sampleton", zip: "53000", county: "Sample County", deathPlace: "Sampleton Care Center, Sampleton, WI",
    spouse: "same-home", childOnBenefits: "no", worked: "yes", veteran: "yes", discharge: "yes", vaLink: "benefits", vaBar: "no", resting: "cemetery", enrolled: "ebd",
    lines: [
      { id: "s1", kind: "services", provider: "funeral", amount: 2150_00 }, { id: "s2", kind: "care", provider: "funeral", amount: 640_00 }, { id: "s3", kind: "transfer", provider: "funeral", amount: 330_00 },
      { id: "s4", kind: "casket", provider: "funeral", amount: 1595_00, label: "Oak casket" }, { id: "s5", kind: "obituary", provider: "outside", amount: 210_00 }, { id: "s6", kind: "certificates", provider: "outside", amount: 60_00 },
      { id: "s7", kind: "plot", provider: "cemetery", amount: 900_00 }, { id: "s8", kind: "opening", provider: "cemetery", amount: 850_00 },
    ],
    payments: [{ id: "p1", from: "family", toward: "funeral", amount: 300_00, label: "Daughter" }],
    next: { first: "Rose", last: "Brandt", relation: "spouse", born: "1950-08-02", street: "18 Alder Street", city: "Sampleton", state: "WI", zip: "53000", phone: "414-555-0123", email: "rose@example.com" },
    cemetery: { name: "Sampleton Green Cemetery", street: "1 Hill Lane", city: "Sampleton", state: "WI", zip: "53000", phone: "414-555-0130" },
    service: { entered: "1966-05-10", left: "1968-05-09", branch: "army" }, va: { filer: "next", diedAt: "home" }, papers: [{ name: "Death certificate" }],
  }));
  addFamily(data, readDoc({
    first: "Dolores", last: "Reyes", died: days.reyes.died, buried: days.reyes.buried, born: "1939-11-30", state: "PA", city: "Sampleville", zip: "17000", county: "Sample County", spouse: "same-home", childOnBenefits: "no", worked: "yes", veteran: "yes", discharge: "yes", vaLink: "benefits", resting: "kept", enrolled: "ssi",
    lines: [{ id: "a", kind: "cremation", provider: "funeral", amount: 1395_00, label: "Direct cremation" }, { id: "b", kind: "flowers", provider: "outside", amount: 120_00 }],
    next: { first: "Luis", last: "Reyes", relation: "spouse", phone: "717-555-0142" }, claims: { state: { sent: days.reyes.asked, how: "Fax" }, va: { sent: days.reyes.va, how: "Post" } },
  }));
  addFamily(data, readDoc({
    first: "Harold", last: "Fernleigh", ...days.fernleigh, born: "1944-06-21", state: "IN", city: "Samplefield", zip: "46000", county: "Sample County", spouse: "none", childOnBenefits: "no", worked: "yes", veteran: "no", vaLink: "none", resting: "cemetery", enrolled: "a",
    lines: [{ id: "a", kind: "services", provider: "funeral", amount: 2400_00 }, { id: "b", kind: "casket", provider: "funeral", amount: 950_00 }, { id: "c", kind: "vault", provider: "cemetery", amount: 700_00 }, { id: "d", kind: "opening", provider: "cemetery", amount: 600_00 }],
    payments: [{ id: "p", from: "family", toward: "funeral", amount: 1000_00 }], next: { first: "Nora", last: "Fernleigh", relation: "child", phone: "317-555-0155" },
  }));
}
