/** Families and the funeral home's details, always inside one workspace. */
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Workspace } from "../server/workspace.ts";
import { describe } from "./describe.ts";
import { type Doc, fullName, Home, readDoc } from "./doc.ts";

export type FamilyRow = { id: string; name: string; died: string; state: string; closed: number; version: number; doc: string; created_at: string; updated_at: string };
export type Family = Omit<FamilyRow, "doc" | "closed"> & { doc: Doc; closed: boolean };
type Before = { id: string; number: number; doc: string; what: string; user_name: string; created_at: string };
export type Message = { id: string; text: string; read_at: string | null; created_at: string };

export const open = (r: FamilyRow): Family => ({ id: r.id, name: r.name, died: r.died, state: r.state, version: r.version, created_at: r.created_at, updated_at: r.updated_at, closed: !!r.closed, doc: readDoc(JSON.parse(r.doc)) });
const columns = (doc: Doc) => ({ name: fullName(doc), died: doc.died, state: doc.state, doc: JSON.stringify(doc) });
const NAME = "That family";

export const addFamily = (data: Scoped, doc: Doc) => open(data.insert<FamilyRow>("family", columns(doc)));
export const getFamily = (data: Scoped, id: string) => open(data.get<FamilyRow>("family", id, NAME));
export const listFamilies = (data: Scoped) => data.list<FamilyRow>("family", { desc: true, limit: 6000 }).map(open);

/** Saves a change if nobody else changed the family first, and keeps the version before it. */
export function saveFamily(ws: Workspace, id: string, version: number, doc: Doc): Family {
  return db().transaction(() => {
    const old = getFamily(ws.data, id);
    if (old.version !== version) throw new Oops(409, "Someone else changed this family while you had it open. Reload to see their change, then make yours again.", "stale");
    const what = describe(old.doc, doc);
    if (!what.length) return old;
    ws.data.insert("family_before", { family_id: id, number: old.version, doc: JSON.stringify(old.doc), what: what.join(". "), user_name: ws.userName });
    db().prepare("delete from family_before where workspace_id = ? and family_id = ? and number <= ?").run(ws.id, id, old.version - 200);
    const now = open(ws.data.update<FamilyRow>("family", id, { ...columns(doc), version: old.version + 1 }, NAME));
    ws.record("family.changed", now.name, undefined, what.join(". "));
    return now;
  }).immediate();
}

export const changesTo = (ws: Workspace, id: string) =>
  db().prepare("select id, number, what, user_name, created_at from family_before where workspace_id = ? and family_id = ? order by number desc limit 200").all(ws.id, id) as Omit<Before, "doc">[];

/** Puts the family back to how it was before its last change. Undoing again goes one step further back. */
export function undo(ws: Workspace, id: string, version: number): Family {
  return db().transaction(() => {
    const now = getFamily(ws.data, id);
    if (now.version !== version) throw new Oops(409, "Someone else changed this family while you had it open. Reload to see their change.", "stale");
    const last = db().prepare("select * from family_before where workspace_id = ? and family_id = ? order by number desc limit 1").get(ws.id, id) as Before | undefined;
    if (!last) throw new Oops(400, "There is nothing to undo.");
    ws.data.remove("family_before", last.id);
    const back = open(ws.data.update<FamilyRow>("family", id, { ...columns(readDoc(JSON.parse(last.doc))), version: now.version + 1 }, NAME));
    ws.record("family.undone", back.name, last.what);
    return back;
  }).immediate();
}

export const getHome = (data: Scoped, workspaceId: string): Home => Home.parse(JSON.parse(data.find<{ doc: string }>("home", workspaceId)?.doc ?? "{}"));
export function saveHome(ws: { id: string; data: Scoped }, home: Home) {
  if (ws.data.find("home", ws.id)) ws.data.update("home", ws.id, { doc: JSON.stringify(home) });
  else ws.data.insert("home", { id: ws.id, doc: JSON.stringify(home) });
}
export const messagesOf = (workspaceId: string, familyId: string) =>
  db().prepare("select id, text, read_at, created_at from family_message where workspace_id = ? and family_id = ? order by created_at desc limit 100").all(workspaceId, familyId) as Message[];
/** How many messages from families nobody has marked as read yet. */
export const unread = (workspaceId: string) => new Map((db().prepare("select family_id, count(*) n from family_message where workspace_id = ? and read_at is null group by family_id").all(workspaceId) as { family_id: string; n: number }[]).map((r) => [r.family_id, r.n]));
