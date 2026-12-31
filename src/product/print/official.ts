/** Fills in the two official forms. Field names come from the forms themselves, checked by eye against a print of each. */
import { PDFDocument, type PDFForm } from "pdf-lib";
import { isCemeteryWI } from "../../engine/state.ts";
import { given, va } from "./figures.ts";
import type { Plan } from "../../engine/index.ts";
import { type Doc, fullName, type Home, type Place } from "../doc.ts";
import type { Private } from "../forms.ts";
import { kindName } from "../words.ts";
import { letters } from "./paper.ts";

const us = (d: string) => (d ? `${d.slice(5, 7)}/${d.slice(8)}/${d.slice(0, 4)}` : "");
const num = (c: number) => (c / 100).toFixed(2);
const digits = (s?: string) => (s ?? "").replace(/\D/g, "");
const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);

function writer(form: PDFForm) {
  return {
    put(name: string, value: string | undefined, size?: number) {
      if (!value) return;
      const f = form.getTextField(name), max = f.getMaxLength();
      f.setText(letters(value).slice(0, max ?? 400));
      if (size) f.setFontSize(size);
    },
    pick(name: string, option: string) { form.getRadioGroup(name).select(option); },
    tick(name: string) { form.getCheckBox(name).check(); },
  };
}

export async function fillWisconsin(blank: Uint8Array, d: Doc, home: Home, plan: Plan, priv: Private): Promise<PDFDocument> {
  const pdf = await PDFDocument.load(blank), { put, pick, tick } = writer(pdf.getForm());
  const next = fullName(d.next);
  put("Name  Decedent", fullName(d)); put("Social Security Number", priv.ssn); put("Date of Birth", us(d.born)); put("Date of Death", us(d.died));
  put("Date(s) Services Provided", us(d.buried)); put("Street Address — Last Known", d.street); put("City", d.city); put("State", "WI"); put("Zip Code", d.zip);
  put("Personally identifiable information and Social Security numbers are used only for the direct administration of the", d.county); // this field sits under "County of Residence"
  put("Name  Funeral Home where the services took place", home.name); put("Tax ID Number", home.taxId); put("Street Address", home.street); put("City_2", home.city); put("State_2", home.state); put("Zip Code_2", home.zip); put("Phone Number", home.phone); put("Fax", home.fax); put("Email", home.email);
  tick("Funeral Home");
  const place = (p: Place, name: string, tax: string, street: string, city: string, state: string, zip: string, phone: string, email: string) => { put(name, p.name); put(tax, p.taxId); put(street, p.street); put(city, p.city); put(state, p.state); put(zip, p.zip); put(phone, p.phone); put(email, p.email); };
  const lines = d.lines.filter((l) => l.kind !== "coroner"), cem = lines.filter(isCemeteryWI), fun = lines.filter((l) => !isCemeteryWI(l));
  const hasCemetery = cem.some((l) => l.provider !== "crematory"), hasCrematory = cem.some((l) => l.provider === "crematory"), required = lines.filter((l) => l.required);
  if (hasCemetery) { place(d.cemetery, "Name  Cemetery where the services took place", "Tax ID Number_2", "Street Address_3", "City_3", "State_3", "Zip Code_3", "Phone Number_2", "Email_2"); pick("Qualified Payment", required.length ? "Yes_2" : "No_2"); }
  if (hasCrematory) place(d.crematory, "Name  Crematory where the services took place", "Tax ID Number_3", "Street Address_4", "City_4", "State_4", "Zip Code_4", "Phone Number_3", "Email_3");
  d.policies.slice(0, 2).forEach((p, i) => { const n = i ? "_2" : ""; put(`Name  Insurance Company${n}`, p.company); put(`Life Insurance Death Benefit Amount${n}`, num(p.benefit)); put(`Issue Date${n}`, us(p.issued)); put(`Policy Number${n}`, p.number); });
  d.payments.filter((p) => p.from === "trust" || p.from === "insurance").slice(0, 3).forEach((p, i) => { const n = i ? `_${i + 1}` : ""; put(`Name  Burial TrustBurial Insurance${n}`, p.label || (p.from === "trust" ? "Burial trust" : "Burial insurance")); put(`Amount Received${n}`, num(p.amount)); });

  // Section 8. "Other sources" is everything that is not from the estate, so that the sum on the page comes to the request.
  const side = (total: number, which: "funeral" | "cemetery", names: [string, string, string, string], ask: number) => {
    if (!total) return;
    const estate = Math.min(given(d, which, ["estate"]), total);
    put(names[0], num(total)); put(names[1], num(estate));
    const other = given(d, which) - given(d, which, ["estate"]) + va(plan, which) + lifeShare(d, plan, which, total);
    put(names[2], num(Math.min(other, total - estate))); put(names[3], num(ask));
  };
  const state = plan.funds.find((f) => f.id === "state")!;
  side(sum(fun), "funeral", ["Total Funeral Expenses", "Minus Amount Available from Estate", "Minus Amount Available from Other Sources", "Payment Request from WFCAP"], state.parts[0]?.claim ?? 0);
  side(sum(cem), "cemetery", ["Total CemeteryCrematory Expenses", "Minus Amount Available from Estate_2", "Minus Amount Available from Other Sources2", "Payment Request from WFCAP_2"], state.parts[1]?.claim ?? 0);

  put("Print Name  Service Provider", home.contact); put("Print Name of Service Provider", home.contact);
  put("Print Name of Executor or Family Representative", next); put("Street Address - Executor or Family Rep", d.next.street); put("City_5", d.next.city); put("State_5", d.next.state); put("Zip Code_5", d.next.zip); put("Phone Number_4", d.next.phone); put("Email Address  Executor or Family Representative", d.next.email);
  if (hasCemetery) { put("Print Name of Executor or Family Representative_2", next); put("Street Address of Executor or Family Representative_2", d.next.street); put("City_6", d.next.city); put("State_6", d.next.state); put("Zip Code_6", d.next.zip); put("Phone Number_5", d.next.phone); put("Email Address of Executor or Family Representative_2", d.next.email); }
  if (hasCrematory) { put("Print Name of Executor or Family Representative_3", next); put("Street Address  Executor or Family Representative_2", d.next.street); put("City_7", d.next.city); put("State_7", d.next.state); put("Zip Code_7", d.next.zip); put("Phone Number_6", d.next.phone); put("Email Address  Executor or Family Representative_2", d.next.email); }
  put("Print Name of Executor or Family Representative_4", next);

  if (required.length) {
    put("Decedent Name", fullName(d)); put("Date of Death_2", us(d.died)); put("Funeral Home Name", home.name); put("Cemetery Name", d.cemetery.name);
    const slot: Partial<Record<string, string>> = { vault: "Vault, Grave Box, or Outer Burial Container", opening: "Opening and closing  Grave", plot: "Cemetery Plot", marker: "Monument or Marker" };
    const by = new Map<string, number>();
    for (const l of required) by.set(slot[l.kind] ?? "Other", (by.get(slot[l.kind] ?? "Other") ?? 0) + l.amount);
    for (const [k, n] of by) put(k, num(n));
    if (by.has("Other")) put("Detailed Description", required.filter((l) => !slot[l.kind]).map((l) => l.label || kindName[l.kind]).join(", "));
    pick("Good or Service Cemetary Provides", "Yes_4"); pick("Good or Service Cemetary Requires or Provides", "No_4");
  } else pdf.removePage(6);
  fun.filter((l) => l.provider === "outside").slice(0, 4).forEach((l, i) => { const n = i ? `_${i + 1}` : ""; put(`Good andor Service Purchase Date${n}`, l.label || kindName[l.kind]); put(`Amount of Cash Advance${n}`, num(l.amount)); });
  if (!fun.some((l) => l.provider === "outside")) pdf.removePage(pdf.getPageCount() - 1);
  return pdf;
}

/** The part of the life insurance that Wisconsin takes off this side: what the rules allow less what we ask for. */
function lifeShare(d: Doc, plan: Plan, which: "funeral" | "cemetery", total: number) {
  if (!d.policies.length) return 0;
  const ask = plan.funds.find((f) => f.id === "state")!.parts[which === "funeral" ? 0 : 1]?.claim ?? 0;
  return Math.max(0, Math.min(which === "funeral" ? 1500_00 : 1000_00, Math.max(0, total - given(d, which) - va(plan, which))) - ask);
}

export async function fillVeterans(blank: Uint8Array, d: Doc, home: Home, plan: Plan, priv: Private): Promise<PDFDocument> {
  const pdf = await PDFDocument.load(blank), form = pdf.getForm(), w = writer(form);
  const P = (n: number, s: string) => `form1[0].#subform[${93 + n}].${s}`;
  const a = (s: string, v?: string) => w.put(P(1, `${s}[0]`), v?.toUpperCase());
  const date = (page: number, name: string, v: string, k = 0) => { if (v) { w.put(P(page, `${name}_Month[${k}]`), v.slice(5, 7)); w.put(P(page, `${name}_Day[${k}]`), v.slice(8)); w.put(P(page, `${name}_Year[${k}]`), v.slice(0, 4)); } };
  const byHome = d.va.filer === "home";
  const [first = "", ...rest] = home.contact.split(" ");
  const who = byHome ? { first, middle: "", last: rest.join(" "), born: "", street: home.street, city: home.city, state: home.state, zip: home.zip, phone: home.phone, email: home.email } : d.next;

  a("VeteransFirstName", d.first); a("VeteransMiddleInitial1", d.middle.slice(0, 1)); a("VeteransLastName", d.last);
  const ssn = digits(priv.ssn);
  if (ssn.length === 9) for (const [page, k] of [[1, 0], [2, 1], [3, 2]]) { w.put(P(page, `VeteransSocialSecurityNumber_FirstThreeNumbers[${k}]`), ssn.slice(0, 3)); w.put(P(page, `VeteransSocialSecurityNumber_SecondTwoNumbers[${k}]`), ssn.slice(3, 5)); w.put(P(page, `VeteransSocialSecurityNumber_LastFourNumbers[${k}]`), ssn.slice(5)); }
  date(1, "DateOfBirth", d.born); date(1, "Date_Of_Death", d.died); date(1, "Date_Of_Burial", d.buried);

  a("ClaimantsFirstName", who.first); a("ClaimantsMiddleInitial1", who.middle.slice(0, 1)); a("ClaimantsLastName", who.last);
  const mine = byHome ? "" : digits(priv.nextSsn);
  if (mine.length === 9) { a("ClaimantsSocialSecurityNumber_FirstThreeNumbers", mine.slice(0, 3)); a("ClaimantsSocialSecurityNumber_SecondTwoNumbers", mine.slice(3, 5)); a("ClaimantsSocialSecurityNumber_LastFourNumbers", mine.slice(5)); }
  if (who.born) { a("DOBmonth", who.born.slice(5, 7)); a("DOBday", who.born.slice(8)); a("DOByear", who.born.slice(0, 4)); }
  a("CurrentMailingAddress_NumberAndStreet", who.street); a("CurrentMailingAddress_City", who.city); a("CurrentMailingAddress_StateOrProvince", who.state); if (who.street) a("CurrentMailingAddress_Country", "US");
  const zip = digits(who.zip); a("CurrentMailingAddress_ZIPOrPostalCode_FirstFiveNumbers", zip.slice(0, 5)); a("CurrentMailingAddress_ZIPOrPostalCode_LastFourNumbers", zip.slice(5, 9));
  const tel = digits(who.phone).slice(-10); if (tel.length === 10) { a("Telephone_Number_AreaCode", tel.slice(0, 3)); a("Telephone_Number_FirstThreeNumbers", tel.slice(3, 6)); a("Telephone_Number_LastFourNumbers", tel.slice(6)); }
  w.put(P(1, "Email_Address[0]"), who.email, 10);
  w.pick(P(1, "RadioButtonList[0]"), byHome ? "3" : { spouse: "1", child: "4", parent: "2", executor: "5", other: "6" }[d.next.relation]);

  const s = d.service;
  a("Other_Name_You_Served_Under_Last_Name", s.otherName); a("Service_Number", s.number);
  date(1, "Date_Entered_Active_Duty", s.entered); date(1, "Date_Of_Release_From_Active_Duty", s.left);
  const branch = { army: "Army", navy: "Navy", air: "Air_Force", marines: "Marine_Corps", coast: "Coast_Guard", space: "Space_Force" } as const;
  if (s.branch) w.tick(P(1, `${branch[s.branch]}[0]`));
  w.put(P(1, "Place_Of_Last_Separation[0]"), s.leftAt, 10);

  if (d.resting !== "undecided") {
    const cemetery = d.resting !== "kept", national = d.resting === "national", stateOwned = d.resting === "state-veterans";
    w.pick(P(2, "RadioButtonList[6]"), cemetery ? "CEMETERY/GRAVEYARD" : "PRIVATE RESIDENCE");
    w.pick(P(2, "RadioButtonList[7]"), national ? "YES" : "NO"); if (national) w.put(P(2, "Name_Of_Cemetery[0]"), d.cemetery.name, 10);
    w.pick(P(2, "RadioButtonList[8]"), stateOwned ? "YES, State Cemetery" : "NO"); if (stateOwned) { w.put(P(2, "TextField1[0]"), d.cemetery.name, 10); w.put(P(2, "NumericField1[0]"), digits(d.cemetery.zip).slice(0, 5), 10); }
  }
  const on = (id: string) => { const f = plan.funds.find((x) => x.id === id); return !!f && f.status !== "no"; };
  const state = plan.funds.find((f) => f.id === "state"), aid = state?.status === "yes" ? state.claim : 0;
  w.pick(P(2, "RadioButtonList[9]"), aid ? "YES" : "NO"); if (aid) w.put(P(2, "AMOUNT_OF_GOVERNMENT_OR_EMPLOYER_CONTRIBUTION[0]"), String(Math.round(aid / 100)));
  w.pick(P(2, "RadioButtonList[11]"), on("va-plot") ? "1" : "2");
  if (on("va-burial")) w.tick(P(2, d.vaLink === "service" ? "Service-ConnectedDeath[0]" : "Non-Service-ConnectedDeath[0]"));
  if (d.va.diedAt) w.pick(P(2, "RadioButtonList[4]"), { home: "1", "va-paid": "2", "va-hospital": "3", "state-home": "4", other: "5" }[d.va.diedAt]);
  w.put(P(2, "Place_Of_Death[0]"), d.deathPlace, 10);
  if (d.died < "2025-07-01" || d.died > "2026-09-30") w.pick(P(2, "RadioButtonList[14]"), "2");
  if (on("va-burial")) w.pick(P(2, "RadioButtonList[2]"), "1");
  w.pick(P(2, "RadioButtonList[10]"), on("va-transport") ? "1" : "2");
  if (priv.bank) w.put(P(2, "Name_Of_Financial_Institution[0]"), priv.bank.toUpperCase());
  w.put(P(2, "Routing_Or_Transit_Number[0]"), digits(priv.routing)); w.put(P(2, "Routing_Or_Transit_Number[1]"), digits(priv.account));
  if (priv.account) w.pick(P(2, "RadioButtonList[12]"), priv.accountType === "savings" ? "2" : "1");

  w.put(P(3, "Printed_Name_Of_Claimant[0]"), fullName(who), 10);
  if (byHome) { w.put(P(3, "Full_Printed_Name_Of_Person_Firm_Corporation_Or_State_Agency_As_Claimant[0]"), home.name, 9); w.put(P(3, "Full_Printed_Address_Of_Person_Firm_Corporation_Or_State_Agency_As_Claimant[0]"), `${home.street}, ${home.city}, ${home.state} ${home.zip}`, 8); w.put(P(3, "OFFICIAL_POSITION[0]"), home.title, 9); }
  for (let i = 0; i < 5; i++) pdf.removePage(0); // the instructions
  return pdf;
}
