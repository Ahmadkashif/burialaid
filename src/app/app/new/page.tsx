import type { Metadata } from "next";
import { NewFamilyForm } from "@/client/app/new-family";
import { usStates } from "@/product/words";
import { getHome } from "@/product/families";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a family" };
export default async function Page() {
  const ws = await pageWorkspace(), s = getHome(ws.data, ws.id).state.trim().toUpperCase();
  return <div className="narrow" style={{ padding: 0 }}><h1>Add a family</h1><NewFamilyForm state={usStates.some(([c]) => c === s) ? s : ""} today={new Date(Date.now() + 86400_000).toISOString().slice(0, 10)} /></div>;
}
