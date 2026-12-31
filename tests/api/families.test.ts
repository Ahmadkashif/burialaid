import { expect, test } from "vitest";
import { db } from "@/server/db";
import { join, pdf, signUp, upload } from "./helpers";
import { walter } from "./isolation-cases";

const start = async () => { const p = await signUp(); return { p, family: (await p.ok("POST", "/api/families", walter)).family }; };

test("a change is saved, named in the history, and undone one step at a time", async () => {
  const { p, family } = await start(), url = `/api/families/${family.id}`;
  const line = (amount: number) => [{ id: "a", kind: "casket", provider: "funeral", amount }];
  const two = (await p.ok("PUT", url, { version: 1, doc: { ...family.doc, lines: line(1000_00) } })).family;
  const three = (await p.ok("PUT", url, { version: two.version, doc: { ...two.doc, lines: line(900_00) } })).family;
  const { changes } = await p.ok("GET", `${url}/changes`);
  expect(changes).toHaveLength(2);
  expect(changes[0]).toMatchObject({ user_name: p.email.split("@")[0], what: expect.stringContaining("$900") });
  const back = (await p.ok("POST", `${url}/undo`, { version: three.version })).family;
  expect(back.doc.lines[0].amount).toBe(1000_00);
  const first = (await p.ok("POST", `${url}/undo`, { version: back.version })).family;
  expect(first.doc.lines).toEqual([]);
  expect((await p.post(`${url}/undo`, { version: first.version })).status).toBe(400);
});

test("two people changing one family can't overwrite each other", async () => {
  const { p, family } = await start(), other = await join(p), url = `/api/families/${family.id}`;
  await other.ok("PUT", url, { version: 1, doc: { ...family.doc, city: "Theirs" } });
  const res = await p.call("PUT", url, { version: 1, doc: { ...family.doc, city: "Mine" } });
  expect([res.status, (await res.json()).code]).toEqual([409, "stale"]);
  expect((await p.ok("GET", url)).family.doc.city).toBe("Theirs");
});

test("private numbers are printed and never kept", async () => {
  const { p, family } = await start(), url = `/api/families/${family.id}`;
  const seen: string[] = [], log = console.error; console.error = (...x) => { seen.push(x.join(" ")); };
  for (const what of ["state", "va"]) {
    const res = await p.post(`${url}/print`, { what, numbers: { ssn: "987-65-4321", nextSsn: "987654322", benefitNo: "5550001112", bank: "Sample Bank", routing: "999999992", account: "777666555" } });
    expect([res.status, res.headers.get("content-type")]).toEqual([200, "application/pdf"]);
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
  }
  console.error = log;
  const tables = (db().prepare("select name from sqlite_master where type = 'table'").all() as { name: string }[]).map((t) => JSON.stringify(db().prepare(`select * from "${t.name}"`).all())).join();
  expect(tables + seen.join()).not.toMatch(/987-?65-?432|5550001112|999999992|777666555/);
  expect((await p.post(`${url}/print`, { what: "va", numbers: { ssn: "12345" } })).status).toBe(400);
});

test("only this workspace's papers can be attached, and they go with the family", async () => {
  const { p, family } = await start(), other = await signUp(), url = `/api/families/${family.id}`;
  const mine = (await p.ok("POST", "/api/files", upload("dc.pdf", pdf))).file.id, theirs = (await other.ok("POST", "/api/files", upload("x.pdf", pdf))).file.id;
  expect((await p.call("PUT", url, { version: 1, doc: { ...family.doc, papers: [{ name: "Death certificate", file: theirs }] } })).status).toBe(400);
  await p.ok("PUT", url, { version: 1, doc: { ...family.doc, papers: [{ name: "Death certificate", file: mine }] } });
  await p.ok("DELETE", url);
  expect([(await p.get(url)).status, (await p.get(`/api/files/${mine}`)).status, (await other.get(`/api/files/${theirs}`)).status]).toEqual([404, 404, 200]);
});

test("closing keeps everything", async () => {
  const { p, family } = await start(), url = `/api/families/${family.id}`;
  await p.ok("PATCH", url, { closed: true });
  expect((await p.ok("GET", url)).family).toMatchObject({ closed: true, doc: family.doc });
});

test("the contact form checks what it is given and keeps the message", async () => {
  const p = await signUp();
  expect((await p.post("/api/contact", { name: "A", email: "nope", text: "Hi" })).status).toBe(400);
  await p.ok("POST", "/api/contact", { name: "A", email: "a@example.com", text: "Do you cover Ohio?" });
  expect(db().prepare("select body from outbox order by id desc").get()).toEqual({ body: expect.stringContaining("Do you cover Ohio?") });
});
