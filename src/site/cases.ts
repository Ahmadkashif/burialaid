import type { Case, StateCode } from "@/engine";

const base = { spouse: "none", childOnBenefits: "no", worked: "yes", veteran: "no", discharge: "yes", vaLink: "none", vaBar: "no", resting: "cemetery", payments: [], policies: [] } as const;
type Lines = Case["lines"];
/** Made-up bills for the public pages. The sums are done by the same engine as in the product. */
export const hero = (died: string, casket: number): Case => ({
  ...base, payments: [], policies: [], state: "WI", died, spouse: "same-home", enrolled: "ebd", veteran: "yes", vaLink: "benefits",
  lines: [
    { id: "1", kind: "services", provider: "funeral", amount: 2790_00 }, { id: "2", kind: "transfer", provider: "funeral", amount: 330_00 }, { id: "3", kind: "casket", provider: "funeral", amount: casket },
    { id: "4", kind: "plot", provider: "cemetery", amount: 900_00 }, { id: "5", kind: "opening", provider: "cemetery", amount: 850_00 },
  ] satisfies Lines,
});
const lines: Record<StateCode, Lines> = {
  WI: [{ id: "1", kind: "services", provider: "funeral", amount: 3100_00 }, { id: "2", kind: "casket", provider: "funeral", amount: 1550_00 }],
  IN: [{ id: "1", kind: "services", provider: "funeral", amount: 2400_00 }, { id: "2", kind: "casket", provider: "funeral", amount: 950_00 }],
  CO: [{ id: "1", kind: "cremation", provider: "funeral", amount: 1650_00 }, { id: "2", kind: "urn", provider: "funeral", amount: 150_00 }, { id: "3", kind: "opening", provider: "cemetery", amount: 760_00 }],
  PA: [{ id: "1", kind: "cremation", provider: "funeral", amount: 1395_00 }, { id: "2", kind: "urn", provider: "funeral", amount: 125_00 }],
  MA: [{ id: "1", kind: "services", provider: "funeral", amount: 2300_00 }, { id: "2", kind: "casket", provider: "funeral", amount: 1260_00 }],
};
const enrolled: Record<StateCode, string> = { WI: "ebd", IN: "a", CO: "medicaid", PA: "ssi", MA: "ssi" };
export const example = (state: StateCode, died: string): Case => ({ ...base, payments: [], policies: [], state, died, enrolled: enrolled[state], lines: lines[state] });
