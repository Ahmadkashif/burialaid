"use client";
import { useRef, useState } from "react";
import { type FundId, long, type Plan, until } from "@/engine";
import { claimOf, type Doc, type Home } from "@/product/doc";
import { type FormInfo, formsFor, type PrintId, type Private, privateName as asks } from "@/product/forms";
import { isDone } from "@/product/steps";
import { fundShort } from "@/product/words";
import { Money } from "../fields";
import { send } from "../send";
import type { Change } from "./save";

type Props = { id: string; d: Doc; home: Home; plan: Plan; today: string; change: Change; flush: () => Promise<boolean>; go: (tab: string) => void };

export function usePrint({ id, flush }: Pick<Props, "id" | "flush">) {
  const [busy, setBusy] = useState(""), [said, setSaid] = useState(""), [error, setError] = useState("");
  const run = async (what: PrintId, numbers: Private = {}) => {
    setBusy(what); setSaid(""); setError("");
    try {
      if (!(await flush())) throw new Error("Your last change is not saved yet. Fix that first, then print.");
      const res = await fetch(`/api/families/${id}/print`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ what, numbers }) });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "That did not print. Please try again.");
      const a = document.createElement("a"), url = URL.createObjectURL(await res.blob());
      a.href = url; a.download = decodeURIComponent(/filename\*=UTF-8''(\S+)/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "claim.pdf"); a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setSaid(`Saved to your downloads: ${a.download}`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  };
  return { busy, said, error, run };
}

function Papers({ f, d, change }: { f: FormInfo; d: Doc; change: Change }) {
  const [say, setSay] = useState("");
  const put = (name: string, x: { file?: string } | null) => change((o) => ({ ...o, papers: [...o.papers.filter((p) => p.name !== name), ...(x ? [{ name, ...x }] : [])] }));
  const upload = async (name: string, file?: File) => {
    if (!file) return;
    setSay(`Adding ${file.name}`);
    try { const body = new FormData(); body.set("file", file); const { file: row } = await send<{ file: { id: string } }>("/api/files", body); put(name, { file: row.id }); setSay(`${file.name} is added. It goes into the printed packet.`); } catch (e) { setSay((e as Error).message); }
  };
  return (
    <div><h3>Papers to send with it</h3>
      {f.papers.map((name) => { const p = d.papers.find((x) => x.name === name); return (
        <div className="paper-line" key={name}><label className="check"><input type="checkbox" checked={!!p} onChange={(e) => put(name, e.target.checked ? {} : null)} />{name}</label>
          {p?.file ? <span><a href={`/api/files/${p.file}`}>Open</a> <button type="button" className="linklike" aria-label={`Take off the scan of ${name}`} onClick={() => put(name, {})}>Take off</button></span>
            : <label className="linklike" style={{ fontWeight: 400, cursor: "pointer" }}>Add a scan<span className="hidden"> of {name}</span><input type="file" className="hidden" accept="application/pdf,image/png,image/jpeg" onChange={(e) => { void upload(name, e.target.files?.[0]); e.target.value = ""; }} /></label>}</div>); })}
      <p role="status">{say}</p></div>
  );
}

function Claim({ f, p: x }: { f: FormInfo; p: Props }) {
  const { d, plan, change, go, today } = x, pr = usePrint(x), form = useRef<HTMLFormElement>(null);
  const sent = d.claims[f.id], funds = plan.funds.filter((q) => claimOf(q.id) === f.id && (q.status !== "no" || q.decided));
  const outcome = (id: FundId, o: Doc["outcomes"][FundId] | null) => change((q) => { const outcomes = { ...q.outcomes }; if (o) outcomes[id] = o; else delete outcomes[id]; return { ...q, outcomes }; });
  const first = funds.map((q) => q.deadline).filter((q) => q.date).sort((a, b) => a.date!.localeCompare(b.date!))[0], due = first?.date;
  const places: Record<string, string> = { person: "details", contact: "details", cemetery: "details", service: "details", questions: "questions", bill: "bill", home: "home" };
  return (
    <section className="panel" aria-labelledby={`f-${f.id}`}>
      <div className="row" style={{ justifyContent: "space-between" }}><h2 id={`f-${f.id}`}>{f.title}</h2>{sent ? <span className="tag good">Sent {long(sent.sent)}</span> : due && <span className={`tag ${due < today ? "edge" : ""}`}>By {until(due, first.safe)}</span>}</div>
      {f.missing.length > 0 ? <div className="move"><h3>{f.missing.length === 1 ? "One answer is still blank" : `${f.missing.length} answers are still blank`}</h3><p>You can print now and write them in.</p><ul className="row" style={{ marginTop: ".4rem" }}>{f.missing.map((m) => <li key={m.text}>{m.where === "home" ? <a href="/app/settings#home">{m.text}</a> : <button type="button" className="linklike" onClick={() => go(places[m.where])}>{m.text}</button>}</li>)}</ul></div> : <p>{f.privateAsks.length ? <>Everything but the private numbers is ready.{d.state === "WI" && f.id === "state" && <b> Wisconsin denies a claim without the Social Security number.</b>}</> : "Every answer is ready."}</p>}
      <Papers f={f} d={d} change={change} />
      <form ref={form} autoComplete="off" onSubmit={(e) => { e.preventDefault(); const v = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, q]) => q)) as Private; void pr.run(f.id, v); }}>
        {f.privateAsks.length > 0 && <details open style={{ marginBottom: "1rem" }}><summary>Private numbers for this printing</summary><p className="small soft">Printed once, then forgotten. We never save them. You can also write them in by hand.</p>
          <div className="grid" style={{ marginTop: ".5rem" }}>{f.privateAsks.filter((k) => asks[k]).map((k) => <div className="field" key={k}><label htmlFor={`${f.id}-${k}`}>{asks[k]}</label><input id={`${f.id}-${k}`} name={k} inputMode="numeric" autoComplete="off" maxLength={14} /></div>)}
            {f.privateAsks.includes("bank") && <><div className="field"><label htmlFor="b1">Bank name</label><input id="b1" name="bank" maxLength={60} /></div><div className="field"><label htmlFor="b2">Routing number</label><input id="b2" name="routing" inputMode="numeric" maxLength={9} /></div><div className="field"><label htmlFor="b3">Account number</label><input id="b3" name="account" inputMode="numeric" maxLength={15} /></div><div className="field"><label htmlFor="b4">Account type</label><select id="b4" name="accountType"><option value="checking">Checking</option><option value="savings">Savings</option></select></div></>}</div></details>}
        <button type="submit" disabled={!!pr.busy}>{pr.busy ? "Printing" : f.id === "ssa" ? "Print the call sheet" : f.official ? "Print the filled form" : "Print the claim sheet"}</button>
      </form>
      <p role="alert">{pr.error}</p><p role="status">{pr.said}</p>
      <details><summary>Where to send it, and what to finish by hand</summary><p style={{ whiteSpace: "pre-line", marginTop: ".5rem" }}>{f.send}</p><ul style={{ listStyle: "disc", paddingLeft: "1.2rem", marginTop: ".5rem" }}>{f.byHand.map((b) => <li key={b}>{b}</li>)}</ul></details>
      <div><h3>{f.id === "ssa" ? "After the call" : "After you send it"}</h3>
        {sent ? <p>Sent {long(sent.sent)}. <button type="button" className="linklike" onClick={() => change((q) => { const claims = { ...q.claims }; delete claims[f.id]; return { ...q, claims }; })}>Not sent after all</button></p>
          : <p style={{ marginTop: ".4rem" }}><button type="button" className="quiet" onClick={() => change((q) => ({ ...q, claims: { ...q.claims, [f.id]: { sent: today, how: "" } } }))}>{f.id === "ssa" ? "The family has called" : "I sent it today"}</button></p>}
        {funds.map((q) => { const o = d.outcomes[q.id]; return (
          <div key={q.id} className="paper-line" style={{ alignItems: "end" }}><p>{q.id === "state" ? q.name : fundShort[q.id]}{o && <> <span className={`tag ${o.result === "paid" ? "good" : "off"}`}>{o.result === "paid" ? "Paid" : "Turned down"}</span></>}</p>
            {!o ? <span className="row"><button type="button" className="linklike" aria-label={`It paid, ${fundShort[q.id]}`} onClick={() => outcome(q.id, { result: "paid", amount: q.low || q.high, on: today })}>It paid</button><button type="button" className="linklike" aria-label={`${fundShort[q.id]} turned down`} onClick={() => outcome(q.id, { result: "denied", on: today })}>Turned down</button></span>
              : <span className="row" style={{ alignItems: "end" }}>{o.result === "paid" && <Money label="Amount paid" value={o.amount ?? 0} onChange={(amount) => outcome(q.id, { ...o, amount })} />}<button type="button" className="linklike" aria-label={`Clear the answer for ${fundShort[q.id]}`} onClick={() => outcome(q.id, null)}>Clear</button></span>}</div>); })}
        <p className="small soft">The plan works itself out again after each answer. A no from one fund can bring more from another.</p></div>
    </section>
  );
}

export function Print(p: Props) {
  const forms = formsFor(p.d, p.home, p.plan), pr = usePrint(p);
  return (
    <div className="print-grid">
      <section aria-labelledby="steps"><h2 id="steps">What to do, in order</h2><ol className="steps" style={{ marginTop: "1rem" }}>{p.plan.steps.map((s) => isDone(s, p.d) ? <li key={s.id}><h3 className="soft">{s.title}</h3><p><span className="tag good">{s.fund && p.d.claims[claimOf(s.fund)] ? `Done ${long(p.d.claims[claimOf(s.fund)]!.sent)}` : "Answered"}</span></p></li> : <li key={s.id}><h3>{s.title}</h3><p>{s.text}</p>{s.by && <p><b>{s.by < p.today ? "Was due" : "By"} {until(s.by, s.safe)}</b></p>}</li>)}</ol>{!p.plan.steps.length && <p>Nothing to send. No fund pays on what you have told us so far.</p>}</section>
      <div>{forms.map((f) => <Claim key={f.id} f={f} p={p} />)}
      <section className="panel" aria-labelledby="more"><h2 id="more">Other papers</h2><div className="row"><button type="button" className="quiet" disabled={!p.d.lines.length || !!pr.busy} onClick={() => pr.run("bill")}>Print the itemized statement</button><button type="button" className="quiet" disabled={!!pr.busy} onClick={() => pr.run("family")}>Print a page for the family</button></div><p role="alert">{pr.error}</p><p role="status">{pr.said}</p></section></div>
    </div>
  );
}
