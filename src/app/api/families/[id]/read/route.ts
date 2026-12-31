import { getFamily } from "@/product/families";
import { api } from "@/server/api";
import { db } from "@/server/db";

/** Marks the family's messages as read. */
export const POST = api(({ ws, params }) => {
  const f = getFamily(ws.data, params.id);
  db().prepare("update family_message set read_at = ? where workspace_id = ? and family_id = ? and read_at is null").run(new Date().toISOString(), ws.id, f.id);
});
