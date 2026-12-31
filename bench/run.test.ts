/**
 * Measures the engine against the simple way: read the amount off the leaflet, up to what is still owed.
 * Run with `npm run bench`. Writes docs/BENCHMARK.md and src/site/results.json, which the website shows.
 */
import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { type Case, dollars, plan, type StateCode, states } from "@/engine";
import { indianaToday } from "@/engine/state";
import { example } from "@/site/cases";
import { d, line, only, today } from "../tests/unit/cases";

type Row = { where: string; says: number; ours: number; leaflet: number };
const grave = [line("opening", 450, "cemetery"), line("plot", 550, "cemetery")];
const policy = (n: number) => ({ policies: [{ id: "x", benefit: d(n), issued: "2018-01-01" }] });
const sum = (c: Case, side: (l: Case["lines"][number]) => boolean) => c.lines.filter(side).reduce((n, l) => n + l.amount, 0);
const wi = (where: string, says: number, c: Case): Row => {
  const grave = (l: Case["lines"][number]) => l.provider === "cemetery" || !!l.required;
  return { where, says: d(says), ours: plan(c, today).funds[0].low, leaflet: Math.min(d(1500), sum(c, (l) => !grave(l))) + Math.min(d(1000), sum(c, grave)) };
};
const ind = (where: string, says: number, bill: number, got: number, max: number, free: number): Row => ({ where, says: d(says), ours: indianaToday(d(bill), d(got), d(max), d(free)), leaflet: Math.min(d(max), d(bill - got)) });

const official: Row[] = [
  wi("Wisconsin 2.5.2, example 5", 2500, only("WI", "ssi", [line("services", 2500), line("plot", 500, "cemetery"), line("opening", 450, "outside", { required: true }), line("vault", 900, "outside", { required: true })])),
  wi("Wisconsin 2.6.3.2, example 6", 2150, only("WI", "ssi", [line("services", 2000), line("opening", 450, "cemetery"), line("plot", 200, "cemetery")])),
  wi("Wisconsin 4.1.1, example 1", 1000, only("WI", "ssi", [line("services", 1000), ...grave], policy(4000))),
  wi("Wisconsin 4.1.2, example 2", 1500, only("WI", "ssi", [line("services", 1000), ...grave], policy(3500))),
  ind("Indiana, funeral sum 1", 1100, 5000, 2600, 1200, 2500), ind("Indiana, funeral sum 2", 150, 2750, 2600, 1200, 2500), ind("Indiana, funeral sum 3", 700, 3200, 2500, 1200, 2500), ind("Indiana, funeral sum 4", 1200, 2700, 1500, 1200, 2500),
  ind("Indiana, cemetery sum 1", 700, 1200, 500, 800, 1000), ind("Indiana, cemetery sum 2", 800, 1500, 300, 800, 1000),
];

test("benchmark", () => {
  const right = (k: "ours" | "leaflet") => official.filter((r) => r[k] === r.says).length;
  // Not evidence about real families: it only shows how far the leaflet is from the rules around each limit.
  const sweep = (Object.keys(states) as StateCode[]).map((s) => {
    const base = example(s, "2026-11-10"), cap = plan(base, today).limits[0].cap;
    const rows = Array.from({ length: 41 }, (_, i) => Math.round((cap * (0.6 + i * 0.02)) / 100) * 100).map((bill) => {
      const c: Case = { ...base, lines: [{ id: "1", kind: "services", provider: "funeral", amount: bill }] };
      return Math.min(s === "WI" ? d(1500) : s === "IN" ? d(1200) : states[s].listed, bill) - plan(c, today).funds[0].low;
    });
    return { state: states[s].name, cap, wrong: rows.filter((x) => x !== 0).length, of: rows.length, worst: Math.max(...rows) };
  });
  const md = `# Benchmark

Run it with \`npm run bench\`.

## The agencies' own sums

Wisconsin's program manual (P-10097) and Indiana's policy manual (chapter 4800) print ${official.length} worked examples with a payment that can be tested. The simple way is what a leaflet gives: the most the fund pays, up to what is still owed.

| Example | Agency says | Burialaid | Leaflet |
|---|---:|---:|---:|
${official.map((r) => `| ${r.where} | ${dollars(r.says)} | ${dollars(r.ours)} | ${dollars(r.leaflet)}${r.leaflet === r.says ? "" : " (wrong)"} |`).join("\n")}
| **Right** | | **${right("ours")} of ${official.length}** | **${right("leaflet")} of ${official.length}** |

We wrote the rules after reading these manuals, so this proves we read them correctly. It does not prove how a caseworker will decide, and ten examples is a small number. Colorado, Pennsylvania and Massachusetts publish no worked sums that we found.

The manual's example 1 in section 2.4.1 says $740 less $500 is $190. It is $240, and we use $240.

## Around each limit (made-up bills, not evidence about real families)

One funeral bill per state, from 60% to 140% of the size where the state's money stops, nobody else paying. How often the leaflet's figure is more than the rules give:

| State | Money stops at | Leaflet too high | Most it is too high by |
|---|---:|---:|---:|
${sweep.map((s) => `| ${s.state} | ${dollars(s.cap)} | ${s.wrong} of ${s.of} bills | ${dollars(s.worst)} |`).join("\n")}

Below the limit the two agree. Past it the leaflet is always wrong.
`;
  writeFileSync("docs/BENCHMARK.md", md);
  writeFileSync("src/site/results.json", `${JSON.stringify({ official: { cases: official.length, ours: right("ours"), leaflet: right("leaflet") } })}\n`);
  expect(right("ours")).toBe(official.length);
});
