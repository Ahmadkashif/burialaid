import Link from "next/link";
import { Hero } from "@/client/hero";
import { fundPages } from "@/site/funds";
import { Site, Start } from "@/site/frame";
import { addDays } from "@/engine/dates";
import { today } from "@/server/zone";

export const dynamic = "force-dynamic";
// A visitor has no workspace, so no zone of their own: this is the day in New York.
const day = (ago = 0) => addDays(today({ id: "" }), -ago);

export default function Home() {
  return (
    <Site>
      <div className="wrap hero">
        <h1>One dollar too much, and the state pays nothing.</h1>
        <p className="lead">Burial funds have limits that few families hear about in time. Burialaid shows a funeral home what each fund will pay on this family&apos;s bill, before anyone signs. Then it prints the claims.</p>
        <Start />
        <Hero died={day(6)} today={day()} />
        <p className="small soft" style={{ marginTop: ".75rem" }}>A made-up bill, worked out by the same rules the product uses. Try the oak casket, then the pine.</p>
      </div>

      <section className="wrap band two" aria-labelledby="day">
        <div><h2 id="day">At the arranging table</h2><p style={{ marginTop: ".75rem" }}>You sit with the family. They answer what they can, and &ldquo;not sure&rdquo; is always an answer. You type the bill once.</p></div>
        <ol className="steps">
          <li><h3>See what each fund pays</h3><p>State burial aid, VA and Social Security, with the reason and the official rule beside every figure.</p></li>
          <li><h3>See what changes it</h3><p>How close the bill is to a limit. Which fund shrinks when another pays. Who should not pay yet.</p></li>
          <li><h3>Print the claims</h3><p>Forms filled in, with the itemized bill and your scanned papers behind them. You check, sign and send.</p></li>
          <li><h3>Follow each one home</h3><p>Deadlines, answers and money received. If VA says no, the plan works itself out again.</p></li>
        </ol>
      </section>

      <section className="wrap band" aria-labelledby="funds">
        <h2 id="funds">The funds we cover, and where they stop</h2>
        <div className="scroll"><table className="table fold" style={{ marginTop: "1rem" }}><thead><tr><th scope="col">Fund</th><th scope="col">Pays up to</th><th scope="col">Stops when the bill passes</th><th scope="col">Claim by</th></tr></thead>
          <tbody>{fundPages.map((f) => <tr key={f.slug}><th scope="row"><Link href={`/funds/${f.slug}`}>{f.name}</Link></th><td>{f.most}</td><td>{f.stops}</td><td>{f.by}</td></tr>)}</tbody></table></div>
        <p style={{ marginTop: "1rem" }}>VA and Social Security work in every state. We cover state burial aid in these five, and not yet anywhere else. County funds are not included.</p>
      </section>

      <section className="wrap band two" aria-labelledby="papers">
        <div className="prose"><h2 id="papers">Paper you would have filled in by hand</h2>
          <p>Wisconsin&apos;s F-10141 and VA&apos;s 21P-530EZ come out on the agency&apos;s own form. For the other states you get a claim sheet with every answer the rules ask for, to copy onto theirs.</p>
          <p>Social Security numbers are typed when you print, used once and never saved.</p>
          <p><Link href="/how-it-works">See the whole job, step by step</Link></p></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="shot" src="/shots/form.webp" width={1000} height={760} loading="lazy" alt="Part of Wisconsin's funeral and cemetery aid application, filled in by Burialaid with a made-up family" />
      </section>

      <section className="wrap band" aria-labelledby="start"><h2 id="start">Look at a sample family first</h2><p style={{ margin: ".5rem 0 1.25rem" }}>No account needed. Change the bill and watch the plan move.</p><Start /></section>
    </Site>
  );
}
