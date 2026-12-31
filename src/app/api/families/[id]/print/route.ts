import { z } from "zod";
import { getFamily, getHome } from "@/product/families";
import { prints } from "@/product/forms";
import { print } from "@/product/print";
import { api, download } from "@/server/api";
import { readFile } from "@/server/files";
import { limit } from "@/server/limit";

const number = (re: RegExp, say: string) => z.string().trim().max(40).refine((s) => s === "" || re.test(s), say).optional();
const Ask = z.object({
  what: z.enum(prints),
  /** The day where the user is, so that a deadline is counted from the right date. */
  today: z.iso.date().optional(),
  /** Printed once and never stored, logged or added to the history. */
  numbers: z.object({
    ssn: number(/^\d{3}-?\d{2}-?\d{4}$/, "A Social Security number has 9 digits"), nextSsn: number(/^\d{3}-?\d{2}-?\d{4}$/, "A Social Security number has 9 digits"),
    benefitNo: number(/^\d{10,12}$/, "The Medicaid number has 10 or 12 digits"), bank: z.string().max(60).optional(), routing: number(/^\d{9}$/, "A routing number has 9 digits"), account: number(/^\d{4,15}$/, "An account number has 4 to 15 digits"), accountType: z.enum(["checking", "savings"]).optional(),
  }).default({}),
  /** Adds the uploaded papers to the packet. */
  attach: z.boolean().default(true),
});

// Allowed after a trial ends: people can always get their finished papers out.
export const POST = api(async ({ ws, params, body }) => {
  const ask = await body(Ask);
  limit(`print:${ws.userId}`, 60, 600);
  const f = getFamily(ws.data, params.id);
  const files = ask.attach && (ask.what === "state" || ask.what === "va") ? f.doc.papers.filter((p) => p.file && ws.data.find("file", p.file)).map((p) => { const x = readFile(ws.id, p.file!); return { name: `${p.name} (${x.name})`, type: x.type, data: new Uint8Array(x.data) }; }) : [];
  const out = await print(ask.what, f.doc, getHome(ws.data, ws.id), ask.today ?? new Date().toISOString().slice(0, 10), ask.numbers, files);
  ws.record("family.printed", f.name, undefined, out.name);
  const res = download(out.pdf, out.name, "application/pdf");
  res.headers.set("x-official-form", out.filled ? "yes" : "no");
  return res;
}, { always: true });
