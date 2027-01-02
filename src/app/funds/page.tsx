import type { Metadata } from "next";
import Link from "next/link";
import { fundPages } from "@/site/funds";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "Funds and limits", description: "What state burial aid, VA and Social Security pay toward a funeral, the size of bill where each stops, and the time to claim." };
export default function Page() {
  return <Site here="/funds"><div className="wrap page"><h1>What each fund pays, and where it stops</h1><p className="lead" style={{ marginTop: "1rem" }}>Read from the official rules on December 31, 2026 and January 1, 2027. Each page links to the rule itself.</p>
    <table className="table fold fund-list" style={{ marginTop: "2rem" }}><thead><tr><th scope="col">Fund</th><th scope="col">Pays up to</th><th scope="col">Limit on the bill</th><th scope="col">Claim by</th></tr></thead>
      <tbody>{fundPages.map((f) => <tr key={f.slug}><td><h2><Link href={`/funds/${f.slug}`}>{f.title}</Link></h2><p>{f.lead}</p></td>{[["Pays up to", f.most], ["Limit on the bill", f.stops], ["Claim by", f.by]].map(([k, v]) => <td key={k}><span className="on-phone soft">{k}: </span><b>{v}</b></td>)}</tr>)}</tbody></table>
    <div className="two band"><div className="panel"><h2>Try it on a real bill</h2><p>Choose the state, enter the bill, and see what each fund should pay and what the family has left to find.</p><Start /></div><div><h2>Not covered yet</h2><p style={{ marginTop: ".9rem" }}>State aid in the other 45 states, county and city funds, FEMA disaster help, crime victim funds, and tribal, union or church funds. If a family might fit one of these, ask the county office or call 2-1-1.</p></div></div></div></Site>;
}
