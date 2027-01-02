import { addDays, addMonths, daysBetween, dollars, endOfMonthAfter, long } from "./dates.ts";
import { co, ind, isCovered, ma, pa, ssa, states, va, wi } from "./rules.ts";
import { type Federal, given, stateSum, type StateSum } from "./state.ts";
import type { Case, Deadline, Fund, FundId, Limit, Move, Part, Plan, StateCode, Status, Step, Tri, Why } from "./types.ts";

const pos = (n: number) => Math.max(0, n);
const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);
const worst = (...s: Status[]): Status => (s.includes("no") ? "no" : s.includes("maybe") ? "maybe" : "yes");
const tri = (t: Tri): Status => (t === "unsure" ? "maybe" : t);
const one = (label: string, n: number, note?: string): Part => ({ label, low: n, high: n, claim: n, note });
type Draft = Omit<Fund, "low" | "high" | "claim">;

/** Applies what the office answered, and adds the parts up. */
function finish(f: Draft, c: Case): Fund {
  const o = c.outcomes?.[f.id];
  if (o?.result === "denied") return { ...f, status: "no", decided: "denied", parts: [], low: 0, high: 0, claim: 0, ask: [], why: [{ text: "The office said no. You marked this claim as turned down.", source: f.why[0].source }, ...f.why] };
  if (o?.result === "paid") { const n = o.amount ?? 0; return { ...f, status: "yes", decided: "paid", parts: [one("Paid", n)], low: n, high: n, claim: n, ask: [] }; }
  const add = (k: "low" | "high" | "claim") => (f.status === "no" ? 0 : f.parts.reduce((n, p) => n + p[k], 0));
  return { ...f, low: add("low"), high: add("high"), claim: add("claim"), parts: f.status === "no" ? [] : f.parts };
}

function veteranFunds(c: Case, today: string): Fund[] {
  const rate = va.rates.find((r) => c.died >= r.from);
  const cemetery = sum(c.lines.filter((l) => (l.provider === "cemetery" || ["plot", "opening", "vault"].includes(l.kind)) && l.kind !== "marker"));
  const transport = sum(c.lines.filter((l) => l.kind === "transport"));
  const rest = sum(c.lines) - cemetery - transport;
  const noBill = c.lines.length === 0;
  const upTo = (max: number, cost: number) => (noBill ? max : Math.min(max, cost));

  const ask: string[] = [], why: Why[] = [];
  const base = worst(tri(c.veteran), c.vaBar === "yes" ? "no" : c.vaBar === "unsure" ? "maybe" : "yes", tri(c.discharge), c.vaLink === "none" ? "no" : c.vaLink === "unsure" ? "maybe" : "yes");
  if (c.veteran === "no") why.push({ text: "This is for people who served in the U.S. military.", source: "va_page" });
  else {
    if (c.vaBar === "yes") why.push({ text: "VA does not pay when someone died on active duty, as a member of Congress, or in federal prison. The military branch may pay instead for a death on active duty.", source: "va_page" });
    if (c.discharge === "no") why.push({ text: "VA does not pay after a dishonorable discharge. If a board later corrects the discharge, a new two-year period starts.", source: "va_claim" });
    if (c.vaLink === "none") why.push({ text: "Service alone is not enough. VA pays if the death came from service, or they died in VA care, or they were getting VA pension or compensation, or had a claim waiting.", source: "va_page" });
    if (c.veteran === "unsure") ask.push("Did they serve in the U.S. military? The family can ask for a DD214.");
    if (c.discharge === "unsure") ask.push("What does the DD214 say about the discharge?");
    if (c.vaLink === "unsure") ask.push("Were they getting VA pension or compensation, or did they die in VA care?");
    if (base === "yes") why.push({ text: { service: "Their death came from their service.", "va-care": "They died in VA care, or in care VA paid for.", benefits: "They were getting VA pension or compensation.", pending: "They had a VA claim waiting that would have been granted.", none: "", unsure: "" }[c.vaLink], source: "va_page" });
  }
  const service = c.vaLink === "service";
  const burialMax = service ? va.service : !rate ? 0 : c.vaLink === "va-care" ? rate.inCare ?? rate.burial : rate.burial;
  const limitDate = service || c.vaLink === "va-care" ? null : addMonths(c.buried ?? c.died, va.claimYears * 12);
  const burialDue: Deadline = limitDate
    ? { date: limitDate, text: `Two years after the burial or cremation${c.buried ? "" : ". We count from the death until you add that date"}`, source: "va_claim" }
    : { date: null, text: "No time limit", source: "va_claim" };
  const noLimit: Deadline = { date: null, text: "No time limit", source: "va_claim" };
  const late = limitDate && today > limitDate;
  if (late) why.unshift({ text: `The two years ended on ${long(limitDate)}.`, source: "va_claim" });
  if (!service && !rate && c.veteran !== "no") why.push({ text: "Our VA table starts with deaths on October 1, 2022. Look up the older amount on va.gov.", source: "va_page" });
  if (c.died > va.until && c.veteran !== "no") why.push({ text: `VA publishes amounts for deaths up to ${long(va.until)}. This is the latest published amount.`, source: "va_page" });
  const spouseNote = c.spouse === "same-home" || c.spouse === "apart" ? " If VA has the spouse on record it may pay them without a claim. File only if no payment comes." : "";
  const files = "The first eligible person to file: spouse, child, parent, or the person handling the estate. A funeral home can file if it is still owed the money.";
  const F = (x: Omit<Draft, "paidTo" | "files" | "ask" | "why"> & { why?: Why[]; ask?: string[] }) => finish({ paidTo: "Whoever files", files, ask, ...x, why: [...(x.why ?? []), ...why] }, c);

  let plotStatus = base;
  const plotWhy: Why[] = [];
  if (c.veteran !== "no") {
    if (service) { plotStatus = "no"; plotWhy.push({ text: "For a death from service, VA pays the plot allowance only to a state or tribal veterans cemetery.", source: "va_plot" }); }
    else if (c.resting === "national") { plotStatus = "no"; plotWhy.push({ text: "A grave in a national cemetery is free, so there is no plot allowance.", source: "va_plot" }); }
    else if (c.resting === "state-veterans") { plotStatus = "no"; plotWhy.push({ text: "VA pays the plot allowance to the state veterans cemetery itself.", source: "va_plot" }); }
    else if (c.resting === "kept") { plotStatus = "no"; plotWhy.push({ text: "There is no plot to pay for when ashes are kept or scattered. If they are placed in a cemetery or niche later, claim then.", source: "va_plot" }); }
    else if (c.resting === "undecided") { plotStatus = worst(base, "maybe"); plotWhy.push({ text: "This depends on where they are laid to rest.", source: "va_plot" }); }
    else if (!noBill && !cemetery) { plotStatus = worst(base, "maybe"); plotWhy.push({ text: "Add the cemetery's charges to the bill. VA pays up to what the plot and burial cost.", source: "va_plot" }); }
  }
  const out = [F({
    id: "va-burial", name: service ? "VA burial allowance, death from service" : "VA burial allowance", status: late ? "no" : base,
    listed: service ? va.service : rate?.burial ?? 0, parts: [one("Allowance", upTo(burialMax, rest), service ? "Up to $2,000. It takes the place of the ordinary burial allowance." : undefined)],
    deadline: { ...burialDue, text: burialDue.text + "." + spouseNote, past: !!late },
  }), F({
    id: "va-plot", name: "VA plot allowance", status: plotStatus, listed: rate?.plot ?? 0, why: plotWhy,
    parts: [one("Plot or interment", cemetery || noBill ? upTo(rate?.plot ?? 0, cemetery) : rate?.plot ?? 0)], deadline: noLimit,
  })];
  if (transport) out.push(F({
    id: "va-transport", name: "VA transport payment", status: base, listed: 0, deadline: noLimit,
    parts: [one("Taking them to the burial place", transport)], why: [{ text: "VA pays back reasonable costs of taking them to the burial place. It needs an itemized receipt.", source: "va_transport" }],
  }));
  return out;
}

function socialSecurity(c: Case, today: string): Fund {
  const why: Why[] = [], ask: string[] = [];
  let who: Status = "no", paidTo = "The spouse";
  if (c.spouse === "same-home") { who = "yes"; why.push({ text: "It goes to the spouse who lived with them.", source: "ssa_who" }); }
  else if (c.spouse === "apart") { who = "maybe"; ask.push("Could the spouse get survivor's benefits on this record? Social Security can say."); why.push({ text: "A spouse who lived apart gets it only if they can get benefits on this person's record.", source: "ssa_child" }); }
  else if (c.spouse === "unsure") { who = "maybe"; ask.push("Is there a surviving spouse, and did they live together?"); }
  if (who !== "yes" && c.childOnBenefits !== "no") {
    paidTo = who === "no" ? "The children, in equal shares" : "The spouse, or the children";
    who = c.childOnBenefits === "yes" ? "yes" : "maybe";
    if (who === "yes") why.push({ text: "With no eligible spouse it is shared by children who can get benefits on this record.", source: "ssa_child" });
    else ask.push("Is there a child who can get benefits on this record? Usually under 18, or disabled since before 22.");
  }
  if (who === "no") why.push({ text: "Only a spouse or a child who can get benefits on this record can have it. It is never paid to the estate or the funeral home.", source: "ssa_child" });
  if (c.worked === "no") why.unshift({ text: "The person who died had not worked long enough under Social Security.", source: "ssa_who" });
  if (c.worked === "unsure") ask.push("Did they work under Social Security, or get retirement or disability benefits from it? SSI by itself does not count.");
  const by = addMonths(c.died, ssa.claimYears * 12), past = today > by;
  if (past) why.unshift({ text: `The two years ended on ${long(by)}.`, source: "ssa_who" });
  return finish({
    id: "ssa", name: "Social Security death payment", status: past ? "no" : worst(who, tri(c.worked)), listed: ssa.amount, parts: [one("One payment", ssa.amount)], why, ask,
    paidTo, files: "The spouse or child calls 800-772-1213. A spouse who was already getting benefits on this record is usually paid without asking.",
    deadline: { date: by, text: "Two years after the death.", source: "ssa_who", past },
  }, c);
}

/** Wisconsin's brochure counts 12 months from the death. Its manual allows until the end of that month. We work to the earlier day, and once it has gone by, to the later one. */
function wisconsinDeadline(died: string, today: string): Deadline {
  const safe = addMonths(died, wi.months), last = endOfMonthAfter(died, wi.months);
  if (safe === last) return { date: last, text: "The state must have the form by then, 12 months after the death.", source: "wi_brochure" };
  if (today > safe) return { date: last, last, text: `The 12 months from the death ended on ${long(safe)}, but the state's manual allows until the end of that month. Send it at once. The state must have the form by then.`, source: "wi_manual" };
  return { date: safe, safe: true, last, text: `The state's brochure says 12 months from the death, and its manual allows until ${long(last)}. The state must have the form by then.`, source: "wi_brochure" };
}
export function stateDeadline(code: StateCode, c: Case, today = c.died): Deadline {
  if (code === "WI") return wisconsinDeadline(c.died, today);
  if (code === "IN") return { date: addDays(c.died, ind.days), text: "The state must have it within 90 days of the death.", source: "in_manual" };
  if (code === "CO") return { date: addMonths(c.died, co.years * 12), text: "Within one year of the death.", source: "co_county" };
  if (code === "PA") return { date: addDays(c.died, pa.days), text: "Ask before the burial. The form is due within 30 days of the death, or 15 days after VA or Social Security answers if you were waiting for them.", source: "pa_date" };
  return { date: addMonths(c.died, ma.months), text: "Within six months of the death.", source: "ma_rule" };
}
const mainSource: Record<StateCode, string> = { WI: "wi_manual", IN: "in_guide", CO: "co_county", PA: "pa_page", MA: "ma_who" };

function stateFund(c: Case, federal: Fund[], today: string): { fund: Fund; sum: StateSum } | null {
  if (!isCovered(c.state)) return null;
  const rule = states[c.state], source = mainSource[c.state];
  const amount = (id: FundId) => { const f = federal.find((x) => x.id === id); return f?.status === "yes" ? f.low : 0; };
  const fed: Federal = { burial: amount("va-burial"), plot: amount("va-plot"), transport: amount("va-transport"), ssa: amount("ssa"), ssaToSpouse: c.spouse === "same-home" || c.spouse === "apart" };
  const s = stateSum(c.state, c, fed, today);
  const e = rule.enrolled.find((x) => x.id === c.enrolled);
  const why: Why[] = [], ask: string[] = [];
  let status: Status;
  if (e) { status = e.status; why.push({ text: e.why ?? rule.who, source }); if (e.status === "maybe") ask.push(`Which program were they on? ${rule.office.phone ? `Ask ${rule.office.name} on ${rule.office.phone}.` : "The county office can check."}`); }
  else if (c.enrolled === "none") { status = rule.none.status; why.push({ text: rule.none.why, source }); if (status === "maybe") ask.push(c.state === "WI" ? "Would they have qualified for Medicaid? The family can apply after the death." : "Did they leave enough to pay, and is a relative responsible for the cost?"); }
  else { status = "maybe"; ask.push("Were they on Medicaid, SSI or cash assistance when they died?"); why.push({ text: "This depends on the help they were getting on the day they died.", source }); }
  const deadline = stateDeadline(c.state, c, today);
  deadline.past = !!deadline.date && today > deadline.date;
  if (c.state === "WI" && !deadline.past && deadline.last && !deadline.safe) { status = worst(status, "maybe"); why.unshift({ text: "More than 12 months have gone by since the death. The state's papers disagree on whether it still accepts the form this month.", source: "wi_brochure" }); ask.push(`Will the state still accept it? Ask ${rule.office.name} on ${rule.office.phone}.`); }
  if (deadline.past) {
    if (c.state === "PA") { status = worst(status, "maybe"); why.unshift({ text: "The 30 days have ended. Pennsylvania accepts a late form when there is a good reason or you were waiting for an answer about other money. Give the reason in writing.", source: "pa_date" }); }
    else { status = "no"; why.unshift({ text: `The time to claim ended on ${long(deadline.date!)}.`, source: deadline.source }); }
  }
  const fund = finish({ id: "state", name: rule.program, status, listed: rule.listed, parts: s.parts, why: [...why, ...s.why], ask, paidTo: rule.paidTo, files: rule.files, deadline, estimate: s.estimate }, c);
  return { fund, sum: s };
}

function compute(c: Case, today: string) {
  const federal = [...veteranFunds(c, today), socialSecurity(c, today)];
  const st = stateFund(c, federal, today);
  const funds = st ? [st.fund, ...federal] : federal;
  const yes = funds.filter((f) => f.status === "yes");
  return { funds, st, helpLow: yes.reduce((n, f) => n + f.low, 0), helpHigh: yes.reduce((n, f) => n + f.high, 0) };
}
const live = (f?: Fund) => !!f && f.status !== "no" && !f.decided;
/** Treats every "maybe" as a yes, to see the best case with the overlaps still counted. */
const hopeful = (c: Case): Case => ({
  ...c, veteran: c.veteran === "unsure" ? "yes" : c.veteran, discharge: c.discharge === "unsure" ? "yes" : c.discharge, vaBar: c.vaBar === "unsure" ? "no" : c.vaBar,
  vaLink: c.vaLink === "unsure" ? "benefits" : c.vaLink, resting: c.resting === "undecided" ? "cemetery" : c.resting, worked: c.worked === "unsure" ? "yes" : c.worked,
  spouse: c.spouse === "unsure" || c.spouse === "apart" ? "same-home" : c.spouse, childOnBenefits: c.childOnBenefits === "unsure" ? "yes" : c.childOnBenefits,
  enrolled: isCovered(c.state) && (states[c.state].enrolled.find((e) => e.id === c.enrolled)?.status ?? (c.enrolled === "none" ? states[c.state].none.status : "maybe")) === "maybe" ? states[c.state].enrolled.find((e) => e.status === "yes")!.id : c.enrolled,
});

/** Takes `amount` off the part of the bill a limit is about, as if the family had chosen less. */
export function trimmed(c: Case, limit: Pick<Limit, "key">, amount: number): Case {
  const provider = limit.key === "cemetery" ? "cemetery" : "funeral";
  return { ...c, lines: [...c.lines, { id: "trim", kind: provider === "cemetery" ? "opening" : "services", provider, amount: -amount }] };
}

/** Says no more than each state's own paper does. Pennsylvania's and Massachusetts's say who is paid, not what happens when a relative pays first. */
function payLast(code: StateCode, aid: string, worth: number): Move {
  const title = "Don't let anyone pay the whole bill yet", lost = `If a relative clears the bill first, its ${aid} is lost.`;
  if (code === "WI") return { id: "dont-pay", worth, source: "wi_brochure", title, text: `Wisconsin pays only what is still owed. It can't pay anyone back for what is already paid. ${lost}` };
  if (code === "IN") return { id: "dont-pay", worth, source: "in_page", title, text: `Indiana pays the funeral home and the cemetery. It does not pay family members back. ${lost}` };
  if (code === "CO") return { id: "dont-pay", worth, source: "co_act", title, text: `Colorado pays only costs that other money has not covered. ${lost}` };
  const ask = { id: "dont-pay", title: "Ask the state before anyone pays the whole bill" } as const;
  if (code === "PA") return { ...ask, source: "pa_page", text: "Pennsylvania pays the funeral director, not the family. Ask the county assistance office before a relative clears the bill." };
  return { ...ask, source: "ma_rule", text: "Massachusetts pays the funeral director, not the family. Ask the Central Burial Unit before a relative clears the bill." };
}

function movesFor(c: Case, today: string, now: ReturnType<typeof compute>): Move[] {
  const moves: Move[] = [];
  const st = now.st;
  if (!st || !live(st.fund) || !c.lines.length || !isCovered(c.state)) return moves;
  const rule = states[c.state];
  const stateAid = (x: Case) => compute(x, today).st!.fund.low;
  for (const l of st.sum.limits) {
    if (l.over) {
      const gain = stateAid(trimmed(c, l, l.over)) - st.fund.low;
      if (gain > 0) moves.push({
        id: "cut", worth: gain, source: l.source, title: `Choose ${dollars(l.over)} less, and ${rule.name} pays ${dollars(gain)}`,
        text: `${l.label}: ${dollars(l.counted)} now. ${c.state === "IN" ? `${l.sum}.` : `At ${dollars(l.cap)} or less the state's payment comes back.`} The family would have ${dollars(l.over + gain)} less to find.${c.state === "WI" ? " A discount does not help, because Wisconsin counts the price before it. Something has to come off the order." : ""}`,
      });
    } else if (l.room <= l.cap * 0.12 && st.fund.low > 0) moves.push({
      id: "near", source: l.source, title: `Add no more than ${dollars(l.room)}`, text: `${l.label}: ${dollars(l.counted)}. ${c.state === "IN" ? `${l.sum}.` : `One dollar past ${dollars(l.cap)} and ${rule.name} pays nothing for this part.`} Check with the family before anyone adds to the order.`,
    });
  }
  if (c.state === "WI" && c.lines.some((l) => !l.required && l.kind !== "coroner" && (l.provider === "outside" || l.provider === "funeral") && ["vault", "opening"].includes(l.kind))) {
    const alt: Case = { ...c, lines: c.lines.map((l) => (["vault", "opening"].includes(l.kind) && l.provider !== "cemetery" ? { ...l, required: true } : l)) };
    const gain = stateAid(alt) - st.fund.low;
    if (gain > 0) moves.push({ id: "vault", worth: gain, source: "wi_manual", title: `Ask the cemetery about the vault: it could bring ${dollars(gain)} more`, text: "If the cemetery requires the vault or the opening of the grave but can't provide it, Wisconsin counts it as a cemetery cost. The cemetery, the family and you sign the Qualified Payment Form in the application. Only mark it if the cemetery says so." });
  }
  const sp = st.sum.split;
  if (sp && sp.together !== sp.apart) {
    const best = sp.apart > sp.together ? "separate applications" : "one application together";
    moves.push({ id: "split", worth: Math.abs(sp.apart - sp.together), source: "wi_manual", title: `Send ${best}`, text: `The life insurance is taken off in a different way for each. Together the state would pay ${dollars(sp.together)}, apart ${dollars(sp.apart)}. The figures here use the better one.` });
  }
  if (c.state === "CO" && (c.spouse === "same-home" || c.spouse === "apart" || c.child) && st.fund.low > 0) {
    const need = pos(sum(c.lines) - given(c, null) - st.fund.low);
    if (need) moves.push({ id: "who-pays", source: "co_county", title: `Who pays the other ${dollars(need)} matters`, text: `Money from ${c.child ? "a parent" : "the spouse"} can come off Colorado's payment. Money from other relatives, friends or a church only fills the gap between the bill and the payment. Ask them first.` });
  }
  const overlap = now.funds.filter((f) => f.id !== "state" && f.status !== "no").reduce((n, f) => n + f.high, 0);
  if (c.state === "PA" && overlap > 0) {
    const alone = stateAid({ ...c, veteran: "no", spouse: "none", childOnBenefits: "no" });
    const both = stateAid(hopeful(c));
    if (alone > both) moves.push({ id: "overlap", source: "pa_counts", title: `Don't count on the full ${dollars(alone)}`, text: `Pennsylvania counts VA payments and the spouse's Social Security payment as money toward the bill. If those come through it pays ${dollars(both)}, not ${dollars(alone)}. Report them on the form, or the state asks for its money back.` });
  }
  if (st.fund.low > 0) moves.push(payLast(c.state, dollars(st.fund.low), st.fund.low));
  return moves;
}

function stepsFor(c: Case, funds: Fund[], today: string): Step[] {
  const by = (id: FundId) => funds.find((f) => f.id === id);
  const steps: Step[] = [];
  const st = by("state");
  if (live(st) && isCovered(c.state)) {
    const r = states[c.state];
    if (c.state === "PA") steps.push({ id: "ask-state", fund: "state", title: "Ask the county assistance office for burial help", text: "A relative or friend asks, by phone or in writing. Do it before the burial.", by: c.buried ?? null, source: "pa_page" });
    else if (st!.status === "maybe" || c.state === "IN") steps.push({ id: "check-state", fund: "state", title: "Check which help they were on", text: r.office.phone ? `Call ${r.office.name}, ${c.state === "IN" ? "800-403-0864, then 7" : r.office.phone}, with their name, date of birth and Social Security number.` : "The county office can look this up from their name, date of birth and Social Security number.", by: null, source: mainSource[c.state] });
    if (c.state === "WI" && c.enrolled === "none") steps.push({ id: "posthumous", fund: "state", title: "Family applies for Medicaid for the person who died", text: "They contact the county's income maintenance agency. Wisconsin needs that answer before the application goes in.", by: null, source: "wi_manual" });
  }
  if (live(by("va-burial")) || live(by("va-plot")) || live(by("va-transport"))) steps.push({ id: "file-va", fund: "va-burial", title: "Send the VA burial claim", text: "One form, 21P-530EZ, covers the burial, plot and transport payments. Add the death certificate, the DD214 and the receipts.", by: by("va-burial")?.deadline.date ?? null, source: "va_claim" });
  if (live(by("ssa"))) steps.push({ id: "call-ssa", fund: "ssa", title: "Family calls Social Security", text: "800-772-1213. The family does this one. Have both Social Security numbers and the death certificate ready.", by: by("ssa")!.deadline.date, source: "ssa_who" });
  if (live(st) && isCovered(c.state)) {
    const r = states[c.state];
    steps.push({ id: "file-state", fund: "state", title: `Send ${r.form} to ${r.name}`, text: `List every other payment on it, even those you are still waiting for. The state pays last.${c.state === "WI" ? ` ${st!.deadline.text}` : ""}`, by: st!.deadline.date, safe: st!.deadline.safe, source: st!.deadline.source });
  }
  return steps.map((s) => (s.by && s.by < today ? { ...s, text: `${s.text} This date has passed.` } : s)).sort((a, b) => Number(!!b.id.match(/^(ask|check|post)/)) - Number(!!a.id.match(/^(ask|check|post)/)) || (a.by ?? "9999").localeCompare(b.by ?? "9999"));
}

/** Everything the app shows about one case. The same input always gives the same plan. */
export function plan(c: Case, today: string): Plan {
  const now = compute(c, today);
  const best = compute(hopeful(c), today);
  const bill = sum(c.lines), discount = given(c, null, ["discount"]), paid = sum(c.payments) - discount;
  const st = now.st;
  const warnings: Why[] = live(st?.fund) ? [...st!.sum.warnings] : [];
  if (!c.buried && live(now.funds.find((f) => f.id === "va-burial"))) warnings.push({ text: "Add the date of burial or cremation. VA counts its two years from that day.", source: "va_claim" });
  return {
    funds: now.funds, bill, paid, discount, helpLow: now.helpLow, helpHigh: now.helpHigh, possible: pos(best.helpLow - now.helpLow),
    left: pos(bill - paid - discount - now.helpLow), listed: now.funds.reduce((n, f) => n + f.listed, 0),
    limits: live(st?.fund) ? st!.sum.limits : [], moves: movesFor(c, today, now), steps: stepsFor(c, now.funds, today), warnings, covered: isCovered(c.state),
  };
}

/** What the family has left to find at each size of one part of the bill. Draws the cliff. */
export function curve(c: Case, limit: Pick<Limit, "key" | "counted">, amounts: number[], today: string) {
  return amounts.map((x) => { const p = plan(trimmed(c, limit, limit.counted - x), today); return { bill: x, left: p.left, help: p.helpLow }; });
}
export const daysLeft = (d: Deadline, today: string) => (d.date ? daysBetween(today, d.date) : null);
