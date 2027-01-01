import { changesTo, getFamily } from "@/product/families";
import { api } from "@/server/api";
import { dayOf } from "@/server/zone";
import { timeOf } from "@/product/clock";
import { long } from "@/engine";

export const GET = api(({ ws, params }) => {
  const when = (at: string) => `${long(dayOf(ws, at))}, ${timeOf(ws, at)}`;
  return { changes: changesTo(ws, getFamily(ws.data, params.id).id).map((c) => ({ ...c, when: when(c.created_at), made: c.made_by && c.made_at && `${c.made_by}, ${when(c.made_at)}` })) };
});
