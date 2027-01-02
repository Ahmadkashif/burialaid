import { expect, it } from "vitest";
import { plan } from "@/engine";
import { readDoc, toCase } from "@/product/doc";
import { getFamily } from "@/product/families";
import { movedDates, RULES } from "@/product/moved";
import { scoped } from "@/server/scoped";
import { db } from "@/server/db";
import { signUp } from "./helpers";

it("a family saved before a rule changed still opens, and says which date moved", async () => {
  const me = await signUp(), { family } = await me.ok("POST", "/api/families", { first: "Ada", last: "Moss", died: "2026-12-08", state: "WI" });
  const says = () => { const f = getFamily(scoped(me.ws), family.id); return movedDates(f.rules, f.doc, plan(toCase(f.doc), "2026-12-20")); };
  expect(family.rules).toBe(RULES);
  expect(says()).toEqual([]);

  db().prepare("update family set rules = 1 where id = ?").run(family.id);
  expect(says()).toEqual([expect.stringContaining("It was December 31, 2027. It is now December 8, 2027 to be safe")]);
  // Saving it again does not hide that, sending the claim does.
  const saved = (await me.ok("PUT", `/api/families/${family.id}`, { version: family.version, doc: { ...family.doc, notes: "Called" } })).family;
  expect(says()).toHaveLength(1);
  await me.ok("PUT", `/api/families/${family.id}`, { version: saved.version, doc: { ...saved.doc, claims: { state: { sent: "2026-12-19", how: "" } } } });
  expect(says()).toEqual([]);
});
it("says nothing about other states, or after the safe day when the date is the old one again", () => {
  const d = (x: object) => readDoc({ first: "A", last: "B", died: "2026-12-08", state: "WI", enrolled: "ssi", ...x });
  expect(movedDates(1, d({ state: "CO", enrolled: "oap" }), plan(toCase(d({ state: "CO", enrolled: "oap" })), "2026-12-20"))).toEqual([]);
  expect(movedDates(1, d({}), plan(toCase(d({})), "2027-12-10"))).toEqual([]);
});
it("says that Indiana's amounts changed, but not for a death in the year when the old ones were right", () => {
  const says = (died: string, rules = 1) => { const d = readDoc({ first: "A", last: "B", died, state: "IN", enrolled: "a" }); return movedDates(rules, d, plan(toCase(d), died)); };
  expect(says("2026-12-08")).toEqual([expect.stringContaining("For a death on December 8, 2026 it is $2,800 and $1,300")]);
  expect([says("2024-03-01"), says("2026-12-08", RULES)]).toEqual([[], []]);
});
