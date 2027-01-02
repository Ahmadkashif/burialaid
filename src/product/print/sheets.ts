/** Our own printed pages: claim sheets, the itemized statement, the call sheet and the family's page. */
import { openSteps } from "../steps.ts";
import { dollars, long, type Plan, sourceOf, states, type StateCode, until } from "../../engine/index.ts";
import { type Doc, fullName, type Home, type Place } from "../doc.ts";
import type { FormInfo, Private } from "../forms.ts";
import { kindName, payerName, providerName, stateName, towardName } from "../words.ts";
import type { Paper } from "./paper.ts";

const day = (d: string) => (d ? long(d) : "");
const address = (p: { street: string; city: string; state?: string; zip: string }) => [p.street, [p.city, [p.state, p.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ")].filter(Boolean).join("\n");
const spouse = { "same-home": "Married or widowed spouse, lived together", apart: "Spouse lived apart", none: "No surviving spouse", unsure: "" };
const relation = { spouse: "Spouse", child: "Child", parent: "Parent", executor: "Handles the estate", other: "Relative or friend" };
const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);
const place = (p: Paper, title: string, x: Place) => { p.head(title); p.row("Name", x.name); p.row("Address", address(x)); p.row("Phone", x.phone); if (x.taxId) p.row("Tax ID", x.taxId); };

function billTable(p: Paper, d: Doc) {
  for (const l of d.lines) p.money(`${l.label || kindName[l.kind]}${l.provider === "funeral" ? "" : ` (${providerName[l.provider].toLowerCase()})`}`, dollars(l.amount));
  p.rule(); p.money("Total before any payment or discount", dollars(sum(d.lines)), true);
}
function paidTable(p: Paper, d: Doc) {
  if (!d.payments.length) { p.write("Nothing has been paid yet."); return; }
  for (const x of d.payments) p.money(`${payerName[x.from]}${x.label ? `, ${x.label}` : ""}, toward the ${towardName[x.toward].toLowerCase()}`, dollars(x.amount));
  p.rule(); p.money("Total received", dollars(sum(d.payments)), true);
}

export function claimSheet(p: Paper, d: Doc, home: Home, plan: Plan, priv: Private, why: string) {
  const code = d.state as StateCode, r = states[code], fund = plan.funds.find((f) => f.id === "state")!;
  p.title(`Claim sheet for ${r.form}`, `${r.program}. ${why}`);
  p.head("The person who died");
  p.row("Name", fullName(d)); p.row("Social Security number", priv.ssn ?? ""); if (code === "IN") p.row("Medicaid number, 10 digits", priv.benefitNo ?? "");
  p.row("Date of birth", day(d.born)); p.row("Date of death", day(d.died)); p.row("Last address", address({ ...d, state: d.state })); p.row("County", d.county); p.row("Place of death", d.deathPlace);
  p.row("Marriage", spouse[d.spouse]); p.row("Help they were getting", r.enrolled.find((e) => e.id === d.enrolled)?.label ?? (d.enrolled === "none" ? "None of the listed programs" : ""));
  p.head(code === "MA" ? "Section 1. Next of kin or legal representative" : "The person applying for the family");
  p.row("Name", fullName(d.next)); p.row("How they are related", d.next.first || d.next.last ? relation[d.next.relation] : ""); p.row("Address", address(d.next)); p.row("Phone", d.next.phone); p.row("Email", d.next.email);
  p.head("Money that could pay for the funeral");
  const paid = (from: string) => sum(d.payments.filter((x) => x.from === from));
  p.row("Prepaid funeral or burial trust", paid("trust") ? dollars(paid("trust")) : "No"); p.row("Money they left", paid("estate") ? dollars(paid("estate")) : ""); p.row("Bank accounts, cash, other property", "");
  p.row("Life insurance", d.policies.length ? d.policies.map((x) => `${dollars(x.benefit)}${x.company ? `, ${x.company}` : ""}${x.number ? `, policy ${x.number}` : ""}, issued ${long(x.issued)}`).join("\n") : "None that we know of");
  const federal = plan.funds.filter((f) => f.id !== "state" && f.status !== "no");
  p.row("VA and Social Security death payments", federal.length ? federal.map((f) => `${f.name}: ${dollars(f.low || f.high)}${f.decided === "paid" ? ", paid" : f.status === "maybe" ? ", not sure yet" : ", expected"}`).join("\n") : "None");
  p.head(code === "MA" ? "Section 2. Funeral home" : "Funeral home");
  p.row("Name", home.name); if (home.license || code === "MA") p.row("License number", home.license); p.row("Address", address(home)); p.row("Phone", [home.phone, home.fax && `fax ${home.fax}`].filter(Boolean).join(", ")); p.row("Email", home.email); p.row("Tax ID", home.taxId);
  if (d.lines.some((l) => l.provider === "cemetery")) place(p, "Cemetery", d.cemetery);
  if (d.lines.some((l) => l.provider === "crematory")) place(p, "Crematory", d.crematory);
  p.head("Dates"); p.row("Funeral, burial or cremation", day(d.buried)); p.row("The state must have this by", fund.deadline.date ? `${until(fund.deadline.date, fund.deadline.safe)}. ${fund.deadline.text}` : fund.deadline.text);
  p.head("The bill"); billTable(p, d);
  p.head("Paid so far"); paidTable(p, d);
  p.head("What to ask for");
  if (!fund.parts.length) p.write("Nothing. The plan says this fund does not pay for this bill.");
  for (const x of fund.parts) p.money(x.label, dollars(x.claim), true);
  for (const x of fund.parts) if (x.note) p.write(x.note, { size: 9.5 });
  p.head("Signatures"); p.sign("Family representative"); p.sign(`For ${home.name || "the funeral home"}`);
}

export function statement(p: Paper, d: Doc, home: Home) {
  p.title("Itemized funeral statement", [home.name, address(home).replaceAll("\n", ", "), home.phone].filter(Boolean).join("\n"));
  p.row("For the funeral of", fullName(d)); p.row("Date of death", day(d.died)); p.row("Date of service, burial or cremation", day(d.buried));
  p.head("Charges"); billTable(p, d);
  p.head("Payments received"); paidTable(p, d);
  p.y -= 4; p.money("Still to pay today", dollars(Math.max(0, sum(d.lines) - sum(d.payments))), true);
  p.sign("Family representative"); p.sign(`For ${home.name || "the funeral home"}`);
}

export function callSheet(p: Paper, d: Doc, plan: Plan) {
  const f = plan.funds.find((x) => x.id === "ssa")!;
  p.title("Call Social Security", "For the family. A single payment of $255 may be due after a death.");
  p.head("Before you call"); p.row("Number", "800-772-1213"); p.row("Who should call", f.paidTo); p.row("Call before", f.deadline.date ? long(f.deadline.date) : "");
  p.head("Have these ready");
  for (const s of [`Social Security number of ${fullName(d)}`, "Your own Social Security number", `Date of birth${d.born ? `: ${long(d.born)}` : ""}, and date of death: ${long(d.died)}`, "Death certificate", "Marriage certificate, if you were married", "Birth certificates of any children who may qualify"]) p.tick(s);
  p.head("What to say"); p.write(`"I am calling to report the death of ${fullName(d)} and to apply for the lump-sum death payment."`);
  p.head("Good to know"); for (const w of f.why) p.write(w.text); p.write("Social Security sends the money to the family. It never goes to the funeral home.");
  p.head("Notes from the call"); for (const s of ["Date and time", "Who you spoke to", "What they said", "Next step"]) p.row(s, "");
}

export function familyPage(p: Paper, d: Doc, home: Home, plan: Plan) {
  p.title(`Help with paying for the funeral of ${fullName(d)}`, `From ${home.name || "your funeral home"}${home.phone ? `, ${home.phone}` : ""}. These are our best estimates. Each office makes its own decision.`);
  p.head("What each fund may pay");
  for (const f of plan.funds.filter((x) => x.status !== "no")) { p.money(f.name, f.status === "maybe" ? "not sure yet" : dollars(f.low), true); p.write(`Paid to: ${f.paidTo.toLowerCase()}. ${f.deadline.date ? `Must be claimed by ${until(f.deadline.date, f.deadline.safe)}.` : ""}`, { size: 9.5 }); }
  p.rule(); p.money("The bill so far", dollars(plan.bill)); if (plan.paid + plan.discount) p.money("Already paid or taken off", dollars(plan.paid + plan.discount)); p.money("Left for the family to find", dollars(plan.left), true);
  p.head("What happens next");
  for (const s of openSteps(plan, d)) { p.tick(`${s.title}${s.by ? `, by ${until(s.by, s.safe)}` : ""}`); p.write(s.text, { x: 72, size: 9.5 }); }
  p.head("Before anyone pays"); p.write("Please talk to us before anyone pays the bill or adds to the order. Some funds pay only what is still owed, and some pay nothing if the bill goes over their limit.");
}

export function cover(p: Paper, d: Doc, home: Home, info: FormInfo, inside: string[], left: string[]) {
  p.title(info.title, `For ${fullName(d)}, died ${long(d.died)}`);
  p.head("Send to"); p.write(info.send);
  p.head("From"); p.write([home.name, address(home), home.phone, home.email].filter(Boolean).join("\n") || "Add your funeral home's details in settings.");
  p.head("In this packet"); for (const s of inside) p.tick(s);
  if (left.length) { p.head("Still blank"); for (const s of left) p.tick(s); }
  p.head("To finish by hand before you send it"); for (const s of info.byHand) p.tick(s);
  p.head("Papers to add"); for (const s of info.papers) p.tick(s);
}

export function sourcesPage(p: Paper, plan: Plan) {
  const ids = [...new Set([...plan.funds.flatMap((f) => [...f.why.map((w) => w.source), f.deadline.source]), ...plan.limits.map((l) => l.source)])];
  p.head("Where the rules come from"); for (const id of ids) { const s = sourceOf(id); if (s) p.write(`${s.title}, ${s.cite}. ${s.dated}. Read ${long(s.read)}. ${s.url}`, { size: 8.5, gap: 3 }); }
}
export const footer = (d: Doc) => `${fullName(d)}, ${stateName(d.state)}. Prepared with Burialaid. The agency makes the decision.`;
