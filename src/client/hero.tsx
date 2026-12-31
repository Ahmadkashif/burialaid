"use client";
import { useMemo, useState } from "react";
import { dollars, plan } from "@/engine";
import { hero } from "@/site/cases";
import { kindName } from "@/product/words";
import { Edge } from "./edge";

const caskets = [["Cloth covered", 1295_00], ["Pine", 1380_00], ["Oak", 1595_00], ["Steel", 2150_00]] as const;
export function Hero({ died, today }: { died: string; today: string }) {
  const [casket, setCasket] = useState<number>(1595_00);
  const c = useMemo(() => hero(died, casket), [died, casket]), p = useMemo(() => plan(c, today), [c, today]);
  const paying = p.funds.filter((f) => f.status === "yes");
  return (
    <div className="demo">
      <div className="demo-bill"><h2>A sample bill in Wisconsin</h2><p className="small soft">A veteran on VA pension and Medicaid, with a wife at home.</p>
        <fieldset className="choices"><legend className="label">Choose a casket</legend>{caskets.map(([n, a]) => <label key={n}><input type="radio" name="casket" checked={casket === a} onChange={() => setCasket(a)} /><span>{n}</span><span>{dollars(a)}</span></label>)}</fieldset>
        <dl>{c.lines.filter((l) => l.kind !== "casket").map((l) => <div key={l.id}><dt>{kindName[l.kind]}</dt><dd>{dollars(l.amount)}</dd></div>)}<div className="total"><dt>Total</dt><dd>{dollars(p.bill)}</dd></div></dl>
      </div>
      <div><p className="label">Left for the family to find</p><p className="sum" aria-live="polite">{dollars(p.left)}</p>
        <Edge key={casket} c={c} limit={p.limits[0]} today={today} who="Wisconsin">Wisconsin pays up to $1,500 on a funeral bill of $4,500 or less. A cent more, and it pays nothing on that part.</Edge>
        <ul style={{ marginTop: "1rem" }}>{paying.map((f) => <li className="paper-line" key={f.id}><span>{f.name}</span><b>{f.low ? dollars(f.low) : "Nothing"}</b></li>)}</ul>
      </div>
    </div>
  );
}
