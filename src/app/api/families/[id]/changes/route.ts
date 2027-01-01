import { changesTo, getFamily } from "@/product/families";
import { api } from "@/server/api";
import { dayOf } from "@/server/zone";
import { timeOf } from "@/product/clock";
import { long } from "@/engine";

export const GET = api(({ ws, params }) => ({ changes: changesTo(ws, getFamily(ws.data, params.id).id).map((c) => ({ ...c, when: `${long(dayOf(ws, c.created_at))}, ${timeOf(ws, c.created_at)}` })) }));
