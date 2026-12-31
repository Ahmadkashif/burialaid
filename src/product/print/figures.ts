import type { Payer, Plan } from "../../engine/index.ts";
import type { Doc } from "../doc.ts";

export const given = (d: Doc, toward: "funeral" | "cemetery", from?: Payer[]) => d.payments.filter((p) => p.toward === toward && (!from || from.includes(p.from))).reduce((n, p) => n + p.amount, 0);
/** VA money we expect toward one side of the bill. */
export const va = (plan: Plan, which: "funeral" | "cemetery") => plan.funds.filter((f) => f.status === "yes" && (which === "cemetery" ? f.id === "va-plot" : f.id === "va-burial" || f.id === "va-transport")).reduce((n, f) => n + f.low, 0);
