import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Edge } from "@/client/edge";
import { dollars, long, plan, sourceOf, states } from "@/engine";
import { example } from "@/site/cases";
import { fundPages } from "@/site/funds";
import { Site, Start } from "@/site/frame";
import { addDays } from "@/engine/dates";
import { today } from "@/server/zone";

export const dynamic = "force-dynamic";
const find = async (p: Promise<{ slug: string }>) => { const { slug } = await p; return fundPages.find((f) => f.slug === slug) ?? notFound(); };
export async function generateMetadata({ params }: PageProps<"/funds/[slug]">): Promise<Metadata> { const f = await find(params); return { title: `${f.title}: amount, limit and deadline`, description: f.lead }; }
export default async function Page({ params }: PageProps<"/funds/[slug]">) {
  const f = await find(params), rule = f.state && states[f.state];
  // A visitor has no workspace, so no zone of their own: this is the day in New York.
  const day = (ago = 0) => addDays(today({ id: "" }), -ago);
  const c = f.state && example(f.state, day(6)), p = c && plan(c, day());
  return (
    <Site here="/funds"><article className="wrap page">
      <p><Link href="/funds">All funds</Link></p><h1 style={{ marginTop: ".5rem" }}>{f.title}</h1><p className="lead" style={{ marginTop: "1rem" }}>{f.lead}</p>
      <div className="fund-page">
        <dl className="prose">{[["Pays up to", f.most], ["Limit on the bill", f.stops], ["Claim by", f.by], ...(rule ? [["Who can get it", rule.who], ["Paid to", rule.paidTo], ["Who files", rule.files], ["Form", rule.form]] : [])].map(([k, v]) => <div key={k} style={{ borderTop: "1px solid var(--rule)", paddingTop: ".6rem" }}><dt className="soft">{k}</dt><dd style={{ fontWeight: 600 }}>{v}</dd></div>)}</dl>
        <div className="fund-side">
          {c && p && <section className="panel" aria-labelledby="try"><h2 id="try">Try the size of a bill</h2><p>A made-up family with a bill of {dollars(p.bill)}.</p><Edge c={c} limit={p.limits[0]} today={day()} who={f.name}>What the family still has to find, at each size of bill.</Edge></section>}
          <section className="panel" aria-labelledby="papers"><h2 id="papers">Papers to have ready</h2><ul>{(rule ? rule.papers : f.papers ?? []).map((x) => <li key={x}>{x}</li>)}</ul></section>
          <section className="panel" aria-labelledby="real"><h2 id="real">Work it out for a real bill</h2><p>{rule ? "Add what VA and Social Security pay, and print the claims." : "Add what the state pays, and print the claims."}</p><Start /></section>
        </div>
        <section className="prose">{f.facts.map(([t, x, s]) => { const src = sourceOf(s); return <div key={t}><h2 style={{ fontSize: "1.25rem" }}>{t}</h2><p style={{ marginTop: ".4rem" }}>{x}</p><p className="src">Source: <a href={src.url}>{src.title}</a>, {src.cite}, {src.dated}. Read {long(src.read)}.</p></div>; })}</section>
      </div>
    </article></Site>
  );
}
