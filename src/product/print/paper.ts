/** Plain printed pages: headings, rows of answers, tables and signature lines. */
import { PDFDocument, type PDFFont, type PDFPage, StandardFonts, rgb } from "pdf-lib";

const swaps: Record<string, string> = { Ł: "L", ł: "l", Đ: "D", đ: "d", ı: "i", "\u00a0": " ", "\t": " ", "\n": " ", "\r": " " };
const winAnsi = /^[\x20-\x7e\xa1-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]$/;
/** The standard PDF fonts know western letters only. Others lose their accent, and anything else becomes a question mark that a person can fix. */
export const letters = (s: string) => [...s].map((c) => (winAnsi.test(c) ? c : swaps[c] ?? (() => { const base = c.normalize("NFD")[0]; return winAnsi.test(base) ? base : /\p{M}/u.test(c) ? "" : "?"; })())).join("");

const W = 612, H = 792, M = 54;
const ink = rgb(0.16, 0.13, 0.2), soft = rgb(0.36, 0.33, 0.4), line = rgb(0.72, 0.69, 0.76);

export class Paper {
  pdf: PDFDocument; page!: PDFPage; y = 0;
  text: PDFFont; bold: PDFFont; foot: string;
  constructor(pdf: PDFDocument, text: PDFFont, bold: PDFFont, foot: string) { this.pdf = pdf; this.text = text; this.bold = bold; this.foot = letters(foot); this.newPage(); }
  static async start(foot: string, into?: PDFDocument) {
    const pdf = into ?? (await PDFDocument.create());
    return new Paper(pdf, await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold), foot);
  }
  newPage() {
    this.page = this.pdf.addPage([W, H]); this.y = H - M;
    this.page.drawText(this.foot, { x: M, y: 30, size: 8, font: this.text, color: soft });
  }
  need(h: number) { if (this.y - h < 52) this.newPage(); }
  private wrap(s: string, font: PDFFont, size: number, width: number) {
    const out: string[] = [];
    for (const para of s.split("\n")) {
      let row = "";
      for (let word of letters(para).split(" ")) {
        while (font.widthOfTextAtSize(word, size) > width) { // a word longer than the line, such as an address on the web
          let k = word.length; while (k > 1 && font.widthOfTextAtSize(word.slice(0, k), size) > width) k--;
          if (row) { out.push(row); row = ""; }
          out.push(word.slice(0, k)); word = word.slice(k);
        }
        const next = row ? `${row} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width) { out.push(row); row = word; } else row = next;
      }
      out.push(row);
    }
    return out;
  }
  write(s: string, { size = 10.5, bold = false, x = M, width, gap = 5, color = ink }: { size?: number; bold?: boolean; x?: number; width?: number; gap?: number; color?: typeof ink } = {}) {
    const font = bold ? this.bold : this.text;
    for (const row of this.wrap(s, font, size, width ?? W - M - x)) { this.need(size * 1.4); this.y -= size * 1.35; this.page.drawText(row, { x, y: this.y, size, font, color }); }
    this.y -= gap;
  }
  title(s: string, under?: string) { this.write(s, { size: 19, bold: true, gap: 3 }); if (under) this.write(under, { color: soft, gap: 8 }); }
  head(s: string) { this.need(60); this.y -= 10; this.write(s, { size: 12.5, bold: true, gap: 3 }); this.rule(); this.y -= 3; }
  rule() { this.page.drawLine({ start: { x: M, y: this.y }, end: { x: W - M, y: this.y }, thickness: 0.7, color: line }); }
  /** A question and its answer. A blank answer leaves a line to write on. */
  row(label: string, value: string) {
    const left = this.wrap(label, this.text, 9.5, 170), right = value ? this.wrap(value, this.bold, 10.5, W - 2 * M - 185) : [];
    const h = Math.max(left.length, right.length, 1) * 14 + 4;
    this.need(h); const top = this.y;
    left.forEach((r, i) => this.page.drawText(r, { x: M, y: top - 12 - i * 14, size: 9.5, font: this.text, color: soft }));
    right.forEach((r, i) => this.page.drawText(r, { x: M + 185, y: top - 12 - i * 14, size: 10.5, font: this.bold, color: ink }));
    if (!right.length) this.page.drawLine({ start: { x: M + 185, y: top - 14 }, end: { x: W - M, y: top - 14 }, thickness: 0.6, color: line });
    this.y = top - h;
  }
  money(label: string, value: string, strong = false) {
    const font = strong ? this.bold : this.text;
    const rows = this.wrap(label, font, 10.5, W - 2 * M - 110);
    this.need(rows.length * 14 + 4); const top = this.y;
    rows.forEach((r, i) => this.page.drawText(r, { x: M, y: top - 12 - i * 14, size: 10.5, font, color: ink }));
    this.page.drawText(value, { x: W - M - font.widthOfTextAtSize(value, 10.5), y: top - 12, size: 10.5, font, color: ink });
    this.y = top - rows.length * 14 - 4;
  }
  tick(s: string) {
    this.need(18); this.page.drawRectangle({ x: M, y: this.y - 13, width: 9, height: 9, borderColor: soft, borderWidth: 0.9 });
    this.write(s, { x: M + 18, gap: 4 });
  }
  sign(who: string) {
    this.need(58); this.y -= 34;
    this.page.drawLine({ start: { x: M, y: this.y }, end: { x: 370, y: this.y }, thickness: 0.7, color: ink });
    this.page.drawLine({ start: { x: 400, y: this.y }, end: { x: W - M, y: this.y }, thickness: 0.7, color: ink });
    this.page.drawText(letters(who), { x: M, y: this.y - 12, size: 9, font: this.text, color: soft });
    this.page.drawText("Date", { x: 400, y: this.y - 12, size: 9, font: this.text, color: soft });
    this.y -= 18;
  }
}
