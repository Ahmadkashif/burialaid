import type { Metadata } from "next";
import Link from "next/link";
import { FamilyList, type Row } from "@/client/app/families";
import { dollars, long, plan } from "@/engine";
import { toCase } from "@/product/doc";
import { movedDates } from "@/product/moved";
import { getHome, listFamilies, unread } from "@/product/families";
import { nextStep } from "@/product/steps";
import { stateName } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { today as dayIn } from "@/server/zone";

export const metadata: Metadata = { title: "Families" };
export default async function Page() {
  const ws = await pageWorkspace(), today = dayIn(ws);
  const home = getHome(ws.data, ws.id), news = unread(ws.id);
  const rows = listFamilies(ws.data).map((f): Row & { sort: string } => {
    const p = plan(toCase(f.doc), today);
    const { next, missed, by } = nextStep(p, f.doc, today);
    const waiting = Object.keys(f.doc.claims).length;
    return { id: f.id, name: f.name, died: long(f.died), state: stateName(f.state), closed: f.closed, left: p.bill ? `${dollars(p.left)} left to find` : "No bill yet", unread: news.get(f.id) ?? 0, sort: by ?? "9999",
      next: next?.title ?? (missed.length ? "" : waiting ? "All sent. Waiting for answers." : "Nothing to send"), by: next?.by ?? null, safe: next?.safe, moved: !!movedDates(f.rules, f.doc, p).length, missed: missed.map((m) => ({ title: m.title, by: m.by! })) };
  }).sort((a, b) => a.sort.localeCompare(b.sort));
  return (
    <>
      <div className="family-top" style={{ marginBottom: "1.5rem" }}><h1>Families</h1><Link className="button" href="/app/new">Add a family</Link></div>
      {!home.name && <div className="move plain" style={{ marginBottom: "1.5rem" }}><h2 style={{ fontSize: "1.2rem" }}>Add your funeral home&apos;s details</h2><p>Your address, tax ID and phone go on every form, so you only type them once.</p><p style={{ marginTop: ".6rem" }}><Link className="quiet" href="/app/settings#home">Add details</Link></p></div>}
      {rows.length ? <FamilyList today={today} rows={rows.map(({ sort: _, ...r }) => r)} /> : <div className="panel empty"><h2>No families yet</h2><p>Add the first one. You need a name, a state and a date of death. The rest can wait.</p><p><Link className="button" href="/app/new">Add a family</Link></p></div>}
    </>
  );
}
