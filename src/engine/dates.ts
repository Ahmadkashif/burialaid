const d = (s: string) => new Date(`${s}T00:00:00Z`);
const s = (x: Date) => x.toISOString().slice(0, 10);
export const addDays = (from: string, n: number) => { const x = d(from); x.setUTCDate(x.getUTCDate() + n); return s(x); };
/** Same day n months on, or the last day of that month if it is shorter. */
export const addMonths = (from: string, n: number) => {
  const x = d(from), day = x.getUTCDate();
  x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + n);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return s(x);
};
export const endOfMonthAfter = (from: string, n: number) => { const x = d(from); return s(new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + n + 1, 0))); };
export const daysBetween = (a: string, b: string) => Math.round((d(b).getTime() - d(a).getTime()) / 86400_000);
const inWords = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
export const long = (x: string) => inWords.format(d(x));
/** A date to meet, and whether we chose the earlier of two. */
export const until = (x: string, safe?: boolean) => `${long(x)}${safe ? " to be safe" : ""}`;
// Written by hand because the plan is made again at each of 50 sizes of bill, and the built-in formatter took most of that time.
export const dollars = (c: number) => { const n = Math.abs(c), cents = n % 100; return `${c < 0 ? "-" : ""}$${String((n - cents) / 100).replace(/\B(?=(\d{3})+$)/g, ",")}${cents ? `.${String(cents).padStart(2, "0")}` : ""}`; };
