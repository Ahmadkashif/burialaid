"use client";
import { type KeyboardEvent, useEffect, useMemo, useState } from "react";
import { long, plan as makePlan } from "@/engine";
import { fullName, type Home, toCase } from "@/product/doc";
import type { Family, Message } from "@/product/families";
import { movedDates } from "@/product/moved";
import { inDays, nextStep } from "@/product/steps";
import { stateName } from "@/product/words";
import { Do, type ShareInfo, ShareLink } from "../account-forms";
import { send } from "../send";
import { BillAndFunds } from "./bill";
import { Details } from "./details";
import { Print } from "./print";
import { Questions } from "./questions";
import { useFamily } from "./save";

const tabs = [["questions", "Questions"], ["bill", "Bill and funds"], ["details", "Details"], ["print", "Print and send"], ["family", "For the family"], ["changes", "Changes"]] as const;
type Tab = (typeof tabs)[number][0];
type Item = { id: string; what: string; user_name: string; when: string; /** Who made a change that Undo took back, and when. */ made: string | null };

export function FamilyScreen({ family, home, today, link, messages, start, ask }: { family: Family; home: Home; today: string; link: ShareInfo; messages: (Message & { day: string })[]; start: Tab; /** Who can delete a finished family, or null for an owner. */ ask: string | null }) {
  const f = useFamily(family), [tab, setTab] = useState<Tab>(start), [changes, setChanges] = useState<Item[] | null>(null), [read, setRead] = useState(false);
  const c = useMemo(() => toCase(f.doc), [f.doc]), plan = useMemo(() => makePlan(c, today), [c, today]);
  const go = (t: string) => { setTab(t as Tab); window.history.replaceState(null, "", `?tab=${t}`); document.getElementById("tab-panel")?.focus(); window.scrollTo({ top: 0 }); };
  const keys = (e: KeyboardEvent) => { const i = tabs.findIndex(([t]) => t === tab), n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null; if (n === null) return; e.preventDefault(); const t = tabs[(n + tabs.length) % tabs.length][0]; setTab(t); document.getElementById(`tab-${t}`)?.focus(); };
  useEffect(() => { if (tab !== "changes") return; let off = false; void (async () => { await f.flush(); const out = await send<{ changes: Item[] }>(`/api/families/${family.id}/changes`, undefined, "GET").catch(() => null); if (!off && out) setChanges(out.changes); })(); return () => { off = true; }; }, [tab, family.id, f.flush, f.doc]);
  const { next, missed } = nextStep(plan, f.doc, today);
  const moved = movedDates(family.rules, f.doc, plan);
  const keep = ask && f.finished ? `${f.finished === "sent" ? "A claim for this family was marked as sent." : "This family was closed once."} ${ask}` : null;
  const fresh = read ? 0 : messages.filter((m) => !m.read_at).length;
  return (
    <>
      <div className="family-top">
        <div><h1>{fullName(f.doc)}</h1><p className="soft">Died {long(f.doc.died)}, {stateName(f.doc.state)}.{next && <> Next: {next.title}{next.by && <>, {inDays(next.by, today)}</>}.</>}</p>{missed.map((s) => <p key={s.id}><span className="tag edge">{s.title}: {inDays(s.by!, today)}</span></p>)}{moved.map((m) => <p key={m}><span className="tag edge">Changed</span> {m}</p>)}</div>
        <div className="row"><span role="status">{f.state === "saving" ? "Saving" : f.state === "saved" ? "Saved" : ""}</span>{!family.closed && <button type="button" className="quiet" onClick={f.undo}>Undo</button>}</div>
      </div>
      {f.error && <p role="alert">{f.error} {f.state === "error" && <button type="button" className="linklike" onClick={() => void f.flush()}>Try saving again</button>}</p>}
      <div className="tabs" role="tablist" aria-label="This family" onKeyDown={keys}>{tabs.map(([t, name]) => <button key={t} id={`tab-${t}`} role="tab" type="button" aria-selected={tab === t} aria-controls="tab-panel" tabIndex={tab === t ? 0 : -1} onClick={() => go(t)}>{name}{t === "family" && fresh > 0 && ` (${fresh} new)`}</button>)}</div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={-1} style={{ outline: "none" }}>
        {tab === "questions" && <Questions d={f.doc} today={today} change={f.change} next={() => go("bill")} />}
        {tab === "bill" && <BillAndFunds d={f.doc} c={c} plan={plan} today={today} change={f.change} go={go} />}
        {tab === "details" && <Details d={f.doc} change={f.change} />}
        {tab === "print" && <Print id={family.id} d={f.doc} home={home} plan={plan} today={today} change={f.change} flush={f.flush} go={go} />}
        {tab === "family" && <div className="stack" style={{ maxWidth: "46rem" }}>
          <section className="panel"><h2>A private page for the family</h2><p>It shows what each fund may pay, what happens next and which papers to bring. They can write back to you there. It never shows your notes, a Social Security number or an address.</p><ShareLink kind="family" id={family.id} link={link} /><p className="small soft">Anyone with the link can open it. Send it only to the family.</p></section>
          <section className="panel"><h2>Messages from the family</h2>{messages.length === 0 && <p>None yet.</p>}<ul className="changes">{messages.map((m) => <li key={m.id}><p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{m.text}</p><small className="soft">{long(m.day)}</small></li>)}</ul>{fresh > 0 && <button type="button" className="quiet" onClick={async () => { await send(`/api/families/${family.id}/read`); setRead(true); }}>Mark as read</button>}</section>
        </div>}
        {tab === "changes" && <div style={{ maxWidth: "46rem" }}><p>Every change to this family. {family.closed ? "This family is closed. Open it again to undo one." : "\u201cUndo\u201d at the top takes back the newest one, then the one before it."}</p><ul className="changes">{changes?.map((h) => <li key={h.id}><p style={{ overflowWrap: "anywhere" }}>{h.made && "Undone: "}{h.what}</p><small className="soft">{h.user_name}, {h.when}{h.made && `. The change was made by ${h.made}`}</small></li>)}</ul>{changes?.length === 0 && <p style={{ marginTop: "1rem" }}>No changes yet.</p>}
          <section className="panel" style={{ marginTop: "2rem" }}><h2>Finished with this family?</h2><p>Close it to move it off your list. Nothing is lost.</p><div className="row"><Do path={`/api/families/${family.id}`} method="PATCH" body={{ closed: !family.closed }} then="/app">{family.closed ? "Open it again" : "Close this family"}</Do>{!keep && <Do path={`/api/families/${family.id}`} method="DELETE" confirm={`Delete ${fullName(f.doc)}, with the bill, claims and scans? This can't be undone.`} then="/app">Delete</Do>}</div>{keep && <p>{keep}</p>}</section></div>}
      </div>
    </>
  );
}
