import type { Metadata } from "next";
import Link from "next/link";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "How it works", description: "From the first questions to a printed claim: how a funeral home uses Burialaid with a family." };
const Shot = ({ src, alt, h = 800 }: { src: string; alt: string; h?: number }) => <img className="shot" src={`/shots/${src}.webp`} alt={alt} width={1280} height={h} loading="lazy" />; // eslint-disable-line @next/next/no-img-element
export default function Page() {
  return (
    <Site here="/how-it-works"><div className="wrap page">
      <h1>From the first question to the signed claim</h1><p className="lead" style={{ marginTop: "1rem" }}>One family, one screen. The pictures show the product with a made-up family.</p>
      <ol className="steps" style={{ marginTop: "3rem", gap: "4rem" }}>
        <li><h2>Ask a few questions</h2><p style={{ margin: ".5rem 0 1rem" }}>The state they lived in, the help they were getting, whether there is a spouse, whether they served. If nobody knows, choose &ldquo;Not sure&rdquo; and the plan says who to ask.</p><Shot src="questions" alt="The questions screen, with choices such as Yes, No and Not sure" /></li>
        <li><h2>Enter the bill</h2><p style={{ margin: ".5rem 0 1rem" }}>Type it line by line, or paste it from a spreadsheet. The plan beside it moves with every line. The dashed line marks where the state stops paying.</p><Shot src="plan" alt="A bill beside the plan. The bill is $215 over Wisconsin's limit, and the advice says what taking $215 off would bring back." /></li>
        <li><h2>Decide with the family</h2><p style={{ marginTop: ".5rem" }}>Advice comes with the sum it is worth and the rule behind it. You and the family choose. Nothing changes on its own.</p></li>
        <li><h2>Print and send</h2><p style={{ margin: ".5rem 0 1rem" }}>Each claim lists what is still blank, the papers to add and where it goes. Print the filled form with your scans behind it, then sign it yourself. We don&apos;t send anything to an agency.</p><Shot src="print" alt="The print screen, with the steps in order and a form ready to print" /></li>
        <li><h2>Keep the family told</h2><p style={{ marginTop: ".5rem" }}>Send them a private page in plain words. It says what may come, what to bring and what happens next, and they can write back.</p></li>
        <li><h2>Record the answers</h2><p style={{ marginTop: ".5rem" }}>Mark each payment as paid or turned down. Some funds shrink when another pays, so a no from VA can mean more from the state. The plan recounts.</p></li>
      </ol>
      <div className="band"><h2>Try it now</h2><p style={{ margin: ".5rem 0 1.25rem" }}>Or read <Link href="/funds">what each fund pays</Link> first.</p><Start /></div>
    </div></Site>
  );
}
