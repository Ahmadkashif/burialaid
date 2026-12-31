import type { Metadata } from "next";
import { long, sources } from "@/engine";
import { Site } from "@/site/frame";
import results from "@/site/results.json";
export const metadata: Metadata = { title: "Sources and accuracy", description: "Which official rules Burialaid follows, how it was checked against the agencies' own examples, and what it can't tell you." };
export default function Page() {
  return (
    <Site><div className="wrap page"><h1>Where the figures come from</h1>
      <div className="prose" style={{ marginTop: "1rem" }}>
        <p className="lead">Every figure comes from a rule we opened and read. No figure is written by an AI, and the same answers always give the same plan.</p>
        <h2>Checked against the agencies&apos; own sums</h2><p>Wisconsin&apos;s and Indiana&apos;s manuals include {results.official.cases} worked examples that we could test. Burialaid gives the agency&apos;s answer on {results.official.ours} of {results.official.cases}. Taking the amounts from a leaflet, up to what is owed, gives it on {results.official.leaflet} of {results.official.cases}.</p>
        <p>We wrote the rules after reading those manuals, so this shows we read them correctly. It doesn&apos;t show how a caseworker will decide. Colorado, Pennsylvania and Massachusetts publish no worked sums, so there we tested the rule text alone.</p>
        <h2>What it can&apos;t tell you</h2><ul><li>Whether the agency will approve a claim. It makes its own decision.</li><li>Whether someone was on a program. The county or state office can check.</li><li>What an agency does when its rules are silent. We say so where we found that.</li><li>Rules that changed after the day we read them. Check the date beside the source.</li></ul>
        <h2>When two official papers disagree</h2><p>Indiana&apos;s manual and its later guide give different figures, and Colorado changed its wording in August 2026. We show both results and plan with the smaller one.</p>
        <h2>The forms</h2><p>Blank Wisconsin and VA forms are fetched from the agency&apos;s own site and checked, so a changed form is noticed and not filled in wrongly. If that happens you get a claim sheet with the same answers.</p>
        <h2>All sources</h2></div>
      <div className="scroll"><table className="table fold" style={{ marginTop: "1rem" }}><thead><tr><th scope="col">Rule</th><th scope="col">Where in it</th><th scope="col">Edition</th><th scope="col">Read</th></tr></thead><tbody>{Object.values(sources).map((s) => <tr key={s.url + s.cite}><th scope="row"><a href={s.url}>{s.title}</a></th><td>{s.cite}</td><td>{s.dated}</td><td className="num">{long(s.read)}</td></tr>)}</tbody></table></div>
    </div></Site>
  );
}
