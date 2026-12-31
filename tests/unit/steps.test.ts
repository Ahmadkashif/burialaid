import { describe, expect, it } from "vitest";
import { plan } from "@/engine";
import { type Doc, Home, readDoc, toCase } from "@/product/doc";
import { familyPage } from "@/product/print/sheets";
import { inDays, nextStep, openSteps } from "@/product/steps";

const today = "2026-12-31";
/** Pennsylvania, with VA and Social Security in play. The state's date is January 11, 2027. */
const family = (more: object = {}): Doc => readDoc({ first: "Dolores", last: "Reyes", died: "2026-12-12", buried: "2026-12-19", state: "PA", enrolled: "ssi", spouse: "same-home", worked: "yes", veteran: "yes", discharge: "yes", vaLink: "benefits", resting: "kept", lines: [{ id: "a", kind: "cremation", provider: "funeral", amount: 1395_00 }], ...more });
const next = (d: Doc, day = today) => { const n = nextStep(plan(toCase(d), day), d, day); return [n.next?.id, n.next?.by, n.missed.map((m) => m.id), n.by]; };
const sent = { sent: "2026-12-23", how: "" };
const printed = (d: Doc) => {
  const seen: string[] = [], paper = new Proxy({}, { get: () => (...x: unknown[]) => void seen.push(...x.filter((q) => typeof q === "string")) });
  familyPage(paper as never, d, Home.parse({}), plan(toCase(d), today));
  return seen.join("\n");
};

describe("the next step", () => {
  it("is the nearest date nobody has met yet", () => expect(next(family())).toEqual(["file-state", "2027-01-11", [], "2027-01-11"]));
  it("moves on when a claim is sent", () => {
    expect(next(family({ claims: { state: sent } }))[0]).toBe("call-ssa");
    expect(next(family({ claims: { state: sent, va: sent } }))).toEqual(["call-ssa", "2028-12-12", [], "2028-12-12"]);
    expect(next(family({ claims: { state: sent, va: sent, ssa: sent } }))).toEqual([undefined, undefined, [], null]);
  });
  it("moves on when a fund has answered, even if nobody marked it as sent", () => expect(next(family({ outcomes: { state: { result: "paid", amount: 750_00, on: today } } }))[0]).toBe("call-ssa"));
  it("keeps saying so when a date was missed, and puts that family first", () => {
    expect(next(family(), "2027-01-12")).toEqual(["call-ssa", "2028-12-12", ["file-state"], "2027-01-11"]);
    expect(next(family({ claims: { state: sent } }), "2027-01-12")[2]).toEqual([]);
  });
  it("still names the claim on its last day", () => expect(next(family(), "2027-01-11")).toEqual(["file-state", "2027-01-11", [], "2027-01-11"]));
  it("the printed page leaves out what is already sent", () => {
    expect(printed(family())).toContain("Send PA 118");
    expect(printed(family({ claims: { state: sent, va: sent } }))).not.toMatch(/Send PA 118|Send the VA/);
    expect(printed(family({ claims: { state: sent, va: sent } }))).toContain("Social Security");
  });
  it("an open step is never lost between the lists", () => { const d = family({ claims: { va: sent } }), p = plan(toCase(d), today); expect(openSteps(p, d).map((s) => s.id)).toEqual(["ask-state", "file-state", "call-ssa"]); });
  it("counts days in words", () => expect(["2026-12-30", today, "2027-01-01", "2027-01-11"].map((x) => inDays(x, today))).toEqual(["was due December 30, 2026", "today", "tomorrow", "in 11 days"]));
});
