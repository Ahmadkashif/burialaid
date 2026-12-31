/** Makes the one PDF for a claim: cover, form or claim sheet, itemized statement and the attached papers. */
import { PDFDocument } from "pdf-lib";
import { isCovered, plan as makePlan, states } from "../../engine/index.ts";
import { Oops } from "../../server/errors.ts";
import { type Doc, type Home, toCase } from "../doc.ts";
import { formsFor, officialForms, type PrintId, type Private, privateName } from "../forms.ts";
import { blankForm } from "./blanks.ts";
import { fillVeterans, fillWisconsin } from "./official.ts";
import { Paper } from "./paper.ts";
import { callSheet, claimSheet, cover, familyPage, footer, sourcesPage, statement } from "./sheets.ts";

export type Attached = { name: string; type: string; data: Uint8Array };

async function attach(pdf: PDFDocument, p: Paper, files: Attached[]) {
  for (const f of files) {
    try {
      if (f.type === "application/pdf") {
        const src = await PDFDocument.load(f.data);
        for (const page of await pdf.copyPages(src, src.getPageIndices())) pdf.addPage(page);
      } else {
        const img = f.type === "image/png" ? await pdf.embedPng(f.data) : await pdf.embedJpg(f.data);
        const page = pdf.addPage([612, 792]), k = Math.min(540 / img.width, 720 / img.height, 1);
        page.drawImage(img, { x: (612 - img.width * k) / 2, y: 756 - img.height * k, width: img.width * k, height: img.height * k });
      }
    } catch { p.newPage(); p.title("Print this paper on its own", `We could not add "${f.name}" to this packet. It may be locked with a password.`); }
  }
}

export async function print(id: PrintId, d: Doc, home: Home, today: string, priv: Private = {}, files: Attached[] = []): Promise<{ pdf: Uint8Array<ArrayBuffer>; name: string; filled: boolean }> {
  const plan = makePlan(toCase(d), today), info = formsFor(d, home, plan).find((f) => f.id === id);
  const done = async (pdf: PDFDocument, name: string, filled = false) => {
    pdf.setTitle(name); pdf.setProducer("Burialaid"); pdf.setCreator("Burialaid");
    return { pdf: new Uint8Array(await pdf.save()), name: `${name.replace(/[^\p{L}\p{N} .-]/gu, "")}.pdf`, filled };
  };
  const who = d.last;
  if (id === "bill") { const p = await Paper.start(footer(d)); statement(p, d, home); return done(p.pdf, `${who} itemized statement`); }
  if (id === "family") { const p = await Paper.start(footer(d)); familyPage(p, d, home, plan); return done(p.pdf, `${who} help with paying`); }
  if (!info) throw new Oops(400, "That fund does not pay in this case, so there is nothing to print.");
  if (id === "ssa") { const p = await Paper.start(footer(d)); callSheet(p, d, plan); return done(p.pdf, `${who} Social Security call sheet`); }

  const p = await Paper.start(footer(d)), pdf = p.pdf;
  const key = id === "va" ? "VA" : d.state === "WI" ? "WI" : null;
  const blank = key && (await blankForm(key));
  const inside = [blank ? `${officialForms[key].name}, filled in` : id === "va" ? "Answers for 21P-530EZ" : `Claim sheet for ${states[d.state as "WI"].form}`, ...(d.lines.length ? ["Itemized statement"] : []), ...files.map((f) => f.name)];
  cover(p, d, home, info, inside, [...info.missing.map((m) => m.text), ...info.privateAsks.filter((k) => privateName[k] && !priv[k]).map((k) => k === "ssn" && d.state === "WI" && id === "state" ? `${privateName[k]}. The state denies a claim without it` : privateName[k]!)]);
  let base = pdf;
  if (blank) {
    // The form must stay the base document, or its boxes could no longer be typed in.
    const form = key === "VA" ? await fillVeterans(blank, d, home, plan, priv) : await fillWisconsin(blank, d, home, plan, priv);
    (await form.copyPages(pdf, pdf.getPageIndices())).forEach((page, i) => form.insertPage(i, page));
    base = form;
  }
  const q = await Paper.start(footer(d), base);
  if (!blank) {
    if (id === "va") veteranAnswers(q, d, home);
    else if (isCovered(d.state)) claimSheet(q, d, home, plan, priv, key ? "The state's blank form could not be fetched, so copy these answers onto it." : "This holds the answers the state's form asks for. Copy them across.");
    sourcesPage(q, plan);
    if (d.lines.length) q.newPage();
  }
  if (d.lines.length) statement(q, d, home);
  else if (blank) base.removePage(base.getPageCount() - 1);
  await attach(base, q, files);
  return done(base, `${who} ${id === "va" ? "VA 21P-530EZ" : states[d.state as "WI"].form.replace(/[()]/g, "")}`, !!blank);
}

function veteranAnswers(p: Paper, d: Doc, home: Home) {
  p.title("Answers for VA form 21P-530EZ", "The blank form could not be fetched. Get it at va.gov and copy these answers across.");
  const next = d.va.filer === "home" ? { name: home.contact, address: `${home.street}, ${home.city}, ${home.state} ${home.zip}`, phone: home.phone } : { name: [d.next.first, d.next.last].join(" ").trim(), address: `${d.next.street}, ${d.next.city}, ${d.next.state} ${d.next.zip}`, phone: d.next.phone };
  for (const [k, v] of [["1. Veteran", `${d.first} ${d.middle} ${d.last}`], ["3. Date of birth", d.born], ["5. Date of death", d.died], ["6. Date of burial", d.buried], ["7. Claimant", next.name], ["10. Address", next.address.replace(/^[,\s]+$/, "")], ["11. Phone", next.phone], ["15. Entered service", d.service.entered], ["16. Left service", d.service.left], ["18. Branch", d.service.branch], ["22 and 23. Cemetery", d.cemetery.name], ["26C. Place of death", d.deathPlace]]) p.row(k, v);
}
