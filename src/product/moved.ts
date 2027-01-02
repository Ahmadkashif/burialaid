/** Says what moved when our rules changed, for a family that was saved before. The plan is worked out fresh each time, so without this a date or a sum would change without a word. */
import { dollars, exemptOn, long, type Plan } from "../engine/index.ts";
import type { Doc } from "./doc.ts";

/** Goes up by one each time a rule changes a date or an amount. 2: Wisconsin's last day and Indiana's amounts by date, January 2027. */
export const RULES = 2;
export function movedDates(savedUnder: number, d: Pick<Doc, "state" | "claims" | "outcomes" | "died">, plan: Pick<Plan, "funds">): string[] {
  const state = plan.funds.find((f) => f.id === "state");
  if (!state || state.status === "no" || d.claims.state || d.outcomes.state) return [];
  const { date, safe, last } = state.deadline, free = exemptOn(d.died);
  if (savedUnder < 2 && d.state === "IN" && free.funeral !== 2500_00) return [`Indiana's amounts have changed. We left the first ${dollars(2500_00)} of other money alone for the funeral and ${dollars(1000_00)} for the cemetery. For a death on ${long(d.died)} it is ${dollars(free.funeral)} and ${dollars(free.cemetery)}, so the figures here can differ from the ones you saw before.`];
  return savedUnder < 2 && d.state === "WI" && safe && date && last ? [`Wisconsin's date has changed. It was ${long(last)}. It is now ${long(date)} to be safe, because the state's own papers disagree.`] : [];
}
