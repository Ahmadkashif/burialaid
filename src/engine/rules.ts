/** The figures. Change one here only after reading its source again, and move that source's `read` date. */
import type { StateCode, Status } from "./types.ts";
const usd = (n: number) => n * 100;

/** VA allowance by date of death, newest first. `until` is where the published table ends. */
export const va = {
  until: "2027-09-30",
  rates: [
    { from: "2026-10-01", burial: usd(1032), plot: usd(1032) },
    { from: "2025-10-01", burial: usd(1002), plot: usd(1002) },
    { from: "2024-10-01", burial: usd(978), plot: usd(978) },
    { from: "2023-10-01", burial: usd(948), plot: usd(948) },
    { from: "2023-01-05", burial: usd(893), plot: usd(893) },
    { from: "2022-10-01", burial: usd(300), plot: usd(893), inCare: usd(893) },
  ] as { from: string; burial: number; plot: number; inCare?: number }[],
  service: usd(2000),
  claimYears: 2,
};
export const ssa = { amount: usd(255), claimYears: 2 };

type Enrolment = { id: string; label: string; status: Status; why?: string };
export type StateRule = {
  code: StateCode; name: string; program: string; listed: number;
  enrolled: Enrolment[]; none: { status: Status; why: string };
  who: string; paidTo: string; files: string;
  office: { name: string; phone?: string; email?: string; fax?: string; post?: string; note?: string };
  form: string; papers: string[];
};

export const wi = { funeral: usd(1500), funeralCap: usd(4500), cemetery: usd(1000), cemeteryCap: usd(3500), outsideFree: usd(500), policyFree: usd(3000), policyFrom: "2016-10-03", months: 12 };
/** What Indiana leaves alone, newest first. It rose each July 1 from 2023 to 2026, and the manual names no later rise. */
export const ind = {
  funeral: usd(1200), cemetery: usd(800), days: 90,
  exempt: [
    { from: "2026-07-01", funeral: usd(2800), cemetery: usd(1300) },
    { from: "2025-07-01", funeral: usd(2700), cemetery: usd(1200) },
    { from: "2024-07-01", funeral: usd(2600), cemetery: usd(1100) },
    { from: "2023-07-01", funeral: usd(2500), cemetery: usd(1000) },
    { from: "", funeral: usd(1750), cemetery: usd(400) },
  ],
};
export const exemptOn = (day: string) => ind.exempt.find((x) => day >= x.from)!;
export const co = { pays: usd(1500), cap: usd(2500), plotFree: usd(2000), newText: "2026-08-12", years: 1 };
export const pa = { pays: usd(750), total: usd(1500), days: 30 };
export const ma = { pays: usd(1100), cap: usd(3500), months: 6 };

export const states: Record<StateCode, StateRule> = {
  WI: {
    code: "WI", name: "Wisconsin", program: "Wisconsin Funeral and Cemetery Aids Program", listed: wi.funeral + wi.cemetery,
    enrolled: [
      { id: "ssi", label: "SSI or the Wisconsin SSI supplement", status: "yes" },
      { id: "ebd", label: "Medicaid for elderly, blind or disabled people", status: "yes" },
      { id: "nursing", label: "Medicaid in a nursing home or other institution", status: "yes" },
      { id: "care", label: "Family Care, IRIS or another home care waiver", status: "yes" },
      { id: "katie", label: "Katie Beckett Program", status: "yes" },
      { id: "w2", label: "Wisconsin Works (W-2), paid placement", status: "yes" },
      { id: "child", label: "Foster care, adoption assistance, Kinship Care or Caretaker Supplement", status: "yes" },
      { id: "badger", label: "BadgerCare Plus", status: "maybe", why: "BadgerCare Plus counts only below set income levels: 50% of the poverty level for a parent, 100% for a child aged 6 to 18, 185% for a pregnant person or a child under 6." },
      { id: "mapp", label: "Medicaid Purchase Plan (MAPP) only", status: "no", why: "The Medicaid Purchase Plan by itself does not count." },
    ],
    none: { status: "maybe", why: "They were not on a listed program. If they would have qualified for Medicaid, the family can still apply after the death through the county's income maintenance agency. Do that first." },
    who: "They were on a program that Wisconsin lists on the day they died.", paidTo: "The funeral home, cemetery or crematory", files: "The funeral home, cemetery or crematory. A family can't file this one.",
    office: { name: "WFCAP, Department of Health Services", phone: "888-859-0611", email: "DHSWFCAPApplications@dhs.wisconsin.gov", fax: "608-710-6712", post: "PO Box 309, Madison, WI 53701-0309" },
    form: "F-10141",
    papers: ["Final itemized bill with payment sources, signed by the family representative", "Receipts for everything paid to outside companies", "Cemetery or crematory statement, showing the burial plot even if it was a gift", "Copy of each life insurance policy, with the amount paid", "Prepaid funeral contract and proof of what it paid", "Your price list from the last 12 months, W-9 and form DOA-6460, if the state doesn't have them"],
  },
  IN: {
    code: "IN", name: "Indiana", program: "Indiana Burial Assistance Program", listed: ind.funeral + ind.cemetery,
    enrolled: [
      { id: "a", label: "Medicaid, Aged (MA A)", status: "yes" }, { id: "d", label: "Medicaid, Disabled (MA D)", status: "yes" }, { id: "b", label: "Medicaid, Blind (MA B)", status: "yes" },
      { id: "si", label: "Medicaid through SSI (MA SI)", status: "yes" }, { id: "dw", label: "Medicaid, working disabled (MA DW)", status: "yes" }, { id: "r", label: "Residential Care Assistance (MA R)", status: "yes" },
      { id: "applied", label: "Applied for Medicaid before they died, no answer yet", status: "maybe", why: "It counts if Medicaid later finds they qualified in one of the listed categories." },
      { id: "other", label: "Another kind of Medicaid, or don't know which", status: "maybe", why: "Only categories A, B, D, DW, SI and R count. Call 800-403-0864 and press 7 for the category and case number." },
    ],
    none: { status: "no", why: "Indiana pays only for people in a listed Medicaid category, or who had applied before they died." },
    who: "They were in a listed Medicaid category on the day they died.", paidTo: "The funeral home and the cemetery", files: "The funeral home for its part, the cemetery for its part. The funeral home can file both if the cemetery names it in writing.",
    office: { name: "FSSA Burial Claims Office", phone: "317-234-1412", email: "indianaburialclaims@fssa.in.gov", fax: "317-234-5075", note: "One claim in each email or fax. For the case number call 800-403-0864 and press 7." },
    form: "State Form 35937",
    papers: ["Medicaid case number, 10 digits, and category", "Final bill for the funeral, before contributions", "Cemetery bill, and the signed burial transit permit", "Name and phone number of everyone who contributed", "W-9 and direct deposit form (State Form 47551), once"],
  },
  CO: {
    code: "CO", name: "Colorado", program: "Colorado burial assistance", listed: co.pays,
    enrolled: [
      { id: "medicaid", label: "Medicaid (Health First Colorado)", status: "yes" }, { id: "oap", label: "Old Age Pension", status: "yes" }, { id: "and", label: "Aid to the Needy Disabled, or to the Blind", status: "yes" },
      { id: "works", label: "Colorado Works (TANF)", status: "yes" }, { id: "msp", label: "Medicare Savings Program", status: "yes" },
    ],
    none: { status: "no", why: "Colorado pays only for people who were on one of the listed programs when they died." },
    who: "They were on public or medical assistance on the day they died.", paidTo: "The funeral home and other providers", files: "Anyone can apply at the county human services office. The provider then bills the county.",
    office: { name: "The county human services department where they lived", note: "The provider must be registered with the state before it can be paid. That can take months." },
    form: "County burial application (IM-100)",
    papers: ["Itemized invoice from every provider", "Statement of agreement between the providers", "Proof of what the spouse, or a child's parents, own", "Proof of money the person who died had"],
  },
  PA: {
    code: "PA", name: "Pennsylvania", program: "Pennsylvania burial and cremation payment", listed: pa.pays,
    enrolled: [
      { id: "ssi", label: "SSI", status: "yes" }, { id: "ssp", label: "State Supplementary Payment", status: "yes" }, { id: "tanf", label: "Cash assistance (TANF)", status: "yes" }, { id: "blind", label: "State Blind Pension", status: "yes" },
      { id: "ive", label: "Title IV-E placement", status: "yes" }, { id: "stopped", label: "Cash help that stopped when they went into hospital or a home", status: "maybe", why: "It counts if they died within 3 months of going in." },
      { id: "medicaid", label: "Medical Assistance (Medicaid) only", status: "no", why: "Pennsylvania's list is of cash assistance. Medical Assistance by itself is not on it." },
    ],
    none: { status: "no", why: "Pennsylvania pays only for people who were on cash assistance, SSI or a listed payment." },
    who: "They were on cash assistance or SSI on the day they died.", paidTo: "The funeral director", files: "A relative or friend asks the county assistance office. The funeral director and that person complete the form together.",
    office: { name: "The county assistance office", phone: "800-537-8862", note: "That number is for funeral directors who need to enrol. The director must be enrolled to be paid." },
    form: "PA 118",
    papers: ["Social Security number of the person who died", "Every resource toward the bill, with amounts", "Letter from VA or Social Security about any death payment", "Agreement between the funeral director and the family"],
  },
  MA: {
    code: "MA", name: "Massachusetts", program: "Massachusetts funeral and final disposition benefit", listed: ma.pays,
    enrolled: [
      { id: "tafdc", label: "TAFDC", status: "yes" }, { id: "eaedc", label: "EAEDC", status: "yes" }, { id: "ssi", label: "SSI or the State Supplement", status: "yes" },
      { id: "applied", label: "Had applied for TAFDC or EAEDC", status: "yes" },
    ],
    none: { status: "maybe", why: "They were not on cash help. Massachusetts can still pay if they left too little and no relative is responsible for the cost. The state checks what they owned." },
    who: "They received or had applied for cash assistance.", paidTo: "The funeral home", files: "The next of kin completes section 1 and the funeral home section 2. The funeral home may do it alone only when there is no next of kin.",
    office: { name: "DTA Central Burial Unit", fax: "617-887-8765", post: "PO Box 4406, Taunton, MA 02780-9975", note: "Address and fax are from the May 2020 form. Check them before you send." },
    form: "F&FD-1",
    papers: ["Signed funeral contract or itemized statement", "Death certificate", "Life insurance policy and bank statements", "Prepaid funeral contract"],
  },
};
export const isCovered = (s: string): s is StateCode => s in states;
