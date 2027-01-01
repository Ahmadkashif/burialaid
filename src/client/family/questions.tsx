"use client";
import { isCovered, states } from "@/engine";
import type { Doc } from "@/product/doc";
import { stateName, usStates } from "@/product/words";
import { Ask, Money, Pick, Text } from "../fields";
import { newId } from "@/product/doc";
import type { Change } from "./save";

const yes = [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]] as const;
export function Questions({ d, today, change, next }: { d: Doc; today: string; change: Change; next: () => void }) {
  const set = <K extends keyof Doc>(k: K) => (v: Doc[K]) => change((x) => ({ ...x, [k]: v }));
  const rule = isCovered(d.state) ? states[d.state] : null;
  return (
    <div className="prose">
      <p>Answer what the family knows. &ldquo;Not sure&rdquo; is fine: the plan then shows what to ask, and of whom.</p>
      <fieldset className="question"><legend>The day they died, and the day of the burial or cremation</legend>
        <div className="grid" style={{ marginTop: ".6rem" }}><Text label="Date of death" type="date" last={{ day: today, say: "The date of death can't be after today." }} value={d.died} onChange={(v) => v && set("died")(v)} /><Text label="Date of burial or cremation" type="date" value={d.buried} onChange={set("buried")} hint="Leave blank if it isn't set yet." /><Pick label="State they lived in" value={d.state} options={usStates} onChange={(v) => change((x) => ({ ...x, state: v, enrolled: "" }))} /></div>
      </fieldset>
      {rule
        ? <div className="question"><Pick label={`What help were they getting in ${rule.name}?`} value={d.enrolled} options={[["", "Not sure yet"], ...rule.enrolled.map((e) => [e.id, e.label] as const), ["none", "None of these"]]} onChange={set("enrolled")} /><small>{rule.office.phone && d.state !== "PA" ? `${rule.office.name} can check: ${d.state === "IN" ? "800-403-0864, then 7" : rule.office.phone}.` : "The county office can check from their name, date of birth and Social Security number."}</small></div>
        : <p className="move plain">We don&apos;t cover {stateName(d.state)}&apos;s own burial help yet. Ask the county or township office if there is any. The VA and Social Security part below works in every state.</p>}
      <Ask title="Is there a husband or wife?" value={d.spouse} onChange={set("spouse")} options={[["same-home", "Yes, lived together"], ["apart", "Yes, lived apart"], ["none", "No"], ["unsure", "Not sure"]]} />
      {d.spouse !== "same-home" && <Ask title="Is there a child under 18, or disabled since before 22?" value={d.childOnBenefits} onChange={set("childOnBenefits")} options={yes} hint="A child who can get benefits on this person's record." />}
      <Ask title="Did they work, or get Social Security retirement or disability?" value={d.worked} onChange={set("worked")} options={yes} hint="SSI by itself doesn't count here." />
      <Ask title="Did they serve in the U.S. military?" value={d.veteran} onChange={set("veteran")} options={yes} />
      {d.veteran !== "no" && <>
        <Ask title="Which of these is true?" value={d.vaLink} onChange={set("vaLink")} options={[["benefits", "Getting VA pension or disability pay"], ["va-care", "Died in VA care, or care VA paid for"], ["service", "Died because of their service"], ["pending", "Had a VA claim waiting"], ["none", "None of these"], ["unsure", "Not sure"]]} hint="If several are true, choose death from service first, then VA care." />
        <Ask title="Was the discharge anything other than dishonorable?" value={d.discharge} onChange={set("discharge")} options={yes} hint="The DD214 says." />
        <label className="check"><input type="checkbox" checked={d.vaBar === "yes"} onChange={(e) => set("vaBar")(e.target.checked ? "yes" : "no")} />They died on active duty, while serving in Congress, or in federal prison</label>
      </>}
      <Ask title="Where will they rest?" value={d.resting} onChange={set("resting")} options={[["cemetery", "A cemetery or niche"], ["national", "A national cemetery"], ["state-veterans", "A state veterans cemetery"], ["kept", "Ashes kept or scattered"], ["undecided", "Not decided"]]} />
      {(d.state === "WI" || d.state === "MA") && <fieldset className="question"><legend>Was there life insurance on them?</legend><small>{d.state === "WI" ? "Wisconsin looks at policies issued since October 3, 2016 that pay over $3,000." : "Massachusetts can ask for its money back from life insurance."}</small>
        {d.policies.map((p, i) => <div className="grid" key={p.id} style={{ marginTop: ".6rem" }}>
          <Money label="It pays" value={p.benefit} onChange={(benefit) => change((x) => ({ ...x, policies: x.policies.map((q) => (q.id === p.id ? { ...q, benefit } : q)) }))} />
          <Text label="Date it was issued" type="date" value={p.issued} onChange={(issued) => issued && change((x) => ({ ...x, policies: x.policies.map((q) => (q.id === p.id ? { ...q, issued } : q)) }))} />
          <Text label="Company" max={80} value={p.company ?? ""} onChange={(company) => change((x) => ({ ...x, policies: x.policies.map((q) => (q.id === p.id ? { ...q, company } : q)) }))} />
          <Text label="Policy number" max={40} value={p.number ?? ""} onChange={(number) => change((x) => ({ ...x, policies: x.policies.map((q) => (q.id === p.id ? { ...q, number } : q)) }))} />
          <button type="button" className="linklike" aria-label={`Take off policy ${i + 1}`} onClick={() => change((x) => ({ ...x, policies: x.policies.filter((q) => q.id !== p.id) }))}>Take off</button>
        </div>)}
        <p style={{ marginTop: ".6rem" }}><button type="button" className="quiet" onClick={() => change((x) => ({ ...x, policies: [...x.policies, { id: newId(), benefit: 0, issued: "2017-01-01" }] }))}>Add a policy</button></p>
      </fieldset>}
      {d.state === "CO" && <Ask title="Was the person a child, whose parents are responsible for the cost?" value={d.child ? "yes" : "no"} onChange={(v) => set("child")(v === "yes")} options={[["yes", "Yes"], ["no", "No"]]} />}
      <p><button type="button" className="button" onClick={next}>See the bill and the funds</button></p>
    </div>
  );
}
