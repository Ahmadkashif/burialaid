import { Home } from "@/product/doc";
import { getHome, saveHome } from "@/product/families";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ home: getHome(ws.data, ws.id) }));
export const PUT = api(async ({ ws, body }) => {
  const old = getHome(ws.data, ws.id), home = await body(Home);
  saveHome(ws, home);
  ws.record("home.changed", home.name || "Funeral home details", old, home);
  return { home };
});
