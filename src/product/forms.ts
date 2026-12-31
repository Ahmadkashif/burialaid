/** Which papers can be printed for a family, and what is still missing. Shared by the screen and the printer. */
import { type Plan, isCovered, states } from "../engine/index.ts";
import type { ClaimId, Doc, Home } from "./doc.ts";

/** Numbers that are typed for one printing and never saved. */
export type Private = { ssn?: string; nextSsn?: string; benefitNo?: string; bank?: string; routing?: string; account?: string; accountType?: "checking" | "savings" };
export const prints = ["state", "va", "ssa", "bill", "family"] as const;
export type PrintId = (typeof prints)[number];

/** The two official forms we can fill in. Fetched from the agency's own site, never kept in this repository. */
/** Asked for at the moment of printing and never kept. */
export const privateName: Partial<Record<keyof Private, string>> = { ssn: "Social Security number of the person who died", nextSsn: "Social Security number of the person claiming", benefitNo: "Medicaid number" };
export const officialForms = {
  WI: { file: "wi-f-10141.pdf", name: "F-10141 (05/2022)", url: "https://www.dhs.wisconsin.gov/forms/f1/f10141.pdf", sha256: "b5ce0dd737ad5de056cb03d4a96243d3a52fca8a17c82d9963b470684a6a7802" },
  VA: { file: "va-21p-530ez.pdf", name: "21P-530EZ (DEC 2025)", url: "https://www.vba.va.gov/pubs/forms/VBA-21P-530EZ-ARE.pdf", sha256: "4ebf69ec8375b8faa148c04ef4defe5c572c8044a9059df14a85b064174ace9c" },
} as const;

export type FormInfo = {
  id: ClaimId; title: string; official: boolean; send: string;
  /** Answers the form asks for that are still blank. */
  missing: { text: string; where: "person" | "contact" | "home" | "cemetery" | "service" | "questions" | "bill" }[];
  /** Always left for a person's own hand. */
  byHand: string[];
  papers: string[]; privateAsks: (keyof Private)[];
};

export function formsFor(d: Doc, home: Home, plan: Plan): FormInfo[] {
  const on = (id: string) => { const f = plan.funds.find((x) => x.id === id); return !!f && f.status !== "no"; };
  const out: FormInfo[] = [];
  const person = [!d.born && "Date of birth", !d.street && "Their last address", !d.city && "City", !d.zip && "Zip code"];
  const contact = [!d.next.first && !d.next.last && "Name of the family contact", !d.next.street && "The contact's address", !d.next.phone && "The contact's phone"];
  const homeGaps = [!home.name && "Funeral home's name", !home.street && "Funeral home's address", !home.phone && "Funeral home's phone", !home.contact && "Who signs for the funeral home"];
  const at = (where: FormInfo["missing"][number]["where"], xs: (string | false)[]) => xs.filter((x): x is string => !!x).map((text) => ({ text, where }));
  const hasCemetery = d.lines.some((l) => l.provider === "cemetery"), hasCrematory = d.lines.some((l) => l.provider === "crematory");
  const bill = at("bill", [!d.lines.length && "The bill"]);

  if (isCovered(d.state) && (on("state") || plan.funds[0]?.decided === "denied")) {
    const r = states[d.state];
    out.push({
      id: "state", title: `${r.form} for ${r.name}`, official: d.state === "WI", send: [r.office.name, r.office.post, r.office.fax && `Fax ${r.office.fax}`, r.office.email, r.office.phone && `Phone ${r.office.phone}`, r.office.note].filter(Boolean).join("\n"),
      missing: [...at("person", [...person, d.state === "WI" && !d.county && "County they lived in"]), ...at("contact", contact), ...at("home", [...homeGaps, d.state === "WI" && !home.taxId && "Funeral home's tax ID"]), ...at("questions", [!d.enrolled && "The help they were getting", !d.buried && "Date of the service or burial"]), ...at("cemetery", [hasCemetery && !d.cemetery.name && "Cemetery's name", hasCrematory && !d.crematory.name && "Crematory's name"]), ...bill],
      byHand: d.state === "WI"
        ? ["All signatures and the dates beside them", "Stillborn or live birth, only for a baby", "Whether you paid the cemetery or crematory for the family, with your initials", "Vendor names, phone numbers and dates on the last page, for anything with no receipt"]
        : ["All signatures and dates", `Copy the answers onto the state's own ${r.form}. It can't be downloaded for filling in, so we can't fill it for you.`],
      papers: r.papers, privateAsks: d.state === "IN" ? ["ssn", "benefitNo"] : ["ssn"],
    });
  }
  if (on("va-burial") || on("va-plot") || on("va-transport")) out.push({
    id: "va", title: "21P-530EZ for VA", official: true, send: "Department of Veterans Affairs, Pension Intake Center\nPO Box 5365, Janesville, WI 53547-5365",
    missing: [...at("person", [!d.born && "Date of birth", !d.deathPlace && "Where they died"]), ...at("questions", [!d.buried && "Date of burial or cremation", !d.va.diedAt && "What kind of place they died in"]), ...at("service", [!d.service.entered && "Date they entered service", !d.service.left && "Date they left service", !d.service.branch && "Branch of service"]),
      ...(d.va.filer === "home" ? at("home", homeGaps) : at("contact", [...contact, !d.next.born && "The contact's date of birth"])), ...at("cemetery", [d.resting !== "kept" && d.resting !== "undecided" && !d.cemetery.name && "Cemetery's name"])],
    byHand: ["Signature and date in 32A and 32C", "Items 14, 17, 20 and 28, if they apply", d.died >= "2025-07-01" && d.died <= "2026-09-30" ? "Item 27, about VA hospice care at home" : "VA file number, if you know it"],
    papers: ["Death certificate", "DD214 or other discharge papers", "Itemized receipts for transport, if you claim it"], privateAsks: ["ssn", "nextSsn", "bank"],
  });
  if (on("ssa")) out.push({
    id: "ssa", title: "Call sheet for Social Security", official: false, send: "The family calls 800-772-1213, Monday to Friday, 8 am to 7 pm",
    missing: at("contact", [!d.next.first && !d.next.last && "Name of the family contact"]), byHand: ["The family makes this call. A funeral home can't claim it for them."],
    papers: ["Death certificate", "Marriage certificate, if they were married", "Birth certificates of children who may qualify"], privateAsks: [],
  });
  return out;
}
