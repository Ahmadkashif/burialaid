/** What is still to do for a family. The list, the family's screen, their private page and the printed page all read it from here. */
import { daysBetween, long } from "../engine/dates.ts";
import type { Plan, Step } from "../engine/types.ts";
import { claimOf, type Doc } from "./doc.ts";

type Known = Pick<Doc, "claims" | "outcomes">;
/** A step is done once its claim is sent or answered. */
export const isDone = (s: Step, d: Known) => !!s.fund && (!!d.claims[claimOf(s.fund)] || !!d.outcomes[s.fund]);
export const openSteps = (p: Pick<Plan, "steps">, d: Known) => p.steps.filter((s) => !isDone(s, d));

/** The next date to meet, and any claim whose date has gone by. Asking before the burial can't be put right later, so it is never "missed". */
export function nextStep(p: Pick<Plan, "steps">, d: Known, today: string) {
  const open = openSteps(p, d), dated = open.filter((s) => s.by).sort((a, b) => a.by!.localeCompare(b.by!));
  const missed = dated.filter((s) => s.by! < today && s.id !== "ask-state"), next = dated.find((s) => s.by! >= today) ?? open.find((s) => !s.by) ?? null;
  return { next, missed, by: missed[0]?.by ?? next?.by ?? null };
}
export function inDays(by: string, today: string) {
  const n = daysBetween(today, by);
  return n < 0 ? `was due ${long(by)}` : n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;
}
