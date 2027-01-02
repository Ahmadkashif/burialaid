"use client";
import { useState } from "react";
import { type Case, dollars, type Fund, lineKinds, long, payers, type Plan, providers, sourceOf, until } from "@/engine";
import { type Doc, newId } from "@/product/doc";
import { kindName, payerName, providerName, readPasted, stateName, towardName, usualProvider } from "@/product/words";
import { Edge } from "../edge";
import { Money, Pick, Text } from "../fields";
import type { Change } from "./save";

const kinds = lineKinds.map((k) => [k, kindName[k]] as const), who = providers.map((p) => [p, providerName[p]] as const);
const from = payers.map((p) => [p, payerName[p]] as const), toward = (["funeral", "cemetery", "extras"] as const).map((t) => [t, towardName[t]] as const);

export function Source({ id }: { id?: string }) {
  const s = id ? sourceOf(id) : null;
  return s ? <span className="src">Source: <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>, {s.cite}, {s.dated}. Read {long(s.read)}.</span> : null;
}

function Bill({ d, change }: { d: Doc; change: Change }) {
  const [paste, setPaste] = useState<string | null>(null), [said, setSaid] = useState("");
  const put = (id: string, x: Partial<Doc["lines"][number]>) => change((o) => ({ ...o, lines: o.lines.map((l) => (l.id === id ? { ...l, ...x } : l)) }));
  const add = () => change((o) => ({ ...o, lines: [...o.lines, { id: newId(), kind: "other", provider: "funeral", amount: 0 }] }));
  const found = paste ? readPasted(paste) : [];
  return (
    <section className="panel" aria-labelledby="bill"><h2 id="bill">The bill</h2>
      <p className="small soft">Enter full prices, before any discount or payment.</p>
      <div>{d.lines.map((l, i) => { const name = l.label || kindName[l.kind]; return (
        <div className="line-edit" key={l.id}>
          <Pick hideLabel label={`Line ${i + 1}, what it is for`} value={l.kind} options={kinds} onChange={(kind) => put(l.id, { kind, provider: usualProvider(kind) })} />
          <Pick hideLabel label={`Line ${i + 1}, who provides it`} value={l.provider} options={who} onChange={(provider) => put(l.id, { provider })} />
          <Money hideLabel label={`Line ${i + 1}, ${name}, dollars`} value={l.amount} onChange={(amount) => put(l.id, { amount })} />
          <button type="button" className="x" aria-label={`Take off ${name}`} onClick={() => change((o) => ({ ...o, lines: o.lines.filter((x) => x.id !== l.id) }))}>×</button>
          {(l.kind === "other" || l.label) && <span className="wide"><Text hideLabel label={`Line ${i + 1}, description`} placeholder="Description" value={l.label ?? ""} onChange={(label) => put(l.id, { label: label || undefined })} /></span>}
          {d.state === "WI" && l.provider !== "cemetery" && ["vault", "opening", "marker"].includes(l.kind) && <label className="wide"><input type="checkbox" checked={!!l.required} onChange={(e) => put(l.id, { required: e.target.checked || undefined })} />The cemetery requires this but can&apos;t provide it</label>}
        </div>); })}</div>
      {!d.lines.length && <p>No charges yet. Add them one at a time, or paste them from a spreadsheet.</p>}
      <div className="row"><button type="button" className="quiet" onClick={add}>Add a charge</button><button type="button" className="linklike" aria-expanded={paste !== null} onClick={() => setPaste(paste === null ? "" : null)}>Paste a bill</button></div>
      {paste !== null && <div className="field"><label htmlFor="paste">One charge on each line, with its price at the end</label>
        <textarea id="paste" value={paste} placeholder={"Professional services  1850\nOak casket  $1,295.00\nOpening the grave, 700"} onChange={(e) => setPaste(e.target.value)} />
        <div className="row"><button type="button" className="quiet" disabled={!found.length} onClick={() => { change((o) => ({ ...o, lines: [...o.lines, ...found.map((f) => ({ id: newId(), kind: f.kind, provider: usualProvider(f.kind), amount: f.amount, label: f.label }))].slice(0, 80) })); setSaid(`Added ${found.length}. Check what each one is for and who provides it.`); setPaste(null); }}>{found.length ? `Add ${found.length} charge${found.length > 1 ? "s" : ""}, ${dollars(found.reduce((n, f) => n + f.amount, 0))}` : "Add charges"}</button></div></div>}
      <p role="status">{said}</p>
      <p className="bill-row"><b>Total</b><b>{dollars(d.lines.reduce((n, l) => n + l.amount, 0))}</b></p>
    </section>
  );
}

function Payments({ d, change }: { d: Doc; change: Change }) {
  const put = (id: string, x: Partial<Doc["payments"][number]>) => change((o) => ({ ...o, payments: o.payments.map((l) => (l.id === id ? { ...l, ...x } : l)) }));
  return (
    <section className="panel" aria-labelledby="paid"><h2 id="paid">Already paid or promised</h2>
      <p className="small soft">Leave out VA, Social Security and state money. The plan adds those.</p>
      <div>{d.payments.map((p, i) => <div className="line-edit" key={p.id}>
        <Pick hideLabel label={`Payment ${i + 1}, from`} value={p.from} options={from} onChange={(v) => put(p.id, { from: v })} />
        <Pick hideLabel label={`Payment ${i + 1}, toward`} value={p.toward} options={toward} onChange={(v) => put(p.id, { toward: v })} />
        <Money hideLabel label={`Payment ${i + 1}, dollars`} value={p.amount} onChange={(amount) => put(p.id, { amount })} />
        <button type="button" className="x" aria-label={`Take off payment ${i + 1}, ${payerName[p.from]}`} onClick={() => change((o) => ({ ...o, payments: o.payments.filter((x) => x.id !== p.id) }))}>×</button>
      </div>)}</div>
      <button type="button" className="quiet" onClick={() => change((o) => ({ ...o, payments: [...o.payments, { id: newId(), from: "family", toward: "funeral", amount: 0 }] }))}>Add a payment</button>
    </section>
  );
}

const amount = (f: Fund) => (f.status === "no" ? "Nothing" : f.status === "maybe" ? `Maybe ${dollars(f.high)}` : f.low === f.high ? dollars(f.low) : `${dollars(f.low)} to ${dollars(f.high)}`);
export function FundRow({ f }: { f: Fund }) {
  return (
    <li className={`fund ${f.status}`}>
      <h3>{f.name}{f.decided && <> <span className={`tag ${f.decided === "paid" ? "good" : "off"}`}>{f.decided === "paid" ? "Paid" : "Turned down"}</span></>}{f.estimate && !f.decided && f.status !== "no" && <> <span className="tag">Estimate</span></>}</h3><p className="amt">{amount(f)}</p>
      <details><summary>{f.status === "no" ? "Why not" : f.status === "maybe" ? "What to ask" : "Why, and who gets it"}</summary>
        {f.ask.map((a) => <p key={a}><b>{a}</b></p>)}
        {f.why.map((w) => <p key={w.text}>{w.text}<br /><Source id={w.source} /></p>)}
        {f.status !== "no" && <>
          {f.parts.length > 1 && f.parts.map((p) => <p key={p.label}>{p.label}: {dollars(p.low)}</p>)}{f.parts.map((p) => p.note && <p key={p.label + p.note}>{p.note}</p>)}
          <p>Paid to: {f.paidTo}. {f.files}</p><p>{f.deadline.date && <b>By {until(f.deadline.date, f.deadline.safe)}. </b>}{f.deadline.text}</p>{f.listed > 0 && <p className="soft">The most it pays anyone is {dollars(f.listed)}.</p>}
        </>}
      </details>
    </li>
  );
}

export function BillAndFunds({ d, c, plan: p, today, change, go }: { d: Doc; c: Case; plan: Plan; today: string; change: Change; go: (tab: string) => void }) {
  const worst = p.limits.find((l) => l.over) ?? [...p.limits].sort((a, b) => a.room / a.cap - b.room / b.cap)[0];
  const cut = p.moves.find((m) => m.id === "cut");
  const casket = worst?.over ? [...d.lines].filter((l) => l.provider !== "cemetery" && l.amount > worst.over).sort((a, b) => Number(b.kind === "casket") - Number(a.kind === "casket") || b.amount - a.amount)[0] : undefined;
  return (
    <div className="plan-grid">
      <div><Bill d={d} change={change} /><Payments d={d} change={change} /></div>
      <div>
        <section className="panel" aria-labelledby="left"><h2 id="left">Left for the family to find</h2>
          <p className="sum" data-left>{dollars(p.left)}</p>
          <p>{p.bill ? <>The bill is {dollars(p.bill)}. {p.paid + p.discount > 0 && <>{dollars(p.paid + p.discount)} is paid or taken off. </>}Funds should pay {dollars(p.helpLow)}.</> : "Add the bill to see this. The funds below show the most each could pay."}{p.possible > 0 && <> Another {dollars(p.possible)} depends on the open questions.</>}</p>
          {worst && d.lines.length > 0 && <Edge c={c} limit={worst} today={today} who={stateName(d.state)}>{worst.sum}. Slide to try another size of bill. Nothing is saved.</Edge>}
        </section>
        {(p.moves.length > 0 || p.warnings.length > 0) && <section aria-labelledby="advice"><h2 id="advice" style={{ marginBottom: ".75rem" }}>Before anyone signs or pays</h2>
          {p.moves.map((m) => <div className={`move${["cut", "near", "vault"].includes(m.id) ? "" : " plain"}`} key={m.id + m.title}><h3>{m.title}</h3><p>{m.text}</p>
            {m === cut && casket && worst && <div className="row"><button type="button" className="quiet" onClick={() => change((o) => ({ ...o, lines: o.lines.map((l) => (l.id === casket.id ? { ...l, amount: l.amount - worst.over } : l)) }))}>Bring &ldquo;{casket.label || kindName[casket.kind]}&rdquo; down to {dollars(casket.amount - worst.over)}</button></div>}
            <Source id={m.source} /></div>)}
          {p.warnings.map((w) => <div className="move plain" key={w.text}><p>{w.text}</p><Source id={w.source} /></div>)}
        </section>}
        <section className="panel" aria-labelledby="funds"><h2 id="funds">What each fund should pay</h2>
          {!p.covered && <p>We don&apos;t cover {stateName(d.state)}&apos;s own burial help. Ask the county office.</p>}
          <ul>{p.funds.map((f) => <FundRow key={f.id} f={f} />)}</ul>
          <p className="small soft">These are estimates. Each agency makes its own decision. {p.helpHigh > p.helpLow && "Where official sources disagree we count the smaller figure and claim the larger."}</p>
          <button type="button" className="button" onClick={() => go("print")}>Print the claims</button>
        </section>
      </div>
      {p.bill > 0 && <a className="left-strip" href="#left"><span>Left to find <b>{dollars(p.left)}</b></span>{!!worst?.over && <em>{dollars(worst.over)} over the limit</em>}</a>}
    </div>
  );
}
