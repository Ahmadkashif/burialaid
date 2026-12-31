"use client";
import type { Home } from "@/product/doc";
import { Field, Form } from "../form";
import { send } from "../send";
const fields: [keyof Home, string, number, string?, string?][] = [["name", "Funeral home name", 120], ["contact", "Who signs the claims", 100], ["title", "Their job title", 60], ["license", "Funeral director license number", 40, "Some states ask for it."], ["street", "Street", 120], ["city", "City", 60], ["state", "State, two letters", 20], ["zip", "Zip code", 10], ["phone", "Phone", 30], ["fax", "Fax", 30], ["email", "Email", 120], ["taxId", "Tax ID (EIN)", 20, "Goes on state claims."]];
export function HomeForm({ home }: { home: Home }) {
  return <Form button="Save details" action={async (v) => { await send("/api/home", v, "PUT"); return "Saved. They will be on every form you print."; }}><div className="grid">{fields.map(([k, l, max, hint]) => <Field key={k} label={l} name={k} defaultValue={home[k]} maxLength={max} required={k === "name"} hint={hint} />)}</div></Form>;
}
