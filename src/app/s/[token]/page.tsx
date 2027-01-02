import { MessageForm } from "@/client/app/message-form";
import { quiet } from "@/client/quiet";
import { dollars, type Fund, long, plan, until } from "@/engine";
import { claimOf, fullName, readDoc, toCase } from "@/product/doc";
import { type FamilyRow, getHome } from "@/product/families";
import { formsFor } from "@/product/forms";
import { movedDates } from "@/product/moved";
import { openSteps } from "@/product/steps";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";
import { today as dayIn } from "@/server/zone";

export const metadata = quiet("A page for your family");
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row, workspaceId, workspaceName } = await pageShare<FamilyRow>("family", token);
  const d = readDoc(JSON.parse(row.doc)), today = dayIn({ id: workspaceId }), p = plan(toCase(d), today), home = getHome(scoped(workspaceId), workspaceId);
  const from = home.name || workspaceName, funds = p.funds.filter((f) => f.status !== "no" || f.decided), have = new Set(d.papers.map((x) => x.name));
  const papers = [...new Set(formsFor(d, home, p).filter((f) => f.id !== "ssa").flatMap((f) => f.papers))].filter((x) => /death certificate|DD214|discharge|insurance|prepaid|bank statement|receipt|letter from VA/i.test(x) && !have.has(x));
  const say = (f: Fund) => (f.decided === "paid" ? `Paid ${dollars(f.low)}` : f.decided ? "Turned down" : f.status === "maybe" ? `Maybe ${dollars(f.high)}` : `About ${dollars(f.low)}`);
  const payLast = p.moves.find((m) => m.id === "dont-pay"), moved = movedDates(row.rules, d, p);
  return (
    <main className="family-page">
      <div><p className="soft">From {from}</p><h1 style={{ marginTop: ".4rem" }}>Help with paying for {fullName(d)}&apos;s funeral</h1></div>
      <p className="lead">We are sorry for your loss. This page shows the help you may be able to get, and what happens next.</p>
      {payLast && <div className="move"><h2 style={{ fontSize: "1.2rem" }}>Please speak to us before anyone pays the rest</h2><p>{payLast.worth ? "Some help only covers what is still owed. If the bill is paid first, that help can be lost." : "Some help is paid to the funeral home and not to the family. Please ask us first."}</p></div>}
      <section aria-labelledby="help"><h2 id="help">Help you may get</h2>{funds.length ? <ul>{funds.map((f) => <li className="fund" key={f.id}><h3>{f.name}</h3><p className="amt">{say(f)}</p><p className="small" style={{ gridColumn: "1 / -1" }}>{d.claims[claimOf(f.id)] && !f.decided ? `Sent ${long(d.claims[claimOf(f.id)]!.sent)}. ` : ""}Paid to: {f.paidTo.toLowerCase()}.{f.status === "maybe" && f.ask[0] ? ` We need to know: ${f.ask[0]}` : ""}</p></li>)}</ul> : <p>We haven&apos;t found a fund that fits yet. Please call us and we will go through it with you.</p>}
        <p className="small soft" style={{ marginTop: ".75rem" }}>These are estimates. Each office makes its own decision.</p></section>
      {p.bill > 0 && <section aria-labelledby="left"><h2 id="left">What may be left to pay</h2><p className="sum" style={{ marginTop: ".4rem" }}>{dollars(p.left)}</p><p>The bill is {dollars(p.bill)}.{p.paid + p.discount > 0 && ` ${dollars(p.paid + p.discount)} is already paid or taken off.`}</p></section>}
      {openSteps(p, d).length > 0 && <section aria-labelledby="next"><h2 id="next">What happens next</h2><ol className="steps" style={{ marginTop: "1rem" }}>{openSteps(p, d).map((s) => <li key={s.id}><h3>{s.id === "file-state" || s.id === "check-state" || (s.id === "file-va" && d.va.filer === "home") ? `We ${s.title[0].toLowerCase()}${s.title.slice(1)}` : s.id === "call-ssa" ? "You call Social Security" : s.title}</h3>{s.id === "call-ssa" && <p>Call 800-772-1213. Have the death certificate and both Social Security numbers beside you.</p>}{s.id === "file-va" && d.va.filer !== "home" && <p>We fill in the form with you. You sign it.</p>}{s.id === "ask-state" && <p>{s.text}</p>}{s.id === "posthumous" && <p>{s.text}</p>}{s.by && <p>By {until(s.by, s.safe)}</p>}{s.id === "file-state" && moved.map((m) => <p key={m}>{m}</p>)}</li>)}</ol></section>}
      {papers.length > 0 && <section aria-labelledby="bring"><h2 id="bring">Papers to bring if you have them</h2><ul style={{ listStyle: "disc", paddingLeft: "1.2rem", marginTop: ".5rem" }}>{papers.map((x) => <li key={x}>{x}</li>)}</ul></section>}
      <section aria-labelledby="ask"><h2 id="ask">Ask us anything</h2>{home.phone && <p>Call {from} on <a href={`tel:${home.phone.replace(/[^\d+]/g, "")}`}>{home.phone}</a>, or write here.</p>}<div style={{ marginTop: "1rem" }}><MessageForm token={token} /></div></section>
      <p className="small soft">This page is private to your family.</p>
    </main>
  );
}
