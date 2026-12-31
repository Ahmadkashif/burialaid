/** What we keep about a family, and the checks on it. Used by the server and the browser. */
import { z } from "zod";
import { type Case, type FundId, lineKinds, payers, providers } from "../engine/index.ts";

const text = (max: number) => z.string().max(max).default("");
export const isDate = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s) && s >= "1890-01-01" && s <= "2100-12-31";
const date = z.string().refine(isDate, "Enter a real date");
const maybeDate = z.string().refine((s) => s === "" || isDate(s), "Enter a real date").default("");
const cents = z.number().int().min(0, "An amount can't be below zero").max(100_000_00, "That amount is too large");
const tri = z.enum(["yes", "no", "unsure"]);
const id = z.string().regex(/^[\w-]{1,40}$/);
export const fundIds = ["state", "va-burial", "va-plot", "va-transport", "ssa"] as const satisfies readonly FundId[];
/** The three things that get sent. One VA form covers three VA payments. */
export const claimIds = ["state", "va", "ssa"] as const;
export type ClaimId = (typeof claimIds)[number];

const Place = z.object({ name: text(120), street: text(120), city: text(60), state: text(20), zip: text(10), phone: text(30), email: text(120), taxId: text(20) });
export type Place = z.infer<typeof Place>;
export const Home = Place.extend({ fax: text(30), contact: text(100), title: text(60), license: text(40) });
export type Home = z.infer<typeof Home>;

export const LineSchema = z.object({ id, kind: z.enum(lineKinds), provider: z.enum(providers), amount: cents, label: z.string().max(120).optional(), required: z.boolean().optional() });

export const Doc = z.object({
  first: z.string().trim().min(1, "Enter a first name").max(60), middle: text(60), last: z.string().trim().min(1, "Enter a last name").max(60),
  died: date, state: z.string().regex(/^[A-Z]{2}$/, "Choose a state"),
  born: maybeDate, buried: maybeDate, street: text(120), city: text(60), zip: text(10), county: text(60), deathPlace: text(160),
  child: z.boolean().default(false),
  spouse: z.enum(["same-home", "apart", "none", "unsure"]).default("unsure"), childOnBenefits: tri.default("unsure"), worked: tri.default("unsure"),
  veteran: tri.default("unsure"), discharge: tri.default("unsure"), vaLink: z.enum(["service", "va-care", "benefits", "pending", "none", "unsure"]).default("unsure"), vaBar: tri.default("no"),
  resting: z.enum(["cemetery", "national", "state-veterans", "kept", "undecided"]).default("undecided"), enrolled: text(20),
  lines: z.array(LineSchema).max(80).default([]),
  payments: z.array(z.object({ id, from: z.enum(payers), toward: z.enum(["funeral", "cemetery", "extras"]), amount: cents, label: z.string().max(120).optional() })).max(60).default([]),
  policies: z.array(z.object({ id, benefit: cents, issued: date, company: z.string().max(80).optional(), number: z.string().max(40).optional() })).max(10).default([]),
  next: z.object({ first: text(60), middle: text(60), last: text(60), relation: z.enum(["spouse", "child", "parent", "executor", "other"]).default("other"), born: maybeDate, street: text(120), city: text(60), state: text(20), zip: text(10), phone: text(30), email: text(120) }),
  cemetery: Place, crematory: Place,
  service: z.object({ entered: maybeDate, left: maybeDate, branch: z.enum(["", "army", "navy", "air", "marines", "coast", "space"]).default(""), number: text(12), otherName: text(40), leftAt: text(120) }),
  va: z.object({ filer: z.enum(["next", "home"]).default("next"), diedAt: z.enum(["", "home", "va-paid", "va-hospital", "state-home", "other"]).default("") }),
  claims: z.partialRecord(z.enum(claimIds), z.object({ sent: date, how: text(120) })).default({}),
  outcomes: z.partialRecord(z.enum(fundIds), z.object({ result: z.enum(["paid", "denied"]), amount: cents.optional(), on: maybeDate })).default({}),
  papers: z.array(z.object({ name: z.string().max(200), file: id.optional() })).max(60).default([]),
  notes: text(4000),
});
export type Doc = z.infer<typeof Doc>;

/** Fills in every blank. The same defaults are used for a new family and for one saved by an older version. */
export const blank = { next: {}, cemetery: {}, crematory: {}, service: {}, va: {} };
export const readDoc = (raw: unknown): Doc => Doc.parse({ ...blank, ...(raw as object) });
export const NewFamily = z.object({ first: Doc.shape.first, last: Doc.shape.last, died: Doc.shape.died, state: Doc.shape.state });

/** Only what the engine needs. Names and addresses never reach it. */
export function toCase(d: Doc): Case {
  return {
    state: d.state, died: d.died, buried: d.buried || undefined, child: d.child, spouse: d.spouse, childOnBenefits: d.childOnBenefits, worked: d.worked, veteran: d.veteran,
    discharge: d.veteran === "yes" ? d.discharge : "yes", vaLink: d.vaLink, vaBar: d.vaBar, resting: d.resting, enrolled: d.enrolled,
    lines: d.lines, payments: d.payments, policies: d.policies, outcomes: d.outcomes,
  };
}
export const fullName = (p: { first: string; middle?: string; last: string }) => [p.first, p.middle, p.last].filter(Boolean).join(" ");
export const newId = () => Math.random().toString(36).slice(2, 10);
export const claimOf = (f: FundId): ClaimId => (f.startsWith("va") ? "va" : (f as "state" | "ssa"));
