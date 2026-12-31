/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Burialaid",
  /** Short, lower case. Used for cookies and file names. */
  slug: "burialaid",
  port: 5206,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 200, families: 25 } } as Plan,
  plans: [
    { id: "home", name: "One home", monthly: 49, currency: "USD", stripePriceEnv: "STRIPE_PRICE_HOME", limits: { members: 6, storageMb: 5000, families: 600 } },
    { id: "group", name: "Several homes", monthly: 129, currency: "USD", stripePriceEnv: "STRIPE_PRICE_GROUP", limits: { members: 40, storageMb: 40000, families: 6000 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. These can all go into a printed claim. */
    types: ["application/pdf", "image/png", "image/jpeg"],
  },
};
