import { afterEach, expect, test, vi } from "vitest";
import { plan } from "@/engine";
import { toCase } from "@/product/doc";
import { listFamilies } from "@/product/families";
import { seedSample } from "@/product/seed";
import { scoped } from "@/server/scoped";
import { signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); });
test("the sample keeps its sums, and its facts agree with each other", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-14T15:00:00Z") });
  const p = await signUp(), data = scoped(p.ws); await p.ok("PUT", "/api/workspace/zone", { zone: "America/Chicago" }); seedSample({ id: p.ws, data });
  const of = (last: string) => listFamilies(data).find((f) => f.doc.last === last)!.doc, result = (last: string) => plan(toCase(of(last)), "2027-01-14");
  const fund = (x: ReturnType<typeof plan>, id: string) => x.funds.find((f) => f.id === id)!;
  const brandt = of("Brandt"), before = result("Brandt"), casket = brandt.lines.find((l) => l.kind === "casket")!;
  expect([before.limits[0].counted, before.limits[0].cap, before.limits[0].over, casket.amount - before.limits[0].over, before.bill, before.left]).toEqual([4715_00, 4500_00, 215_00, 1380_00, 6735_00, 3398_00]);
  expect([fund(before, "va-burial").low, fund(before, "va-plot").low, fund(before, "ssa").low, fund(before, "ssa").deadline.date, fund(before, "va-burial").deadline.date]).toEqual([1032_00, 1032_00, 255_00, "2029-01-08", "2029-01-13"]);
  const after = plan(toCase({ ...brandt, lines: brandt.lines.map((l) => (l === casket ? { ...l, amount: 1380_00 } : l)) }), "2027-01-14");
  expect([after.left, before.left - after.left]).toEqual([1683_00, 1715_00]);
  // VA pension, not VA care: a nursing home that VA paid for would have no two-year limit.
  expect([casket.label, brandt.va.diedAt, brandt.vaLink]).toEqual(["Oak casket", "home", "benefits"]);
  const reyes = of("Reyes"); expect(reyes.claims.state!.sent < reyes.buried && reyes.buried < reyes.claims.va!.sent).toBe(true);
  expect([result("Reyes").left, fund(result("Reyes"), "state").low, result("Fernleigh").bill, fund(result("Fernleigh"), "state").low, result("Fernleigh").left]).toEqual([120_00, 108_00, 4650_00, 2000_00, 1650_00]);
});
