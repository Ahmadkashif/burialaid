import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { plan } from "@/engine";
import { describe as say } from "@/product/describe";
import { blank, Doc, Home, isDate, toCase } from "@/product/doc";
import { formsFor } from "@/product/forms";
import { print } from "@/product/print";
import { blankForm } from "@/product/print/blanks";
import { guessKind, readPasted } from "@/product/words";

const home = Home.parse({ name: "Larkfield", street: "1 Mill Rd", city: "Sampleton", state: "WI", zip: "53000", phone: "414-555-0110", taxId: "00-0000000", contact: "June Ellery" });
const make = (x: object = {}) => Doc.parse({ ...blank, first: "Walter", last: "Brandt", died: "2026-12-20", buried: "2026-12-28", state: "WI", enrolled: "ebd", spouse: "same-home", worked: "yes", veteran: "yes", discharge: "yes", vaLink: "benefits", resting: "cemetery",
  lines: [{ id: "a", kind: "services", provider: "funeral", amount: 4000_00 }, { id: "b", kind: "opening", provider: "cemetery", amount: 850_00 }], ...x });
const today = "2026-12-31";

describe("pasting a bill", () => {
  it("reads labels and amounts, and leaves totals and blank rows out", () => {
    expect(readPasted('Professional services\t$1,850.00\n"Oak casket",1295\n\nOpening the grave ... 700.50\nSubtotal 3845.50\nTotal $3,845.50\nBalance due 100\nThank you')).toEqual([
      { label: "Professional services", amount: 1850_00, kind: "services" }, { label: "Oak casket", amount: 1295_00, kind: "casket" }, { label: "Opening the grave", amount: 700_50, kind: "opening" }]);
  });
  it.each([["Grave liner", "vault"], ["Direct cremation", "cremation"], ["Newspaper notice", "obituary"], ["Removal from place of death", "transfer"], ["Embalming", "care"], ["Hearse", "transport"], ["Certified copies of death certificate", "certificates"], ["Miscellaneous", "other"]])("%s is %s", (words, kind) => expect(guessKind(words)).toBe(kind));
});

describe("what is stored", () => {
  it.each([["2026-02-30", false], ["2024-02-29", true], ["2026-2-1", false], ["1700-01-01", false], ["", false]])("date %s is real: %s", (s, ok) => expect(isDate(s)).toBe(ok));
  it("refuses part cents, negative and huge amounts", () => {
    for (const amount of [-1, 10.5, 1e10]) expect(Doc.safeParse({ ...make(), lines: [{ id: "a", kind: "casket", provider: "funeral", amount }] }).success).toBe(false);
  });
  it("gives the engine no name, address or note", () => {
    expect(JSON.stringify(toCase(make({ notes: "PRIVATE", street: "PRIVATE" })))).not.toMatch(/PRIVATE|Walter|Brandt/);
  });
});

describe("the history in words", () => {
  it("names what changed and by how much", () => {
    const a = make(), b = make({ lines: [{ ...a.lines[0], amount: 3900_00 }, a.lines[1]], spouse: "none" });
    const words = say(a, b).join(". ");
    expect(words).toContain("$4,000"); expect(words).toContain("$3,900");
    expect(say(a, a)).toEqual([]);
  });
});

describe("printed papers", () => {
  const papers = async (d: Doc, what: "state" | "va" | "ssa" | "bill" | "family", numbers = {}) => print(what, d, home, today, numbers, []);
  const all = async (bytes: Uint8Array) => { const pdf = await PDFDocument.load(bytes); return pdf.getPageCount(); };
  it("prints every paper in every state we cover, and one we don't", async () => {
    for (const state of ["WI", "IN", "CO", "PA", "MA", "OH"]) for (const what of ["state", "va", "ssa", "bill", "family"] as const) {
      if (state === "OH" && what === "state") continue;
      const out = await papers(make({ state, enrolled: { WI: "ebd", IN: "a", CO: "medicaid", PA: "ssi", MA: "ssi" }[state] ?? "" }), what);
      expect([state, what, await all(out.pdf)]).toEqual([state, what, expect.toSatisfy((n: number) => n >= 1)]);
    }
  }, 60_000);
  it("copes with letters the form's font does not have", async () => {
    expect(await all((await papers(make({ first: "Łukasz", last: "Nguyễn 王", notes: "😀" }), "va")).pdf)).toBeGreaterThan(1);
  });
  it("fills Wisconsin's own form when the blank is here, and a claim sheet when it is not", async () => {
    const have = !!(await blankForm("WI").catch(() => null)), out = await papers(make(), "state", { ssn: "123-45-6789" });
    expect(out.filled).toBe(have);
    expect(out.name).toMatch(/\.pdf$/);
  });
  it("lists what is still blank, and asks for private numbers only at print time", () => {
    const d = make(), f = formsFor(d, home, plan(toCase(d), today)).find((x) => x.id === "va")!;
    expect(f.missing.length).toBeGreaterThan(0);
    expect(f.privateAsks).toContain("ssn");
    expect(Object.keys(Doc.shape).join()).not.toMatch(/ssn|social/i);
  });
});
