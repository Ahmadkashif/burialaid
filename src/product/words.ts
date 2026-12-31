/** The plain word for every choice. One place, so the screen, the history and the forms agree. */
import type { FundId, LineKind, Payer, Provider } from "../engine/index.ts";

export const kindName: Record<LineKind, string> = {
  services: "Funeral director's services", care: "Care and preparation", transfer: "Bringing them to the funeral home", casket: "Casket or container", cremation: "Cremation", urn: "Urn", vault: "Vault or grave liner",
  opening: "Opening and closing the grave", plot: "Plot, niche or crypt", marker: "Headstone or marker", transport: "Taking them to the burial place", certificates: "Death certificates", flowers: "Flowers",
  obituary: "Newspaper notice", clergy: "Clergy or music", clothing: "Clothing", coroner: "Coroner or medical examiner fee", other: "Something else",
};
export const providerName: Record<Provider, string> = { funeral: "Funeral home", cemetery: "Cemetery", crematory: "Crematory", outside: "Outside company" };
/** Who usually bills for each thing. A starting point that the arranger can change. */
export const usualProvider = (k: LineKind): Provider => (["opening", "plot", "marker"].includes(k) ? "cemetery" : ["flowers", "obituary", "clergy", "certificates", "coroner"].includes(k) ? "outside" : "funeral");
export const payerName: Record<Payer, string> = { family: "Relatives or friends", spouse: "The spouse", estate: "Money they left", trust: "Prepaid funeral or burial trust", insurance: "Life or burial insurance", lodge: "Lodge, union or church fund", fundraiser: "Fundraiser", discount: "Your discount" };
export const towardName = { funeral: "Funeral bill", cemetery: "Cemetery bill", extras: "Flowers, notices, clothing or clergy" } as const;
export const fundShort: Record<FundId, string> = { state: "State burial aid", "va-burial": "VA burial", "va-plot": "VA plot", "va-transport": "VA transport", ssa: "Social Security" };
export const usStates: [string, string][] = "AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming"
  .split(",").map((s) => [s.slice(0, 2), s.slice(3)]);
export const stateName = (code: string) => usStates.find(([c]) => c === code)?.[1] ?? code;

/** Guesses the kind of charge from the words on a bill. */
const hints: [RegExp, LineKind][] = [
  [/coroner|medical examiner/i, "coroner"], [/vault|liner|grave box|outer burial/i, "vault"], [/open|clos|interment|inurnment|grave ?dig/i, "opening"], [/plot|niche|crypt|lot\b|grave space|mausoleum/i, "plot"],
  [/stone|marker|monument|plaque/i, "marker"], [/cremat/i, "cremation"], [/\burn\b/i, "urn"], [/casket|coffin|container/i, "casket"], [/flower|floral|wreath/i, "flowers"], [/obit|newspaper|notice/i, "obituary"],
  [/clergy|priest|pastor|minister|rabbi|imam|music|organist|honorari/i, "clergy"], [/cloth|suit|dress/i, "clothing"], [/certificat|permit/i, "certificates"], [/removal|transfer|first call/i, "transfer"],
  [/hearse|limo|transport|shipping|mileage/i, "transport"], [/embalm|prepar|bath|cosmet|refriger|dressing|care/i, "care"], [/service|staff|director|facilit|visitation|viewing|ceremony/i, "services"],
];
export const guessKind = (s: string): LineKind => hints.find(([re]) => re.test(s))?.[1] ?? "other";

/** Reads lines pasted from a spreadsheet or a bill: words, then an amount at the end. */
export function readPasted(textIn: string): { label: string; amount: number; kind: LineKind }[] {
  return textIn.split(/\r?\n/).flatMap((row) => {
    const m = /^(.*?)[\s,;\t:|]*\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*"?\s*$/.exec(row.replace(/"/g, " ").trim());
    if (!m) return [];
    const label = m[1].replace(/[.\s,;:$|]+$/, "").trim(), amount = Math.round(Number(m[2].replaceAll(",", "")) * 100);
    return !label || !amount || /^(sub ?)?total|balance|amount due/i.test(label) ? [] : [{ label: label.slice(0, 120), amount, kind: guessKind(label) }];
  });
}
