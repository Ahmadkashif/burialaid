import type { ReactElement, ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import FamilyPage from "@/app/app/families/[id]/page";
import NewPage from "@/app/app/new/page";
import ListPage from "@/app/app/page";
import SharedPage from "@/app/s/[token]/page";
import * as engine from "@/engine";
import { readDoc, toCase } from "@/product/doc";
import * as paper from "@/product/print";
import { seedSample } from "@/product/seed";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { type Person, signUp } from "./helpers";
import { walter } from "./isolation-cases";

const now = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => now.headers }));
vi.mock("@/engine", async (real) => { const all = await real<typeof import("@/engine")>(); return { ...all, plan: vi.fn(all.plan) }; });
vi.mock("@/product/print", async (real) => { const all = await real<typeof import("@/product/print")>(); return { ...all, print: vi.fn(all.print) }; });

afterEach(() => { vi.useRealTimers(); });
const at = (moment: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(moment) });
const as = (p: Person) => { now.headers = new Headers({ "x-forwarded-for": p.address, cookie: [...p.cookies].map(([k, v]) => `${k}=${v}`).join("; ") }); };
/** The `today` that a page gives to one of its parts. */
function given(node: ReactNode): string | undefined {
  if (Array.isArray(node)) return node.map(given).find(Boolean);
  const props = (node as ReactElement<{ today?: string; children?: ReactNode }> | null)?.props;
  return props && typeof props === "object" ? props.today ?? given(props.children) : undefined;
}
const params = <T extends object>(x: T) => ({ params: Promise.resolve(x), searchParams: Promise.resolve({}) }) as never;

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-08"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-08"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15", "2027-01-09"]])("%s: pages, prints and the family's link go by the day there", async (zone, moment, day, sixAgo) => {
  at(moment);
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone }); as(p);
  const { family } = await p.ok("POST", "/api/families", walter);
  expect(given(await ListPage())).toBe(day);
  expect(given(await NewPage())).toBe(day);
  expect(given({ props: { children: await FamilyPage(params({ id: family.id })) } } as never)).toBe(day);

  // A day sent by the browser is not used.
  expect((await p.post(`/api/families/${family.id}/print`, { what: "family", today: "2030-01-01" })).status).toBe(200);
  expect(vi.mocked(paper.print).mock.lastCall![3]).toBe(day);

  const { link } = await p.ok("POST", "/api/shares", { kind: "family", id: family.id, do: "make" });
  now.headers = new Headers({ "x-forwarded-for": "10.8.8.8", "x-time-zone": "Pacific/Kiritimati" });
  await SharedPage(params({ token: link.url.split("/").at(-1) }));
  expect(vi.mocked(engine.plan).mock.lastCall![1]).toBe(day);

  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(day);
  seedSample({ id: p.ws, data: scoped(p.ws) });
  expect(db().prepare("select died from family where workspace_id = ? and name = 'Walter James Brandt'").get(p.ws)).toEqual({ died: sixAgo });
});

test("a claim can be sent on its last day until midnight there", async () => {
  // Wisconsin's manual takes a claim until the end of the 12th month. On the last evening it is already the next day in UTC.
  const { deadline } = engine.plan(toCase(readDoc({ ...walter, enrolled: "ssi" })), "2026-11-20").funds.find((f) => f.id === "state")!;
  const next = engine.addDays(deadline.last!, 1);
  at(`${next}T02:00:00Z`);
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone: "America/Chicago" }); as(p);
  const { family } = await p.ok("POST", "/api/families", walter);
  await p.ok("PUT", `/api/families/${family.id}`, { version: 1, doc: { ...family.doc, enrolled: "ssi" } });
  await ListPage();
  expect(vi.mocked(engine.plan).mock.results.at(-1)!.value.funds.find((f: { id: string }) => f.id === "state").deadline).toMatchObject({ date: deadline.last, past: false });
  at(`${next}T07:00:00Z`);
  await ListPage();
  expect(vi.mocked(engine.plan).mock.results.at(-1)!.value.funds.find((f: { id: string }) => f.id === "state").deadline.past).toBe(true);
});

test("a change and a message show the time there, and a new zone moves no saved day", async () => {
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone: "America/Chicago" }); as(p);
  const { family } = await p.ok("POST", "/api/families", walter), url = `/api/families/${family.id}`;
  await p.ok("PUT", url, { version: 1, doc: { ...family.doc, claims: { state: { sent: "2027-01-14", how: "Fax" } } } });
  const when = async () => (await p.ok("GET", `${url}/changes`)).changes[0].when, saved = () => db().prepare("select * from family where workspace_id = ?").all(p.ws), before = saved();
  db().prepare("update family_before set created_at = '2027-01-15T01:05:00.000Z' where workspace_id = ?").run(p.ws);
  db().prepare("insert into family_message (id, workspace_id, family_id, text, created_at) values ('m1', ?, ?, 'Thank you', '2027-01-15T01:05:00.000Z')").run(p.ws, family.id);
  const message = async () => (await FamilyPage(params({ id: family.id }))).props.messages[0].day;
  expect(await when()).toMatch(/^January 14, 2027, 7:05\sPM CST$/); expect(await message()).toBe("2027-01-14");
  for (const zone of ["Pacific/Honolulu", "Asia/Tokyo"]) { await p.ok("PUT", "/api/workspace/zone", { zone }); expect(saved()).toEqual(before); }
  expect(await when()).toMatch(/^January 15, 2027, 10:05\sAM /); expect(await message()).toBe("2027-01-15");
});
