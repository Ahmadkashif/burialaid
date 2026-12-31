import { expect, test } from "vitest";
import { join, pdf, signUp, upload } from "./helpers";
import { walter } from "./isolation-cases";

test("a member can't delete a scan that a family holds, or one that Undo would bring back", async () => {
  const o = await signUp(), m = await join(o), { family } = await o.ok("POST", "/api/families", walter), url = `/api/families/${family.id}`;
  const scan = (await o.ok("POST", "/api/files", upload("death-certificate.pdf", pdf))).file.id as string;
  const blocked = async () => { expect((await m.call("DELETE", `/api/files/${scan}`)).status).toBe(409); expect((await o.get(`/api/files/${scan}`)).status).toBe(200); };
  const held = (await o.ok("PUT", url, { version: 1, doc: { ...family.doc, papers: [{ name: "Death certificate", file: scan }] } })).family;
  await blocked();
  const off = (await o.ok("PUT", url, { version: held.version, doc: { ...held.doc, papers: [] } })).family;
  await blocked();
  expect((await o.ok("POST", `${url}/undo`, { version: off.version })).family.doc.papers[0].file).toBe(scan);
  await o.ok("DELETE", url);
  expect((await o.get(`/api/files/${scan}`)).status).toBe(404);
});
