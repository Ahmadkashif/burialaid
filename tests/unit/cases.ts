import type { Case, Line, LineKind, Payer, Payment, Provider } from "@/engine";
export const d = (n: number) => Math.round(n * 100);
let n = 0;
export const line = (kind: LineKind, dollars: number, provider: Provider = "funeral", more: Partial<Line> = {}): Line => ({ id: `l${n++}`, kind, provider, amount: d(dollars), ...more });
export const pay = (from: Payer, dollars: number, toward: Payment["toward"] = "funeral"): Payment => ({ id: `p${n++}`, from, toward, amount: d(dollars) });
/** Nobody else pays, nobody is a veteran, no Social Security: only the state is in play. */
export const only = (state: string, enrolled: string, lines: Line[], more: Partial<Case> = {}): Case => ({
  state, enrolled, lines, died: "2026-11-10", buried: "2026-11-16", spouse: "none", childOnBenefits: "no", worked: "no", veteran: "no", discharge: "yes", vaLink: "none", vaBar: "no",
  resting: "cemetery", payments: [], policies: [], ...more,
});
export const vet = { veteran: "yes", discharge: "yes", vaLink: "benefits", vaBar: "no" } as const;
export const widowed = { spouse: "same-home", worked: "yes" } as const;
export const today = "2026-11-20";
