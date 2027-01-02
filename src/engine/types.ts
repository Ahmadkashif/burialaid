/** Money is always whole cents. Dates are "YYYY-MM-DD". */
export type Tri = "yes" | "no" | "unsure";
export type StateCode = "WI" | "IN" | "CO" | "PA" | "MA";

export const lineKinds = ["services", "care", "transfer", "casket", "cremation", "urn", "vault", "opening", "plot", "marker", "transport", "certificates", "flowers", "obituary", "clergy", "clothing", "coroner", "other"] as const;
export type LineKind = (typeof lineKinds)[number];
/** Who provides it. "outside" is a third party the funeral home pays for the family. */
export const providers = ["funeral", "cemetery", "crematory", "outside"] as const;
export type Provider = (typeof providers)[number];

export type Line = {
  id: string; kind: LineKind; provider: Provider; amount: number; label?: string;
  /** The cemetery requires it but can't provide it. Wisconsin then counts it as a cemetery cost. */
  required?: boolean;
};

export const payers = ["family", "spouse", "estate", "trust", "insurance", "lodge", "fundraiser", "discount"] as const;
export type Payer = (typeof payers)[number];
/** "extras" are things Pennsylvania leaves out of its sum, such as flowers. */
export type Payment = { id: string; from: Payer; toward: "funeral" | "cemetery" | "extras"; amount: number; label?: string };
export type Policy = { id: string; benefit: number; issued: string; company?: string; number?: string };

export type FundId = "va-burial" | "va-plot" | "va-transport" | "ssa" | "state";
export type Outcome = { result: "paid" | "denied"; amount?: number };

export type Case = {
  state: string;
  died: string;
  buried?: string;
  child?: boolean;
  spouse: "same-home" | "apart" | "none" | "unsure";
  childOnBenefits: Tri;
  worked: Tri;
  veteran: Tri;
  discharge: Tri;
  vaLink: "service" | "va-care" | "benefits" | "pending" | "none" | "unsure";
  /** Died on active duty, as a member of Congress, or in federal prison. */
  vaBar: Tri;
  resting: "cemetery" | "national" | "state-veterans" | "kept" | "undecided";
  /** An id from the state's list, or "none" or "unsure". */
  enrolled: string;
  /** What a spouse, or the parents of a child, could use above the state's limit. Colorado only. */
  spouseOver?: number;
  lines: Line[];
  payments: Payment[];
  policies: Policy[];
  outcomes?: Partial<Record<FundId, Outcome>>;
};

export type Status = "yes" | "maybe" | "no";
export type Why = { text: string; source: string };
/** `safe` marks a date that is earlier than the last day one official paper gives, because another paper of the same office is stricter. `last` is that later day. */
export type Deadline = { date: string | null; text: string; source: string; past?: boolean; safe?: boolean; last?: string };
/** `claim` is what to ask for on the form today, from the money received so far. */
export type Part = { label: string; low: number; high: number; claim: number; note?: string };

export type Fund = {
  id: FundId; name: string; status: Status;
  /** What we expect. They differ only where the official sources disagree. Use low for planning, high for the claim. */
  low: number; high: number; claim: number;
  /** The figure on a leaflet: the most this fund pays anyone. */
  listed: number;
  parts: Part[]; why: Why[];
  /** Questions that would settle a "maybe". */
  ask: string[];
  paidTo: string; files: string;
  deadline: Deadline;
  /** Set when the amount rests on our reading of a rule that is silent on it. */
  estimate?: boolean;
  decided?: Outcome["result"];
};

export type Limit = { key: string; label: string; counted: number; cap: number; over: number; room: number; source: string; sum: string };
export type Move = {
  id: "cut" | "near" | "who-pays" | "vault" | "split" | "dont-pay" | "overlap" | "kept";
  title: string; text: string;
  /** What the family gains, in cents, when it can be counted. */
  worth?: number; source?: string;
};
export type Step = { id: string; fund?: FundId; title: string; text: string; by: string | null; safe?: boolean; source?: string };

export type Plan = {
  funds: Fund[];
  bill: number; paid: number; discount: number;
  /** From funds with status yes. */
  helpLow: number; helpHigh: number;
  /** Funds marked maybe, if every one came through. */
  possible: number;
  /** Bill minus payments, discount and helpLow. Never below zero. */
  left: number;
  listed: number;
  limits: Limit[]; moves: Move[]; steps: Step[]; warnings: Why[];
  covered: boolean;
};
