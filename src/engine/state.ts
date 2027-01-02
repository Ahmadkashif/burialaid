import { addDays, dollars, long } from "./dates.ts";
import { co, exemptOn, ind, ma, pa, wi } from "./rules.ts";
import type { Case, Limit, Line, Part, Payer, StateCode, Why } from "./types.ts";

/** Federal money we expect, and where it goes on the bill. */
export type Federal = { burial: number; plot: number; transport: number; ssa: number; ssaToSpouse: boolean };
export type StateSum = { parts: Part[]; limits: Limit[]; why: Why[]; warnings: Why[]; split?: { together: number; apart: number }; estimate?: boolean };

const pos = (n: number) => Math.max(0, n);
const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);
const limitOf = (key: string, label: string, counted: number, cap: number, source: string, text: string): Limit =>
  ({ key, label, counted, cap, over: pos(counted - cap), room: pos(cap - counted), source, sum: text });

export const extras = new Set(["flowers", "obituary", "clergy", "clothing"]);
export const isCemeteryWI = (l: Line) => l.provider === "cemetery" || l.provider === "crematory" || !!l.required;
export const isCemeteryIN = (l: Line) => l.provider === "cemetery" || l.kind === "vault" || l.kind === "opening" || l.kind === "plot";

export function given(c: Case, toward: "funeral" | "cemetery" | null, from?: Payer[]) {
  return sum(c.payments.filter((p) => (toward ? p.toward === toward : p.toward !== "extras") && (from ? from.includes(p.from) : p.from !== "discount")));
}
const discount = (c: Case, toward: "funeral" | "cemetery" | null) => given(c, toward, ["discount"]);

function wisconsin(c: Case, f: Federal, check = true): StateSum {
  const warnings: Why[] = [];
  const lines = c.lines.filter((l) => l.kind !== "coroner");
  const coroner = sum(c.lines.filter((l) => l.kind === "coroner"));
  if (coroner) warnings.push({ text: `Leave the coroner or medical examiner fee of ${dollars(coroner)} off the Wisconsin application. A provider the program pays does not owe it.`, source: "wi_manual" });
  const cem = lines.filter(isCemeteryWI), fun = lines.filter((l) => !isCemeteryWI(l));
  const outside = sum(fun.filter((l) => l.provider === "outside"));
  const counted = sum(fun) - Math.min(outside, wi.outsideFree);
  const total = sum(cem);
  const noBill = c.lines.length === 0;

  // VA money pays the part it is for first, and any rest goes to the other part.
  let fu = sum(fun) - discount(c, "funeral") - given(c, "funeral") - f.burial - f.transport;
  let cu = total - discount(c, "cemetery") - given(c, "cemetery") - f.plot;
  if (fu < 0) { cu += fu; fu = 0; }
  if (cu < 0) { fu = pos(fu + cu); cu = 0; }
  if (counted > wi.funeralCap) warnings.push({ text: "If something out of the ordinary pushed the funeral bill over the limit, you can ask for special circumstances. Send a written reason and the receipts. Wisconsin decides case by case and pays at most $500.", source: "wi_manual" });
  const limits = [
    limitOf("funeral", "Funeral home bill", counted, wi.funeralCap, "wi_manual", `${dollars(sum(fun))} on the bill${outside ? `, less ${dollars(Math.min(outside, wi.outsideFree))} of outside charges that Wisconsin leaves out` : ""}`),
    ...(total ? [limitOf("cemetery", "Cemetery and crematory bill", total, wi.cemeteryCap, "wi_manual", `${dollars(total)} on the bill`)] : []),
  ];
  const a = noBill ? wi.funeral : limits[0].over ? 0 : Math.min(wi.funeral, fu);
  const b = noBill ? wi.cemetery : total > wi.cemeteryCap ? 0 : Math.min(wi.cemetery, cu);

  const extra = c.policies.filter((p) => p.issued >= wi.policyFrom).reduce((n, p) => n + pos(p.benefit - wi.policyFree), 0);
  const apart: [number, number] = [pos(a - Math.round(extra * 0.6)), pos(b - Math.round(extra * 0.4))];
  const shareA = a + b ? Math.round((extra * a) / (a + b)) : 0;
  const together: [number, number] = [pos(a - shareA), pos(b - (extra - shareA))];
  const mustJoin = cem.some((l) => l.required);
  const useApart = !mustJoin && a > 0 && b > 0 && apart[0] + apart[1] > together[0] + together[1];
  const [x, y] = extra && useApart ? apart : together;
  const why: Why[] = [];
  if (extra) why.push({ text: `Life insurance issued since October 3, 2016 takes a dollar off for each dollar over ${dollars(wi.policyFree)}: ${dollars(extra)} here.`, source: "wi_manual" });
  // The manual lists the other money that counts, and VA is not on the list. We count it, and say so when it changes the sum.
  const without = (g: Partial<Federal>) => wisconsin(c, { ...f, ...g }, false).parts.reduce((n, p) => n + p.low, 0) !== x + y;
  const byVa = check && !noBill && (f.burial || f.plot || f.transport) ? without({ burial: 0, plot: 0, transport: 0 }) : false;
  if (byVa) { const only = !without({ burial: 0, transport: 0 }); warnings.push({ text: `Wisconsin's ${dollars(x + y)} is an estimate. We count ${only ? "VA's plot money" : "VA's money"} as paid by another source. The state's manual doesn't name VA there, so the state decides.`, source: "wi_manual" }); }
  const part = (label: string, n: number, note?: string): Part => ({ label, low: n, high: n, claim: n, note });
  return {
    limits, warnings, why, estimate: byVa,
    parts: [part("Funeral", x, limits[0].over ? `The bill is ${dollars(limits[0].over)} over the limit, so this part is nothing.` : undefined), ...(total || noBill ? [part("Cemetery or crematory", y, total > wi.cemeteryCap ? "This bill is over its limit, so this part is nothing." : undefined)] : [])],
    split: extra && a > 0 && b > 0 && !mustJoin ? { together: together[0] + together[1], apart: apart[0] + apart[1] } : undefined,
  };
}

/** The sum in sections 4810.05.05 and 4810.10.05 of the manual, from what has been received so far. */
export const indianaToday = (bill: number, got: number, max: number, free: number) => Math.min(pos(bill - got), pos(max - pos(got - free)));
/** Indiana subtracts money received beyond an exempt amount. If the family settles the whole bill, that makes a limit nobody prints. */
function indianaPart(label: string, bill: number, got: number, off: number, max: number, exempt: { low: number; high: number }, noBill: boolean): Part {
  if (noBill) return { label, low: max, high: max, claim: max };
  const unpaid = pos(bill - off - got);
  // Every dollar the family pays to clear the rest is a contribution too, so past `max + free` the aid chases itself down to nothing.
  const settled = (free: number) => (got + unpaid > max + free ? 0 : Math.min(unpaid, pos(max - pos(got - free))));
  return { label, low: settled(exempt.low), high: settled(exempt.high), claim: indianaToday(bill - off, got, max, exempt.high) };
}
function indiana(c: Case, f: Federal, today: string): StateSum {
  const noBill = c.lines.length === 0;
  const lines = c.lines.filter((l) => !(l.kind === "marker"));
  const cem = lines.filter(isCemeteryIN), fun = lines.filter((l) => !isCemeteryIN(l));
  const inGround = c.resting !== "kept" && c.resting !== "national";
  const F = sum(fun), C = sum(cem);
  // Money beyond one part's bill pays toward the other.
  let gf = given(c, "funeral") + f.burial + f.transport, gc = given(c, "cemetery") + f.plot;
  const spareF = noBill ? 0 : pos(gf - pos(F - discount(c, "funeral"))), spareC = noBill ? 0 : pos(gc - pos(C - discount(c, "cemetery")));
  if (spareF) { gf -= spareF; gc += spareF; } else if (spareC) { gc -= spareC; gf += spareC; }
  // The manual gives amounts from each July 1 and doesn't say which day decides. We plan with the day of death, the smaller, and show both when a July 1 lies between it and the claim.
  const lastDay = addDays(c.died, ind.days), low = exemptOn(c.died), high = exemptOn(today < c.died ? c.died : today < lastDay ? today : lastDay);
  const a = indianaPart("Funeral", F, gf, discount(c, "funeral"), ind.funeral, { low: low.funeral, high: high.funeral }, noBill);
  const b = indianaPart("Cemetery", C, gc, discount(c, "cemetery"), ind.cemetery, { low: low.cemetery, high: high.cemetery }, noBill);
  const fits = low.funeral + ind.funeral, fitsC = low.cemetery + ind.cemetery;
  const limits = [limitOf("funeral", "Funeral bill", F - discount(c, "funeral"), fits, "in_manual", `Indiana sets no limit on the bill. But it takes a dollar off for every dollar received over ${dollars(low.funeral)}, so a settled bill over ${dollars(fits)} leaves nothing`)];
  if (C) limits.push(limitOf("cemetery", "Cemetery bill", C - discount(c, "cemetery"), fitsC, "in_manual", `The same sum for the cemetery: ${dollars(low.cemetery)} is left alone, then a dollar comes off for each dollar`));
  if (a.claim > a.low) a.note = `${dollars(a.claim)} can be claimed today. If the family later pays the rest of the bill, tell the state: that money counts too.`;
  const warnings: Why[] = [];
  const marker = sum(c.lines.filter((l) => l.kind === "marker"));
  if (marker) warnings.push({ text: `Indiana does not count a headstone or monument (${dollars(marker)}) as a cemetery cost.`, source: "in_manual" });
  if (a.low !== a.high || (C && b.low !== b.high)) warnings.push({ text: `On ${long(high.from)} the money Indiana leaves alone went up from ${dollars(low.funeral)} to ${dollars(high.funeral)} for the funeral, and from ${dollars(low.cemetery)} to ${dollars(high.cemetery)} for the cemetery. Its manual doesn't say whether the day of death or the day of the claim counts. We plan with the smaller result. Ask the Burial Claims Office.`, source: "in_manual" });
  return { limits, warnings, why: [], parts: [a, ...(inGround && (C || noBill) ? [b] : [])] };
}

function colorado(c: Case, f: Federal): StateSum {
  const T = sum(c.lines) - discount(c, null);
  const noBill = c.lines.length === 0;
  const own = given(c, null, ["estate", "trust", "insurance", "lodge"]) + f.burial + f.plot + f.transport;
  const spouse = Math.max(c.spouseOver ?? 0, given(c, null, ["spouse"]));
  const others = given(c, null, ["family", "fundraiser"]);
  const limit = limitOf("all", "Everything, from every provider", T, co.cap, "co_act", `${dollars(T)} from all providers together`);
  const rest = noBill ? co.pays : T - own - spouse - others;
  const strict = limit.over ? 0 : pos(Math.min(co.pays - own - spouse, rest));
  const loose = limit.over ? 0 : pos(Math.min(co.pays, rest));
  const high = c.died >= co.newText ? loose : strict;
  const warnings: Why[] = [];
  if (high !== strict) warnings.push({ text: `The law changed on August 12, 2026. Read word for word, it now takes the person's own money and the spouse's share off the whole bill (${dollars(high)} left to pay), not off the ${dollars(co.pays)} (${dollars(strict)}). We plan with the smaller figure. Ask the county which it uses.`, source: "co_act" });
  if (c.lines.some((l) => l.kind === "plot" && l.amount > co.plotFree)) warnings.push({ text: `If they already owned the plot, Colorado counts its price above ${dollars(co.plotFree)} as their own money.`, source: "co_act" });
  return { limits: [limit], warnings, why: [], parts: [{ label: "Burial assistance", low: strict, high, claim: high, note: limit.over ? `The bills are ${dollars(limit.over)} over the limit together, so Colorado pays nothing.` : undefined }] };
}

function pennsylvania(c: Case, f: Federal): StateSum {
  const noBill = c.lines.length === 0;
  const B = sum(c.lines.filter((l) => !extras.has(l.kind))) - discount(c, null);
  const R = given(c, null) + f.burial + f.plot + f.transport + (f.ssaToSpouse ? f.ssa : 0);
  const limit = limitOf("all", "Bill, without flowers, notices, clothing and clergy", B, pa.total, "pa_page", `${dollars(B)} that Pennsylvania counts`);
  const base = R <= pa.pays ? pa.pays : pos(pa.total - R);
  const n = noBill ? base : limit.over ? 0 : Math.min(base, pos(B - R));
  const why: Why[] = [];
  if (R) why.push({ text: `${dollars(R)} of other money counts. Up to ${dollars(pa.pays)} changes nothing. Past that, Pennsylvania pays what is missing to reach ${dollars(pa.total)}.`, source: "pa_amount" });
  return { limits: [limit], warnings: [], why, parts: [{ label: "Burial payment", low: n, high: n, claim: n, note: limit.over ? `Other money and the state's payment must make up the entire bill, and together they stop at ${dollars(pa.total)}.` : undefined }] };
}

function massachusetts(c: Case, f: Federal): StateSum {
  const noBill = c.lines.length === 0;
  const T = sum(c.lines) - discount(c, null);
  const limit = limitOf("all", "Total cost", T, ma.cap, "ma_rule", `${dollars(T)} for everything`);
  const left = noBill ? ma.pays : pos(T - given(c, null) - f.burial - f.plot - f.transport - f.ssa);
  const life = c.policies.reduce((n, p) => n + p.benefit, 0);
  const high = limit.over ? 0 : Math.min(ma.pays, left);
  const low = limit.over ? 0 : Math.min(ma.pays, pos(left - life));
  const warnings: Why[] = [];
  if (life) warnings.push({ text: `Massachusetts can ask for its money back from life insurance, savings, Social Security and VA payments. We take the ${dollars(life)} of life insurance off in the careful figure.`, source: "ma_who" });
  return { limits: [limit], warnings, why: [], parts: [{ label: "Funeral benefit", low, high, claim: high, note: limit.over ? `The total is ${dollars(limit.over)} over the limit, so Massachusetts pays nothing.` : undefined }] };
}

const sums: Record<StateCode, (c: Case, f: Federal, today: string) => StateSum> = { WI: (c, f) => wisconsin(c, f), IN: indiana, CO: colorado, PA: pennsylvania, MA: massachusetts };
export const stateSum = (code: StateCode, c: Case, f: Federal, today: string) => sums[code](c, f, today);
