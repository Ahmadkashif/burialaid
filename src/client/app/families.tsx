"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { long } from "@/engine";
import { inDays } from "@/product/steps";
import { localDay } from "../family";
export type Row = { id: string; name: string; died: string; state: string; closed: boolean; left: string; next: string; by: string | null; missed: { title: string; by: string }[]; unread: number };
export function FamilyList({ rows, today: first }: { rows: Row[]; today: string }) {
  const [find, setFind] = useState(""), [closed, setClosed] = useState(false), id = useId(), [today, setToday] = useState(first);
  useEffect(() => setToday(localDay()), []);
  const soon = (by: string) => Date.parse(by) - Date.parse(today) < 14 * 86400_000;
  const shown = rows.filter((r) => r.closed === closed && r.name.toLowerCase().includes(find.trim().toLowerCase())), n = rows.filter((r) => r.closed).length;
  return (
    <>
      {(rows.length > 5 || n > 0) && <div className="row" style={{ marginBottom: "1rem" }}><span className="row"><label htmlFor={id}>Find a name</label><input id={id} type="search" value={find} onChange={(e) => setFind(e.target.value)} style={{ width: "14rem" }} /></span>{n > 0 && <button type="button" className="linklike" aria-pressed={closed} onClick={() => setClosed(!closed)}>{closed ? "Show open families" : `Show ${n} closed`}</button>}</div>}
      <ul className="families">{shown.map((r) => (
        <li key={r.id}><div><Link href={`/app/families/${r.id}`}>{r.name}</Link><p className="small soft">Died {r.died}, {r.state}</p></div>
          <div>{r.missed.map((m) => <p key={m.title}>{m.title}<br /><span className="tag edge">Missed, {inDays(m.by, today)}</span></p>)}{r.next && <p>{r.next}</p>}{r.by && <span className={`tag ${soon(r.by) ? "edge" : ""}`}>{long(r.by)}, {inDays(r.by, today)}</span>}</div>
          <div className="amount"><p>{r.left}</p>{r.unread > 0 && <Link className="tag good" style={{ font: "inherit", fontSize: ".9rem", fontWeight: 600 }} href={`/app/families/${r.id}?tab=family`}>{r.unread} new message{r.unread > 1 && "s"}</Link>}</div></li>))}
        {!shown.length && <li><p>{find ? "No family with that name." : closed ? "No closed families." : "Every family is closed."}</p></li>}</ul>
    </>
  );
}
