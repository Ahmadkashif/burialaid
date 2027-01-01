import { blank, Doc, fullName, NewFamily } from "@/product/doc";
import { addFamily, assertPast, listFamilies } from "@/product/families";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ families: listFamilies(ws.data) }));

export const POST = api(async ({ ws, body }) => {
  const doc = Doc.parse({ ...blank, ...(await body(NewFamily)) });
  assertPast(ws, doc.died);
  assertRoom(ws.id, "families");
  const family = addFamily(ws.data, doc);
  ws.record("family.added", fullName(doc));
  return { family };
});
