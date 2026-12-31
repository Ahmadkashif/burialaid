"use client";
import Link from "next/link";
import type { Doc, Place } from "@/product/doc";
import { Pick, Text } from "../fields";
import type { Change } from "./save";

function PlaceFields({ title, value, set }: { title: string; value: Place; set: (p: Place) => void }) {
  const f = (k: keyof Place, label: string, max: number) => <Text label={label} max={max} value={value[k]} onChange={(v) => set({ ...value, [k]: v })} />;
  return <fieldset className="panel"><legend className="label">{title}</legend><div className="grid">{f("name", "Name", 120)}{f("street", "Street", 120)}{f("city", "City", 60)}{f("state", "State", 20)}{f("zip", "Zip code", 10)}{f("phone", "Phone", 30)}{f("email", "Email", 120)}{f("taxId", "Tax ID", 20)}</div></fieldset>;
}
export function Details({ d, change }: { d: Doc; change: Change }) {
  const t = (k: "first" | "middle" | "last" | "street" | "city" | "zip" | "county" | "deathPlace", label: string, max: number, hint?: string) => <Text label={label} max={max} hint={hint} value={d[k]} onChange={(v) => { if (v || (k !== "first" && k !== "last")) change((x) => ({ ...x, [k]: v })); }} />;
  const n = (k: Exclude<keyof Doc["next"], "relation" | "born">, label: string, max: number) => <Text label={label} max={max} value={d.next[k]} onChange={(v) => change((x) => ({ ...x, next: { ...x.next, [k]: v } }))} />;
  const s = (k: "number" | "otherName" | "leftAt", label: string, max: number) => <Text label={label} max={max} value={d.service[k]} onChange={(v) => change((x) => ({ ...x, service: { ...x.service, [k]: v } }))} />;
  return (
    <div className="stack" style={{ maxWidth: "56rem" }}>
      <p>These go on the forms, and nowhere else. We never ask for a Social Security number here. You type it when you print, and we don&apos;t keep it.</p>
      <fieldset className="panel"><legend className="label">The person who died</legend><div className="grid">{t("first", "First name", 60)}{t("middle", "Middle name", 60)}{t("last", "Last name", 60)}<Text label="Date of birth" type="date" value={d.born} onChange={(born) => change((x) => ({ ...x, born }))} />{t("street", "Last address", 120)}{t("city", "City", 60)}{t("zip", "Zip code", 10)}{t("county", "County", 60)}{t("deathPlace", "Where they died", 160, "Name and town of the hospital or home")}</div></fieldset>
      <fieldset className="panel"><legend className="label">The family&apos;s contact</legend><p className="small soft">The person who signs for the family.</p><div className="grid">{n("first", "Contact's first name", 60)}{n("last", "Contact's last name", 60)}<Pick label="They are the" value={d.next.relation} options={[["spouse", "Spouse"], ["child", "Child"], ["parent", "Parent"], ["executor", "Person handling the estate"], ["other", "Another relative or friend"]]} onChange={(relation) => change((x) => ({ ...x, next: { ...x.next, relation } }))} /><Text label="Contact's date of birth" type="date" value={d.next.born} onChange={(born) => change((x) => ({ ...x, next: { ...x.next, born } }))} hint="Only VA asks for this." />{n("street", "Contact's street", 120)}{n("city", "Contact's city", 60)}{n("state", "Contact's state", 20)}{n("zip", "Contact's zip code", 10)}{n("phone", "Contact's phone", 30)}{n("email", "Contact's email", 120)}</div></fieldset>
      {(d.resting !== "kept" || d.lines.some((l) => l.provider === "cemetery")) && <PlaceFields title="The cemetery" value={d.cemetery} set={(cemetery) => change((x) => ({ ...x, cemetery }))} />}
      {d.lines.some((l) => l.provider === "crematory") && <PlaceFields title="The crematory" value={d.crematory} set={(crematory) => change((x) => ({ ...x, crematory }))} />}
      {d.veteran !== "no" && <fieldset className="panel"><legend className="label">Military service, from the DD214</legend><div className="grid">
        <Text label="Entered service" type="date" value={d.service.entered} onChange={(entered) => change((x) => ({ ...x, service: { ...x.service, entered } }))} /><Text label="Left service" type="date" value={d.service.left} onChange={(left) => change((x) => ({ ...x, service: { ...x.service, left } }))} />
        <Pick label="Branch" value={d.service.branch} options={[["", "Choose"], ["army", "Army"], ["navy", "Navy"], ["air", "Air Force"], ["marines", "Marine Corps"], ["coast", "Coast Guard"], ["space", "Space Force"]]} onChange={(branch) => change((x) => ({ ...x, service: { ...x.service, branch } }))} />{s("number", "Service number", 12)}{s("otherName", "Other last name they served under", 40)}{s("leftAt", "Place they left service", 120)}
        <Pick label="Kind of place they died in" value={d.va.diedAt} options={[["", "Choose"], ["home", "Their home, or a nursing home VA didn't pay for"], ["va-paid", "Nursing home VA paid for"], ["va-hospital", "VA medical center"], ["state-home", "State veterans home"], ["other", "Somewhere else"]]} onChange={(diedAt) => change((x) => ({ ...x, va: { ...x.va, diedAt } }))} />
        <Pick label="Who files with VA" value={d.va.filer} options={[["next", "The family's contact"], ["home", "The funeral home"]]} onChange={(filer) => change((x) => ({ ...x, va: { ...x.va, filer } }))} /></div></fieldset>}
      <Text label="Notes for your staff" area max={4000} value={d.notes} onChange={(notes) => change((x) => ({ ...x, notes }))} hint="The family never sees these." />
      <p className="small">Your own name, address and tax ID are in <Link href="/app/settings#home">settings</Link>.</p>
    </div>
  );
}
