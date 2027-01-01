import { z } from "zod";
import { Doc } from "@/product/doc";
import { getFamily, saveFamily, why } from "@/product/families";
import { assertCanDelete } from "@/product/finished";
import { api } from "@/server/api";
import { deleteFile, fileInUse } from "@/server/files";
import { Oops } from "@/server/errors";

const Change = z.object({ version: z.number().int(), doc: Doc });

export const GET = api(({ ws, params }) => ({ family: getFamily(ws.data, params.id) }));

export const PUT = api(async ({ ws, params, body }) => {
  const { version, doc } = await body(Change);
  const had = getFamily(ws.data, params.id).doc.papers.map((p) => p.file);
  // An attached file must be one of this workspace's own.
  for (const p of doc.papers) if (p.file && !had.includes(p.file) && !ws.data.find("file", p.file)) throw new Oops(400, "That file was not found. Upload it again.");
  return { family: saveFamily(ws, params.id, version, doc) };
});

export const PATCH = api(async ({ ws, params, body }) => {
  const { closed } = await body(z.object({ closed: z.boolean() }));
  const f = getFamily(ws.data, params.id);
  ws.data.update("family", f.id, { closed });
  ws.record(closed ? "family.closed" : "family.reopened", f.name);
});

export const DELETE = api(({ ws, params }) => {
  const f = getFamily(ws.data, params.id);
  assertCanDelete(ws, f, why(f));
  ws.data.remove("family", f.id);
  // Another record, or its Undo history, may hold the same scan.
  for (const p of f.doc.papers) if (p.file && ws.data.find("file", p.file) && !fileInUse(ws.id, p.file)) deleteFile(ws.id, p.file);
  ws.record("family.deleted", f.name);
});
