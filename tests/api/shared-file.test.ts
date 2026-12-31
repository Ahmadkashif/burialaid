import { expect, test } from "vitest";
import { type Person, pdf, signUp, upload } from "./helpers";
import { walter } from "./isolation-cases";

async function two(o: Person) {
  const scan = (await o.ok("POST", "/api/files", upload("death-certificate.pdf", pdf))).file.id as string;
  const make = async () => {
    const { family } = await o.ok("POST", "/api/families", walter);
    return (await o.ok("PUT", `/api/families/${family.id}`, { version: 1, doc: { ...family.doc, papers: [{ name: "Death certificate", file: scan }] } })).family;
  };
  return { first: await make(), second: await make(), opens: async () => (await o.get(`/api/files/${scan}`)).status, scan };
}

test("a scan that two families share stays until the last of them is deleted", async () => {
  const o = await signUp(), { first, second, opens } = await two(o);
  await o.ok("DELETE", `/api/families/${second.id}`);
  expect(await opens()).toBe(200);
  await o.ok("DELETE", `/api/families/${first.id}`);
  expect(await opens()).toBe(404);
});

test("Undo still finds a scan after another family that held it is deleted", async () => {
  const o = await signUp(), { first, second, opens, scan } = await two(o), url = `/api/families/${first.id}`;
  const off = (await o.ok("PUT", url, { version: first.version, doc: { ...first.doc, papers: [] } })).family;
  await o.ok("DELETE", `/api/families/${second.id}`);
  expect((await o.ok("POST", `${url}/undo`, { version: off.version })).family.doc.papers[0].file).toBe(scan);
  expect(await opens()).toBe(200);
});
