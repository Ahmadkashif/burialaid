"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { until } from "@/engine";
import { inDays } from "@/product/steps";
export type Row = { id: string; name: string; died: string; state: string; closed: boolean; left: string; next: string; by: string | null; safe?: boolean; /** Our rules moved a date since the family was saved. */ moved: boolean; missed: { title: string; by: string }[]; unread: number };
export function FamilyList({ rows, today }: { rows: Row[]; today: string }) {
  const [find, setFind] = useState(""), [closed, setClosed] = useState(false), id = useId();
  const soon = (by: string) => Date.parse(by) - Date.parse(today) < 14 * 86400_000;
  const shown = rows.filter((r) => r.closed === closed && r.name.toLowerCase().includes(find.trim().toLowerCase())), n = rows.filter((r) => r.closed).length;
  return (
    <>
      {(rows.length > 5 || n > 0) && <div className="row" style={{ marginBottom: "1rem" }}><span className="row"><label htmlFor={id}>Find a name</label><input id={id} type="search" value={find} onChange={(e) => setFind(e.target.value)} style={{ width: "14rem" }} /></span>{n > 0 && <button type="button" className="linklike" aria-pressed={closed} onClick={() => setClosed(!closed)}>{closed ? "Show open families" : `Show ${n} closed`}</button>}</div>}
      <ul className="families">{shown.map((r) => (
        <li key={r.id}><div><Link href={`/app/families/${r.id}`}>{r.name}</Link><p className="small soft">Died {r.died}, {r.state}</p></div>
          <div>{r.missed.map((m) => <p key={m.title}>{m.title}<br /><span className="tag edge">Missed, {inDays(m.by, today)}</span></p>)}{r.next && <p>{r.next}</p>}{r.by && <span className={`tag ${soon(r.by) ? "edge" : ""}`}>{until(r.by, r.safe)}, {inDays(r.by, today)}</span>}{r.moved && <p className="small">{r.state === "Wisconsin" ? "This date has changed" : "These figures have changed"}</p>}</div>
          <div className="amount"><p>{r.left}</p>{r.unread > 0 && <Link className="tag good" style={{ font: "inherit", fontSize: ".9rem", fontWeight: 600 }} href={`/app/families/${r.id}?tab=family`}>{r.unread} new message{r.unread > 1 && "s"}</Link>}</div></li>))}
        {!shown.length && <li><p>{find ? "No family with that name." : closed ? "No closed families." : "Every family is closed."}</p></li>}</ul>
    </>
  );
}
