import { describe, expect, it } from "vitest";
import { sampleDays } from "@/product/seed";

const week = (x: string) => new Date(`${x}T00:00:00Z`).getUTCDay(), add = (x: string, n: number) => new Date(Date.parse(x) + n * 86400_000).toISOString().slice(0, 10);
describe("the sample's dates", () => {
  const days = Array.from({ length: 800 }, (_, i) => add("2026-12-01", i));
  it("has every burial and every claim on a working day, whatever day it is opened", () => {
    for (const now of days) { const s = sampleDays(now); for (const x of [s.brandt.buried, s.reyes.buried, s.reyes.asked, s.reyes.va, s.fernleigh.buried]) expect([0, 6], `${now}: ${x}`).not.toContain(week(x)); }
  });
  it("has nobody die on Christmas Day, and no burial or claim on Christmas or New Year's Day", () => {
    for (const now of days) for (const p of Object.values(sampleDays(now))) for (const x of Object.values(p)) expect(x.slice(5), now).not.toMatch(/12-25|01-01/);
  });
  it("keeps the order: death, the question to Pennsylvania, the burial, the claim to VA, today", () => {
    for (const now of days) { const { brandt: b, reyes: r, fernleigh: f } = sampleDays(now); expect(b.died < b.buried && b.buried < now && r.died < r.asked && r.asked < r.buried && r.buried < r.va && r.va < now && f.died < f.buried, now).toBe(true); }
  });
  it("gives the dates the videos show on January 14, 2027", () => expect(sampleDays("2027-01-14").brandt).toEqual({ died: "2027-01-08", buried: "2027-01-13" }));
});
