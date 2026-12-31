import { changesTo, getFamily } from "@/product/families";
import { api } from "@/server/api";

export const GET = api(({ ws, params }) => ({ changes: changesTo(ws, getFamily(ws.data, params.id).id) }));
