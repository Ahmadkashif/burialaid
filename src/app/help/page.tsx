import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/site/frame";
export const metadata: Metadata = { title: "Help", description: "Answers for funeral homes using Burialaid." };
const qa: [string, React.ReactNode][] = [
  ["How do I start?", <>Create an account, then add your funeral home&apos;s name, address and tax ID in settings. They go on every form. Then add a family: name, state and date of death.</>],
  ["The family doesn't know which help they were on", <>Choose &ldquo;Not sure yet&rdquo;. The plan shows the state fund as a maybe, with the office that can check. Nothing is counted until you know.</>],
  ["How do I bring in a bill from other software?", <>Copy the rows from a spreadsheet or PDF and use &ldquo;Paste a bill&rdquo;. One charge on each line, with the price at the end. Then check what each charge is for and who provides it.</>],
  ["Where do discounts go?", <>Enter full prices on the bill, then add &ldquo;Your discount&rdquo; under payments. Wisconsin counts the price before a discount, and other states count it after.</>],
  ["Why does it say a relative shouldn't pay yet?", <>Some state funds pay only what is still owed. If someone clears the bill first there is nothing left for the state to pay, and Wisconsin and Indiana say they don&apos;t pay relatives back.</>],
  ["Can I print with answers missing?", <>Yes. Each claim lists what is blank, so you can write it in by hand. Signature lines are always left empty.</>],
  ["Where are the Social Security numbers?", <>Nowhere. You type them when you print, and they go onto that one PDF. Keep your printed copy safe, because we can&apos;t print it again without them.</>],
  ["VA turned the claim down. What now?", <>Mark it &ldquo;Turned down&rdquo; under Print and send. In some states the state fund then pays more, and the plan shows the new sum.</>],
  ["I changed something by mistake", <>Press Undo at the top of the family&apos;s page. It goes back one change at a time. &ldquo;Changes&rdquo; shows who changed what.</>],
  ["What does the family see on their page?", <>What each fund may pay, the next steps, the papers to bring and your phone number. Not your notes, an address or a Social Security number. You can switch the link off.</>],
  ["My state isn't covered", <>The VA and Social Security part still works. For the rest, ask the county office or call 2-1-1.</>],
  ["How do I get my data out?", <>Settings has a button that downloads everything your workspace holds. You can delete the workspace there too.</>],
];
export default function Page() {
  return <Site here="/help"><div className="wrap page"><h1>Help</h1><div className="prose">{qa.map(([q, a]) => <section key={q}><h2 style={{ fontSize: "1.3rem", marginTop: "2rem" }}>{q}</h2><p style={{ marginTop: ".4rem" }}>{a}</p></section>)}<p style={{ marginTop: "2.5rem" }}>Something else? <Link href="/contact">Write to us</Link>.</p></div></div></Site>;
}
