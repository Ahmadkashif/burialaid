"use client";
import { type Family } from "@/product/families";
import { usStates } from "@/product/words";
import { Field, Form } from "../form";
import { send } from "../send";
export function NewFamilyForm({ state, today }: { state: string; today: string }) {
  return <Form button="Start" action={async (v) => { const { family } = await send<{ family: Family }>("/api/families", v); window.location.assign(`/app/families/${family.id}?tab=questions`); }}>
    <Field label="First name of the person who died" name="first" maxLength={60} /><Field label="Last name" name="last" maxLength={60} /><Field label="Date of death" name="died" type="date" max={today} />
    <p data-part="field"><label htmlFor="new-state">State they lived in</label><select id="new-state" name="state" required defaultValue={state}><option value="">Choose</option>{usStates.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select><small>State aid is covered in Wisconsin, Indiana, Colorado, Pennsylvania and Massachusetts. VA and Social Security work everywhere.</small></p></Form>;
}
