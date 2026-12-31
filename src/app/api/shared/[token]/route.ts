import { z } from "zod";
import type { FamilyRow } from "@/product/families";
import { visitor } from "@/server/api";
import { Oops } from "@/server/errors";
import { scoped } from "@/server/scoped";

const Message = z.object({ text: z.string().trim().min(1, "Write your message first").max(2000, "Please keep it under 2,000 characters") });

/** A family writes to the funeral home from their private page. It changes nothing else. */
export const POST = visitor<FamilyRow>("family", async ({ visit, body }) => {
  const { text } = await body(Message);
  const data = scoped(visit.workspaceId);
  if (data.list("family_message", { where: { family_id: visit.row.id }, limit: 100 }).length >= 100) throw new Oops(429, "This page has reached its limit of messages. Please call the funeral home.");
  data.insert("family_message", { family_id: visit.row.id, text });
  visit.record("The family", "family.wrote", visit.row.name);
});
