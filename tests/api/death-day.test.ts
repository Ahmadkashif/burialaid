import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { signUp } from "./helpers";
import { walter } from "./isolation-cases";

afterEach(() => { vi.useRealTimers(); });
const say = "The date of death can't be after today.";

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-15"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-15"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15", "2027-01-16"]])("%s: a date of death can be today there and not later", async (zone, moment, today, tomorrow) => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(moment) });
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone });
  for (const died of [tomorrow, "2100-12-31"]) { const no = await p.post("/api/families", { ...walter, died }); expect([no.status, (await no.json()).error]).toEqual([400, say]); }
  expect((await p.ok("GET", "/api/families")).families).toEqual([]);
  const { family } = await p.ok("POST", "/api/families", { ...walter, died: today }), url = `/api/families/${family.id}`;
  const no = await p.call("PUT", url, { version: 1, doc: { ...family.doc, died: tomorrow } });
  expect([no.status, (await no.json()).error]).toEqual([400, say]);
  expect((await p.ok("GET", url)).family).toMatchObject({ died: today, version: 1 });
  // The burial can still be planned ahead.
  expect((await p.ok("PUT", url, { version: 1, doc: { ...family.doc, buried: tomorrow } })).family.doc.buried).toBe(tomorrow);
});

test("a family saved earlier with a later day still opens and changes, and can't move to another later day", async () => {
  const p = await signUp(), { family } = await p.ok("POST", "/api/families", walter), url = `/api/families/${family.id}`;
  db().prepare("update family set died = '2099-01-01', doc = json_set(doc, '$.died', '2099-01-01') where id = ?").run(family.id);
  const old = (await p.ok("GET", url)).family; expect(old.doc.died).toBe("2099-01-01");
  const now = (await p.ok("PUT", url, { version: old.version, doc: { ...old.doc, city: "Sampleton" } })).family; expect(now.doc.city).toBe("Sampleton");
  expect((await p.call("PUT", url, { version: now.version, doc: { ...now.doc, died: "2098-01-01" } })).status).toBe(400);
  const right = (await p.ok("PUT", url, { version: now.version, doc: { ...now.doc, died: walter.died } })).family; expect(right.died).toBe(walter.died);
  expect((await p.ok("POST", `${url}/undo`, { version: right.version })).family.doc.died).toBe("2099-01-01");
});
