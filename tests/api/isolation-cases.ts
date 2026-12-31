import { blank, Doc } from "@/product/doc";
import { pdf, type Person, upload } from "./helpers";

export const walter = { first: "Walter", last: "SECRET-A", died: "2026-11-10", state: "WI" };
const family = async (p: Person) => `/api/families/${(await p.ok("POST", "/api/families", walter)).family.id}`;
const doc = Doc.parse({ ...blank, ...walter, first: "Stolen" });

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/files/[id]/for-good": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}/for-good` },
  "/api/families/[id]": { make: family, change: { version: 1, doc, closed: true } },
  "/api/families/[id]/changes": { make: async (p) => `${await family(p)}/changes` },
  "/api/families/[id]/print": { make: async (p) => `${await family(p)}/print`, change: { what: "family" } },
  "/api/families/[id]/read": { make: async (p) => `${await family(p)}/read` },
  "/api/families/[id]/undo": { make: async (p) => `${await family(p)}/undo`, change: { version: 1 } },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/contact", "/api/billing/webhook", "/api/shared/[token]"];
