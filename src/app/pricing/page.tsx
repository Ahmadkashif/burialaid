import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "Pricing", description: `${product.trialDays} days free, then $49 a month for one funeral home.` };
export default function Page() {
  return (
    <Site here="/pricing"><div className="wrap page"><h1>One price a month, however many families you help</h1><p className="lead" style={{ marginTop: "1rem" }}>Free for {product.trialDays} days, up to {product.trial.limits.families} families. No card needed to start.</p>
      <div className="two" style={{ marginTop: "2.5rem", maxWidth: "56rem" }}>{product.plans.map((p) => <section className="plan" key={p.id} aria-labelledby={p.id}><h2 id={p.id}>{p.name}</h2><p className="price">${p.monthly}</p><p>a month</p>
        <ul><li>Every fund we cover, every form</li><li>Up to {p.limits.members} people</li><li>Up to {p.limits.families.toLocaleString("en-US")} families on file</li><li>{p.limits.storageMb / 1000} GB of scanned papers</li></ul><Link className="button" href="/sign-up">Start free</Link></section>)}</div>
      <div className="prose band"><h2>What families pay</h2><p>Nothing. The family&apos;s page is free to them, and we never take a share of a payment.</p><h2>If you stop</h2><p>You can still open, print and download everything. You just can&apos;t change it. Cancel in settings at any time.</p><h2>If your state isn&apos;t covered</h2><p>You still get VA and Social Security. <Link href="/funds">Check the list</Link> before you pay for it.</p></div>
      <div className="band"><Start /></div></div></Site>
  );
}
