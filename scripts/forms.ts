/** Fetches the blank Wisconsin and VA forms, so the first claim does not have to wait for them. */
import { blankForm, type Official } from "../src/product/print/blanks.ts";
import { officialForms } from "../src/product/forms.ts";

let bad = 0;
for (const id of Object.keys(officialForms) as Official[]) {
  const ok = await blankForm(id, { again: true });
  console.log(`${officialForms[id].name}: ${ok ? "ready" : "not available. A claim sheet is printed instead."}`);
  if (!ok) bad++;
}
process.exitCode = bad ? 1 : 0;
