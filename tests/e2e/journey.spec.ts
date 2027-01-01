import { expect, type Page, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFileSync } from "node:fs";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});
const saved = (page: Page) => expect(page.getByText("Saved", { exact: true })).toBeVisible();
const tab = async (page: Page, name: string) => { await page.getByRole("tab", { name }).click(); await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true"); };
/** The day here, which is where the browser is too. */
const day = (ago: number) => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate() - ago)).toISOString().slice(0, 10); };
async function addFamily(page: Page, first: string, last: string, state = "WI") {
  await page.goto("/app/new");
  await page.getByLabel("First name of the person who died").fill(first);
  await page.getByLabel("Last name").fill(last);
  await page.getByLabel("Date of death").fill(day(5));
  await page.getByLabel("State they lived in").selectOption(state);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `${first} ${last}` })).toBeVisible();
}
const answer = (page: Page, question: string, choice: string) => page.getByRole("group", { name: question }).getByLabel(choice, { exact: true }).check();
const print = async (page: Page, button: string) => {
  const got = page.waitForEvent("download");
  await page.getByRole("button", { name: button }).first().click();
  const file = await got;
  return { name: file.suggestedFilename(), pdf: await PDFDocument.load(readFileSync(await file.path())) };
};

test("a stranger signs up, works out a real bill, prints the claims and comes back to it", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  const email = await signUp(page, "June", "Larkfield");
  await expect(page.getByRole("heading", { name: "No families yet" })).toBeVisible();
  await page.getByRole("link", { name: "Add details" }).click();
  await page.getByLabel("Funeral home name").fill("Larkfield Funeral Home");
  await page.getByLabel("State, two letters").fill("WI");
  await page.getByLabel("Phone").fill("414-555-0110");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Saved. They will be on every form")).toBeVisible();

  await addFamily(page, "Ada", "Moss");
  await page.getByLabel("Date of burial or cremation").fill(day(1));
  await page.getByLabel("What help were they getting").selectOption({ label: "SSI or the Wisconsin SSI supplement" });
  await answer(page, "Is there a husband or wife?", "Yes, lived together");
  await answer(page, "Did they work, or get Social Security", "Yes");
  await answer(page, "Did they serve in the U.S. military?", "No");
  await answer(page, "Where will they rest?", "A cemetery or niche");
  await saved(page);
  await checkPage(page);
  await page.getByRole("button", { name: "See the bill and the funds" }).click();

  // A bill pasted in, $200 over the limit.
  await page.getByRole("button", { name: "Paste a bill" }).click();
  await page.getByLabel("One charge on each line").fill("Professional services  3,000\nOak casket  $1,700.00\nOpening the grave, 700\nTotal 5400");
  await page.getByRole("button", { name: "Add 3 charges, $5,400" }).click();
  const left = page.locator("[data-left]");
  await expect(left).toHaveText("$4,445"); // the cemetery's $700 and Social Security's $255
  await expect(page.getByRole("heading", { name: "Choose $200 less, and Wisconsin pays $1,500" })).toBeVisible();
  await checkPage(page);
  await page.getByRole("button", { name: /Bring .Oak casket. down to \$1,500/ }).click();
  await expect(left).toHaveText("$2,745");
  await saved(page);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(left).toHaveText("$4,445");
  await page.getByLabel("Line 2, Oak casket, dollars").fill("1500");
  await page.getByLabel("Line 2, Oak casket, dollars").blur();
  await expect(left).toHaveText("$2,745");
  await page.getByLabel("Line 1, Professional services, dollars").fill("abc");
  await page.getByLabel("Line 1, Professional services, dollars").blur();
  await expect(page.getByText("Enter dollars, like 1250")).toBeVisible();
  await page.getByLabel("Line 1, Professional services, dollars").fill("3000");
  await page.getByLabel("Line 1, Professional services, dollars").blur();

  await tab(page, "Details");
  await page.getByLabel("Contact's first name").fill("Ruth");
  await page.getByLabel("Contact's last name").fill("Moss");
  await page.getByLabel("Contact's phone").fill("414-555-0123");
  await page.getByLabel("Contact's phone").blur();
  await saved(page);
  await checkPage(page);

  await tab(page, "Print and send");
  await expect(page.getByText(/answers are still blank/).first()).toBeVisible();
  await page.locator('input[type="file"]').first().setInputFiles({ name: "bill.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") });
  await expect(page.getByText("bill.png is added")).toBeVisible();
  await saved(page);
  await checkPage(page);
  const claim = await print(page, "Print the filled form");
  expect(claim.name).toMatch(/\.pdf$/);
  expect(claim.pdf.getPageCount()).toBeGreaterThan(2);
  await expect(page.getByText("Saved to your downloads")).toBeVisible();
  expect((await print(page, "Print a page for the family")).pdf.getPageCount()).toBe(1);

  // The office answers.
  await page.getByRole("button", { name: "I sent it today" }).first().click();
  await page.getByRole("button", { name: "State burial aid turned down" }).click();
  await saved(page);
  await tab(page, "Bill and funds");
  await expect(left).toHaveText("$4,945");
  await tab(page, "Changes");
  await expect(page.getByText("June,").first()).toBeVisible();

  // The family's private page.
  await tab(page, "For the family");
  await page.getByRole("button", { name: "Make a link" }).click();
  const url = await page.locator("[data-part=share] code").innerText();
  const other = await browser.newContext({ viewport: page.viewportSize()! }), visitor = await other.newPage();
  const res = await visitor.goto(url);
  await quietLink(other.request, url);
  expect(res!.headers()["x-robots-tag"]).toContain("noindex");
  await expect(visitor.getByRole("heading", { name: "Help with paying for Ada Moss's funeral" })).toBeVisible();
  await checkPage(visitor);
  await visitor.getByLabel("Your message").fill("We found the policy.");
  await visitor.getByRole("button", { name: "Send to the funeral home" }).click();
  await expect(visitor.getByText("Sent. They will see it")).toBeVisible();
  await page.goto("/app");
  await page.getByRole("link", { name: "1 new message" }).click();
  await expect(page.getByText("We found the policy.")).toBeVisible();
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByRole("button", { name: "Mark as read" })).toHaveCount(0);
  await page.getByRole("button", { name: "Switch off" }).click();
  await expect(page.getByRole("button", { name: "Make a link" })).toBeVisible();
  expect((await visitor.goto(url))!.status()).toBe(404);
  await other.close();

  // Out and in again: it is all still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await signIn(page, email);
  await page.getByRole("link", { name: "Ada Moss" }).click();
  await expect(left).toHaveText("$4,945");
  expect(errors).toEqual([]);
});

test("invite a colleague, reset a password, export and delete", async ({ page, browser }) => {
  const email = await signUp(page, "Owner", "Corner Home");
  await addFamily(page, "Ida", "Bell", "OH");
  await expect(page.getByText("We don't cover Ohio's own burial help yet")).toBeVisible();
  const guest = newEmail("guest");
  await page.goto("/app/settings");
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Home" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByRole("link", { name: "Ida Bell" })).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  // The zone came from the browser when the workspace was made. Only an owner can change it.
  const zone = page.getByRole("combobox", { name: "Time zone" });
  await page.goto("/app/settings"); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles"); await theirs.reload();
  await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await other.close();

  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("link", { name: "Ida Bell" })).toBeVisible();

  await page.goto("/app/history");
  await expect(page.getByText("Owner added a family Ida Bell")).toBeVisible();
  await expect(page.getByText("Owner changed the time zone to America/Los_Angeles")).toBeVisible();
  await expect(page.locator("time").first()).toHaveText(/^[A-Z][a-z]+ \d+, \d{4}, \d+:\d\d [AP]M P[SD]T$/);
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
});

test("the sample needs no account, and every screen of it is accessible", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Try it with a sample family" }).first().click();
  await page.waitForURL("**/app");
  await expect(page.getByText("These families are made up")).toBeVisible();
  await checkPage(page);
  // The list and each family's own page must name the same next step and date.
  const rows = await page.locator(".families > li").evaluateAll((all) => all.map((li) => ({ to: li.querySelector("a")!.getAttribute("href")!, next: li.querySelector(":scope > div:nth-child(2) > p:last-of-type")!.textContent!, when: li.querySelector(":scope > div:nth-child(2) > .tag")!.textContent!.split(", ").at(-1)! })));
  expect(rows).toHaveLength(3);
  for (const r of rows) { await page.goto(r.to); await expect(page.getByText(`Next: ${r.next}, ${r.when}.`)).toBeVisible(); }
  await page.goto("/app");
  await page.getByRole("link", { name: "Walter James Brandt" }).click();
  await expect(page.getByRole("heading", { name: "Choose $215 less, and Wisconsin pays $1,500" })).toBeVisible();
  for (const t of ["Questions", "Bill and funds", "Details", "Print and send", "For the family", "Changes"]) { await tab(page, t); await checkPage(page); }
});

test("a family can be worked by keyboard alone", async ({ page }) => {
  await signUp(page, "Keys");
  await addFamily(page, "Kay", "Lane");
  await page.getByRole("tab", { name: "Questions" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Bill and funds" })).toBeFocused();
  await page.getByRole("button", { name: "Add a charge" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Line 1, Something else, dollars").focus();
  await page.keyboard.type("4600");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-left]")).toHaveText("$4,600");
  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("button", { name: "Back to this bill" })).toBeVisible();
});

test("the home page's bill is worked out live", async ({ page }) => {
  await page.goto("/");
  const sum = page.locator(".sum");
  await page.getByLabel(/^Oak/).check();
  const over = await sum.innerText();
  await page.getByLabel(/^Pine/).check();
  const under = await sum.innerText();
  const n = (s: string) => Number(s.replace(/[$,]/g, ""));
  expect(n(over) - n(under)).toBe(1500 + 215);
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("an owner removes a wrong scan for good after it was taken off", async ({ page }) => {
  await signUp(page);
  await page.evaluate(async () => {
    const ask = async (path: string, method: string, body: unknown) => { const res = await fetch(path, body instanceof FormData ? { method, body } : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (!res.ok) throw new Error(`${path} ${res.status}`); return res.json(); };
    const form = new FormData(); form.set("file", new File(["%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"], "wrong-person.pdf", { type: "application/pdf" }));
    const { file: { id: file } } = await ask("/api/files", "POST", form), { family: r } = await ask("/api/families", "POST", { first: "Walter", last: "Hale", died: "2026-11-10", state: "WI" }), url = `/api/families/${r.id}`;
    const { family: held } = await ask(url, "PUT", { version: r.version, doc: { ...r.doc, papers: [{ name: "Death certificate", file }] } });
    await ask(url, "PUT", { version: held.version, doc: { ...held.doc, papers: [] } });
  });
  await page.goto("/app/files"); await checkPage(page);
  await page.getByRole("button", { name: "Remove for good" }).click();
  await expect(page.getByText("Undo won't bring it back.")).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Yes, remove for good" }).click();
  await expect(page.getByText("No papers yet.")).toBeVisible();
  await page.goto("/app/history"); await expect(page.getByText("removed for good a scan")).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/", "/how-it-works", "/funds", "/funds/wisconsin", "/funds/indiana", "/funds/colorado", "/funds/pennsylvania", "/funds/massachusetts", "/funds/va", "/funds/social-security", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await signUp(page);
  for (const path of ["/app", "/app/new", "/app/files", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});

test("a date of death after today is not taken, and the page says why", async ({ page }) => {
  await signUp(page); await addFamily(page, "Nora", "Sample");
  const died = page.getByLabel("Date of death"), say = page.getByText("The date of death can't be after today.");
  await died.fill(day(-1)); await died.blur(); await expect(say).toBeVisible(); await checkPage(page);
  await page.reload(); await expect(died).toHaveValue(day(5));
  await died.fill(day(0)); await died.blur(); await expect(say).toHaveCount(0); await saved(page);
  await page.reload(); await expect(died).toHaveValue(day(0));
});
