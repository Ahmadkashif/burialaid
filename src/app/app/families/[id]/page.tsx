import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FamilyScreen } from "@/client/family";
import { getFamily, getHome, messagesOf } from "@/product/families";
import { askOwner } from "@/product/finished";
import { Oops } from "@/server/errors";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { dayOf, today } from "@/server/zone";

export const metadata: Metadata = { title: "Family" };
export default async function Page({ params, searchParams }: PageProps<"/app/families/[id]">) {
  const { id } = await params, { tab } = await searchParams, ws = await pageWorkspace();
  const family = (() => { try { return getFamily(ws.data, id); } catch (e) { if (e instanceof Oops && e.status === 404) notFound(); throw e; } })();
  const start = (["questions", "bill", "details", "print", "family", "changes"] as const).find((t) => t === tab) ?? (family.doc.lines.length ? "bill" : "questions");
  return <FamilyScreen family={family} home={getHome(ws.data, ws.id)} today={today(ws)} link={getShare(ws, "family", id)} messages={messagesOf(ws.id, id).map((m) => ({ ...m, day: dayOf(ws, m.created_at) }))} start={start} ask={ws.role === "owner" ? null : askOwner(ws)} />;
}
