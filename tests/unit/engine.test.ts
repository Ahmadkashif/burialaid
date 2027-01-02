import { describe, expect, it } from "vitest";
import { addMonths, curve, endOfMonthAfter, plan, sources, states } from "@/engine";
import { indianaToday } from "@/engine/state";
import { d, line, only, pay, today, vet, widowed } from "./cases";

const state = (c: ReturnType<typeof only>, day = today) => plan(c, day).funds.find((f) => f.id === "state")!;
const fund = (c: ReturnType<typeof only>, id: string, day = today) => plan(c, day).funds.find((f) => f.id === id)!;
const parts = (c: ReturnType<typeof only>) => state(c).parts.map((p) => p.low / 100);

describe("Wisconsin, checked against the state's own manual", () => {
  const grave = [line("opening", 450, "cemetery"), line("plot", 550, "cemetery")];
  it("example 1 of 4.1.1: $4,000 policy, two applications of $1,000, pays $400 and $600", () => {
    const c = only("WI", "ssi", [line("services", 1000), ...grave], { policies: [{ id: "x", benefit: d(4000), issued: "2018-01-01" }] });
    expect(plan(c, today).funds[0].low).toBe(d(1000));
    expect(plan(c, today).moves.find((m) => m.id === "split")).toBeUndefined(); // both ways come to $1,000
  });
  it("example 2 of 4.1.2: $3,500 policy, one application, pays $750 and $750", () => {
    expect(parts(only("WI", "ssi", [line("services", 1000), ...grave], { policies: [{ id: "x", benefit: d(3500), issued: "2018-01-01" }] }))).toEqual([750, 750]);
  });
  it("example 1 of 2.4.1: outside charges of $740 count for $240", () => {
    const c = only("WI", "ssi", [line("services", 3000), line("flowers", 350, "outside"), line("obituary", 250, "outside"), line("clergy", 100, "outside"), line("certificates", 40, "outside")]);
    expect(plan(c, today).limits[0].counted).toBe(d(3240));
  });
  it("example 5 of 2.5.2: a vault and opening the cemetery requires become cemetery costs", () => {
    const before = [line("services", 2500), line("plot", 500, "cemetery"), line("opening", 450, "outside"), line("vault", 900, "outside")];
    const after = before.map((l) => (l.provider === "outside" ? { ...l, required: true } : l));
    const p = plan(only("WI", "ssi", after), today);
    expect(p.limits.map((l) => l.counted)).toEqual([d(2500), d(1850)]);
    expect(parts(only("WI", "ssi", after))).toEqual([1500, 1000]);
    const move = plan(only("WI", "ssi", before), today).moves.find((m) => m.id === "vault")!;
    expect(move.worth).toBe(d(500)); // the plot alone earns $500, so the form is worth $500 more
  });
  it("example 6 of 2.6.3.2: grave costs the funeral home paid stay cemetery costs", () => {
    expect(parts(only("WI", "ssi", [line("services", 2000), line("opening", 450, "cemetery"), line("plot", 200, "cemetery")]))).toEqual([1500, 650]);
  });
  it("one cent over the limit pays nothing, and says what to take off", () => {
    const at = only("WI", "ssi", [line("services", 4500)]), over = only("WI", "ssi", [line("services", 4500.01)]);
    expect(state(at).low).toBe(d(1500));
    expect(state(over).low).toBe(0);
    const cut = plan(over, today).moves.find((m) => m.id === "cut")!;
    expect([cut.worth, plan(over, today).limits[0].over]).toEqual([d(1500), 1]);
  });
  it("a discount does not bring the bill under the limit, but is not paid twice", () => {
    expect(state(only("WI", "ssi", [line("services", 4700)], { payments: [pay("discount", 400)] })).low).toBe(0);
    expect(state(only("WI", "ssi", [line("services", 1600)], { payments: [pay("discount", 400)] })).low).toBe(d(1200));
  });
  it("pays only what is still owed", () => {
    expect(state(only("WI", "ssi", [line("services", 3000)], { payments: [pay("family", 2200)] })).low).toBe(d(800));
    expect(state(only("WI", "ssi", [line("services", 3000)], { payments: [pay("family", 3000)] })).low).toBe(0);
  });
  it("a policy issued before 3 October 2016 changes nothing", () => {
    expect(state(only("WI", "ssi", [line("services", 3000)], { policies: [{ id: "x", benefit: d(9000), issued: "2016-10-02" }] })).low).toBe(d(1500));
  });
  it("finds when separate applications keep more", () => {
    const c = only("WI", "ssi", [line("services", 1500), line("opening", 200, "cemetery")], { policies: [{ id: "x", benefit: d(3800), issued: "2020-01-01" }] });
    // Together: $1,700 - $800 = $900. Apart: $1,500 - $480 = $1,020, and $200 - $320 = $0.
    expect(state(c).low).toBe(d(1020));
    expect(plan(c, today).moves.find((m) => m.id === "split")!.worth).toBe(d(120));
  });
  it("leaves the coroner's fee out", () => {
    const p = plan(only("WI", "ssi", [line("services", 4400), line("coroner", 300)]), today);
    expect(p.limits[0].counted).toBe(d(4400));
    expect(p.warnings.some((w) => w.text.includes("coroner"))).toBe(true);
  });
  it("works to 12 months, and still sends it until the end of that month", () => {
    const c = only("WI", "ssi", [line("services", 3000)], { died: "2027-01-08", buried: "2027-01-13" });
    const at = (day: string) => { const f = state(c, day); return [f.deadline.date, !!f.deadline.safe, f.deadline.last, f.status]; };
    expect(at("2027-01-14")).toEqual(["2028-01-08", true, "2028-01-31", "yes"]);
    expect(at("2028-01-08")).toEqual(["2028-01-08", true, "2028-01-31", "yes"]);
    expect(at("2028-01-09")).toEqual(["2028-01-31", false, "2028-01-31", "maybe"]);
    expect(at("2028-02-01")).toEqual(["2028-01-31", false, "2028-01-31", "no"]);
    expect(plan(c, "2027-01-14").steps.find((s) => s.id === "file-state")).toMatchObject({ by: "2028-01-08", safe: true });
    expect(state({ ...c, died: "2027-01-31" }).deadline).toMatchObject({ date: "2028-01-31" }); // both papers give the same day
  });
  it("marks the sum as an estimate when it rests on counting VA's money, which the manual doesn't name", () => {
    const bill = [line("services", 4715), line("plot", 900, "cemetery"), line("opening", 850, "cemetery")];
    const p = plan(only("WI", "ebd", bill, { ...vet, ...widowed }), today), st = p.funds[0];
    expect([st.low, st.estimate]).toEqual([d(718), true]);
    expect(p.warnings.find((w) => w.text.includes("$718 is an estimate"))!.text).toContain("VA's plot money");
    expect(state(only("WI", "ebd", bill)).estimate).toBe(false);
    expect(state(only("WI", "ebd", [...bill, line("vault", 1000, "cemetery")], { ...vet, ...widowed })).estimate).toBe(false); // the full $1,000 either way
  });
  it("a separate crematory has its own limit, a funeral home's own crematory does not", () => {
    expect(parts(only("WI", "ssi", [line("services", 4000), line("cremation", 900, "crematory")]))).toEqual([1500, 900]);
    expect(state(only("WI", "ssi", [line("services", 4000), line("cremation", 900, "funeral")])).low).toBe(0);
  });
});

describe("Indiana, checked against the state's own manual", () => {
  const F = [d(1200), d(2500)] as const, C = [d(800), d(1000)] as const;
  it.each([["funeral 1", 5000, 2600, F, 1100], ["funeral 2", 2750, 2600, F, 150], ["funeral 3", 3200, 2500, F, 700], ["funeral 4", 2700, 1500, F, 1200], ["cemetery 1", 1200, 500, C, 700], ["cemetery 2", 1500, 300, C, 800]] as const)(
    "example %s", (_, bill, got, [max, free], want) => expect(indianaToday(d(bill), d(got), max, free)).toBe(d(want)));
  // The manual's own list: $2,500 and $1,000 from July 1, 2023, and $100 more on each July 1 until 2026.
  it.each([["2024-06-30", 2500, 1000], ["2024-07-01", 2600, 1100], ["2025-06-30", 2600, 1100], ["2025-07-01", 2700, 1200], ["2026-06-29", 2700, 1200], ["2026-07-01", 2800, 1300], ["2027-08-01", 2800, 1300]] as const)("a death on %s leaves the first $%i and $%i alone", (died, f, g) => {
    const on = (bill: number, more: number) => plan(only("IN", "a", [line("services", bill), line("opening", more, "cemetery")], { died }), died);
    expect(on(3000, 1000).limits.map((l) => l.cap)).toEqual([d(f + 1200), d(g + 800)]);
    const at = on(f + 1200, g + 800).funds.find((x) => x.id === "state")!, over = on(f + 1201, g + 801).funds.find((x) => x.id === "state")!;
    expect([at.low, at.high, over.low, over.high]).toEqual([d(2000), d(2000), 0, 0]);
  });
  it("says so when July 1 falls between the death and today, and plans with the smaller", () => {
    const c = only("IN", "a", [line("services", 3950)], { died: "2026-06-20" });
    const before = plan(c, "2026-06-25"), after = plan(c, "2026-07-02");
    expect([state(c).low, before.warnings.some((w) => /July 1/.test(w.text))]).toEqual([0, false]);
    const f = after.funds.find((x) => x.id === "state")!;
    expect([f.low, f.high]).toEqual([0, d(1200)]);
    expect(after.warnings.find((w) => /July 1/.test(w.text))!.text).toContain("doesn't say whether the day of death or the day of the claim counts");
  });
  it("never says that the state's papers give two amounts", () => expect(JSON.stringify(plan(only("IN", "a", [line("services", 3900)]), today))).not.toMatch(/guide says|two figures/i));
  it("never says a dollar over the limit costs everything", () => {
    for (const bill of [3600, 3900]) { const m = plan(only("IN", "a", [line("services", bill)]), today).moves.find((x) => x.id === "near" || x.id === "cut")!; expect(m.text).toContain("a dollar off for every dollar received"); expect(m.text).not.toMatch(/One dollar past|comes back/); }
  });
  it("the vault is a cemetery cost and the headstone is no one's", () => {
    const p = plan(only("IN", "a", [line("services", 2000), line("vault", 700), line("marker", 900, "cemetery")]), today);
    expect(p.limits.map((l) => l.counted)).toEqual([d(2000), d(700)]);
    expect(parts(only("IN", "a", [line("services", 2000), line("vault", 700), line("marker", 900, "cemetery")]))).toEqual([1200, 700]);
  });
  it("pays no cemetery part when the ashes are kept", () => {
    expect(parts(only("IN", "a", [line("services", 2000), line("urn", 100)], { resting: "kept" }))).toEqual([1200]);
  });
});

describe("Colorado", () => {
  it("pays up to $1,500, and nothing at $2,500.01", () => {
    expect(state(only("CO", "medicaid", [line("services", 2500)])).low).toBe(d(1500));
    expect(state(only("CO", "medicaid", [line("services", 2500.01)])).low).toBe(0);
  });
  it("counts every provider together", () => {
    expect(state(only("CO", "medicaid", [line("services", 1500), line("opening", 600, "cemetery"), line("cremation", 500, "crematory")])).low).toBe(0);
  });
  it("a church can fill the gap, a spouse's money comes off", () => {
    const lines = [line("services", 2500)];
    expect(state(only("CO", "medicaid", lines, { payments: [pay("family", 1000)] })).low).toBe(d(1500));
    expect(state(only("CO", "medicaid", lines, { payments: [pay("family", 1200)] })).low).toBe(d(1300));
    const spouse = only("CO", "medicaid", lines, { spouse: "same-home", payments: [pay("spouse", 1000)] });
    expect([state(spouse).low, state(spouse).high]).toEqual([d(500), d(1500)]);
    expect(state({ ...spouse, died: "2026-08-11" }).high).toBe(d(500)); // before the new wording
  });
  it("does not take off the Social Security payment", () => {
    expect(state(only("CO", "medicaid", [line("services", 2000)], widowed)).low).toBe(d(1500));
  });
});

describe("Pennsylvania", () => {
  const lines = [line("services", 1500)];
  it.each([[0, 750], [750, 750], [800, 700], [1200, 300], [1499, 1], [1500, 0]])("with $%i of other money pays $%i", (r, want) => {
    expect(state(only("PA", "ssi", lines, { payments: r ? [pay("family", r)] : [] })).low).toBe(d(want));
  });
  it("counts VA and the spouse's Social Security payment, so three funds make $1,500 and not $2,037", () => {
    const p = plan(only("PA", "ssi", lines, { ...vet, ...widowed }), today);
    expect(p.funds.filter((f) => f.status === "yes").map((f) => [f.id, f.low / 100])).toEqual([["state", 213], ["va-burial", 1032], ["ssa", 255]]);
    expect(p.helpLow).toBe(d(1500));
    expect(p.moves.some((m) => m.id === "overlap")).toBe(true);
  });
  it("pays the full amount again when VA turns the claim down", () => {
    const c = only("PA", "ssi", lines, { ...vet, ...widowed, outcomes: { "va-burial": { result: "denied" } } });
    expect(state(c).low).toBe(d(750));
  });
  it("does not count a child's Social Security payment", () => {
    expect(state(only("PA", "ssi", lines, { ...vet, worked: "yes", childOnBenefits: "yes" })).low).toBe(d(468));
  });
  it("leaves flowers, notices, clothing and clergy out", () => {
    expect(state(only("PA", "ssi", [...lines, line("flowers", 300, "outside"), line("clergy", 200, "outside")], { payments: [pay("family", 500, "extras")] })).low).toBe(d(750));
  });
  it("a bill over $1,500 gets nothing", () => expect(state(only("PA", "ssi", [line("services", 1600)])).low).toBe(0));
  it("a late form is a maybe, not a no", () => expect(state(only("PA", "ssi", lines), "2027-01-15").status).toBe("maybe"));
});

describe("Massachusetts", () => {
  it("pays up to $1,100, and nothing over $3,500", () => {
    expect(state(only("MA", "ssi", [line("services", 3500)])).low).toBe(d(1100));
    expect(state(only("MA", "ssi", [line("services", 3501)])).low).toBe(0);
    expect(state(only("MA", "ssi", [line("services", 3000)], { payments: [pay("family", 2500)] })).low).toBe(d(500));
  });
  it("shows a range when there is life insurance the state may claim", () => {
    const f = state(only("MA", "ssi", [line("services", 3000)], { policies: [{ id: "x", benefit: d(2500), issued: "2001-01-01" }] }));
    expect([f.low, f.high]).toEqual([d(500), d(1100)]);
  });
  it("someone not on cash help is a maybe", () => expect(state(only("MA", "none", [line("services", 3000)])).status).toBe("maybe"));
});

describe("VA", () => {
  const lines = [line("services", 3000), line("plot", 1500, "cemetery"), line("opening", 600, "cemetery")];
  const c = only("TX", "none", lines, vet);
  it.each([["2026-10-01", 1032, 1032], ["2026-09-30", 1002, 1002], ["2025-09-30", 978, 978], ["2024-09-30", 948, 948], ["2023-09-30", 893, 893], ["2023-01-04", 300, 893]])("death on %s", (died, burial, plot) => {
    const p = plan({ ...c, died, buried: died }, died);
    expect(p.funds.filter((f) => f.id.startsWith("va")).map((f) => f.low / 100)).toEqual([burial, plot]);
  });
  it("death in VA care in late 2022 paid $893", () => expect(fund({ ...c, vaLink: "va-care", died: "2022-11-01", buried: "2022-11-05" }, "va-burial", "2022-12-01").low).toBe(d(893)));
  it("never pays more than the cost", () => expect(fund({ ...c, lines: [line("services", 700), line("plot", 200, "cemetery")] }, "va-plot").low).toBe(d(200)));
  it("death from service pays $2,000, no plot, no time limit", () => {
    const s = { ...c, vaLink: "service" as const, died: "2020-01-01", buried: "2020-01-05" };
    expect([fund(s, "va-burial").low, fund(s, "va-burial").deadline.date, fund(s, "va-plot").status]).toEqual([d(2000), null, "no"]);
  });
  it("service alone is not enough", () => expect(fund({ ...c, vaLink: "none" }, "va-burial").status).toBe("no"));
  it("no plot money for a national cemetery or kept ashes", () => {
    for (const resting of ["national", "kept", "state-veterans"] as const) expect(fund({ ...c, resting }, "va-plot").status).toBe("no");
  });
  it("counts two years from the burial", () => {
    expect(fund(c, "va-burial").deadline.date).toBe("2028-11-16");
    expect(fund(c, "va-burial", "2028-11-17").status).toBe("no");
    expect(fund(c, "va-plot", "2030-01-01").status).toBe("yes");
  });
  it("pays for transport with a receipt", () => expect(fund({ ...c, lines: [...lines, line("transport", 640)] }, "va-transport").low).toBe(d(640)));
});

describe("Social Security", () => {
  const c = only("TX", "none", [line("services", 3000)], widowed);
  it("goes to the spouse, then to children with benefits, never to anyone else", () => {
    expect(fund(c, "ssa").status).toBe("yes");
    expect(fund({ ...c, spouse: "none", childOnBenefits: "yes" }, "ssa").paidTo).toContain("children");
    expect(fund({ ...c, spouse: "none" }, "ssa").status).toBe("no");
    expect(fund({ ...c, spouse: "apart" }, "ssa").status).toBe("maybe");
    expect(fund({ ...c, worked: "no" }, "ssa").status).toBe("no");
  });
  it("ends after two years", () => expect(fund(c, "ssa", "2028-11-11").status).toBe("no"));
});

describe("The plan", () => {
  it("a state we don't cover still gets the federal funds, and says so", () => {
    const p = plan(only("OH", "ssi", [line("services", 3000)], { ...vet, ...widowed }), today);
    expect([p.covered, p.funds.some((f) => f.id === "state"), p.helpLow]).toEqual([false, false, d(1287)]);
  });
  it("counts only what is sure, and keeps the maybes apart", () => {
    const p = plan(only("WI", "ssi", [line("services", 3000)], { ...vet, vaLink: "unsure" }), today);
    expect([p.helpLow, p.possible]).toEqual([d(1500), d(1032)]);
    expect(p.funds.find((f) => f.id === "va-burial")!.ask.length).toBe(1);
  });
  it("never promises more than the bill", () => {
    const p = plan(only("WI", "ssi", [line("services", 1200)], vet), today);
    expect([p.helpLow, p.left]).toEqual([d(1200), 0]);
  });
  it("the curve drops off the edge at the limit", () => {
    const c = only("WI", "ssi", [line("services", 4800)]), l = plan(c, today).limits[0];
    expect(curve(c, l, [d(4400), d(4500), d(4501)], today).map((p) => p.left / 100)).toEqual([2900, 3000, 4501]);
  });
  it.each([["WI", "2027-11-10"], ["IN", "2027-02-08"], ["CO", "2027-11-10"], ["PA", "2026-12-10"], ["MA", "2027-05-10"]])("%s deadline", (s, date) => {
    expect(state(only(s, "ssi", [])).deadline.date).toBe(date);
  });
  it("month ends", () => {
    expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
    expect(endOfMonthAfter("2027-02-15", 12)).toBe("2028-02-29");
  });
  it.each([["WI", "can't pay anyone back", "wi_brochure"], ["IN", "does not pay family members back", "in_page"], ["CO", "has not covered", "co_act"], ["PA", "not the family", "pa_page"], ["MA", "not the family", "ma_rule"]])("%s: the advice on paying says what that state's own paper says", (s, words, source) => {
    const m = plan(only(s, states[s as "WI"].enrolled[0].id, [line("services", 1200)]), today).moves.find((x) => x.id === "dont-pay")!;
    expect([m.source, m.text.includes(words)]).toEqual([source, true]);
    expect(/lost/.test(m.text)).toBe(!["PA", "MA"].includes(s));
  });
  it("puts steps in the order of their dates, checks first", () => {
    const s = plan(only("PA", "ssi", [line("services", 1500)], { ...vet, ...widowed }), today).steps.map((x) => x.id);
    expect(s).toEqual(["ask-state", "file-state", "call-ssa", "file-va"]);
  });
  it("works with no bill yet, for the first phone call", () => {
    for (const s of Object.keys(states)) expect(state(only(s, states[s as "WI"].enrolled[0].id, [])).low).toBeGreaterThan(0);
  });
  it("every reason has a real source with a date", () => {
    const seen = new Set<string>();
    for (const s of Object.keys(states)) for (const e of [...states[s as "WI"].enrolled.map((x) => x.id), "none", "unsure"]) for (const link of ["service", "none", "unsure"] as const) {
      const p = plan(only(s, e, [line("services", 6000), line("vault", 500), line("coroner", 100), line("plot", 2500, "cemetery"), line("marker", 90)], { ...vet, ...widowed, vaLink: link, policies: [{ id: "x", benefit: d(8000), issued: "2020-01-01" }] }), today);
      for (const w of [...p.warnings, ...p.funds.flatMap((f) => [...f.why, f.deadline]), ...p.limits, ...p.moves, ...p.steps]) if (w.source) seen.add(w.source);
    }
    for (const id of seen) expect(sources[id as "va_page"]?.url, id).toMatch(/^https:/);
    expect(seen.size).toBeGreaterThan(12);
  });
  it("never goes below zero or above what is owed, on 5,000 made-up cases", () => {
    let seed = 7; const r = (k: number) => (seed = (seed * 48271) % 2147483647) % k;
    for (let i = 0; i < 5000; i++) {
      const s = Object.keys(states)[r(5)] as "WI";
      const lines = [line("services", r(5000)), ...(r(2) ? [line("vault", r(1200), r(2) ? "outside" : "cemetery")] : []), ...(r(2) ? [line("plot", r(2500), "cemetery")] : [])];
      const c = only(s, states[s].enrolled[0].id, lines, { ...(r(2) ? vet : {}), ...(r(2) ? widowed : {}), payments: r(2) ? [pay("family", r(3000))] : [], policies: r(3) ? [] : [{ id: "x", benefit: d(r(9000)), issued: "2019-01-01" }] });
      const p = plan(c, today), st = p.funds[0];
      expect(st.low).toBeGreaterThanOrEqual(0); expect(st.low).toBeLessThanOrEqual(st.high); expect(st.high).toBeLessThanOrEqual(st.listed);
      expect(st.low).toBeLessThanOrEqual(Math.max(0, p.bill - p.paid));
      for (const m of p.moves) if (m.worth !== undefined) expect(m.worth).toBeGreaterThan(0);
    }
  });
});
