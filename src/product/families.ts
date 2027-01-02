/** Families and the funeral home's details, always inside one workspace. */
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Workspace } from "../server/workspace.ts";
import { today } from "../server/zone.ts";
import { describe } from "./describe.ts";
import { type Doc, fullName, Home, readDoc } from "./doc.ts";
import type { Finished } from "./finished.ts";
import { RULES } from "./moved.ts";

export type FamilyRow = { id: string; name: string; died: string; state: string; closed: number; version: number; doc: string; created_at: string; updated_at: string; finished_as: "closed" | "sent" | null; /** Which version of our rules the family was first saved under. */ rules: number } & Finished;
export type Family = Omit<FamilyRow, "doc" | "closed"> & { doc: Doc; closed: boolean };
type Before = { id: string; number: number; doc: string; what: string; user_name: string; created_at: string };
export type Message = { id: string; text: string; read_at: string | null; created_at: string };

export const open = (r: FamilyRow): Family => ({ id: r.id, name: r.name, died: r.died, state: r.state, version: r.version, created_at: r.created_at, updated_at: r.updated_at, closed: !!r.closed, finished_at: r.finished_at, finished_as: r.finished_as, rules: r.rules, doc: readDoc(JSON.parse(r.doc)) });
const columns = (doc: Doc) => ({ name: fullName(doc), died: doc.died, state: doc.state, doc: JSON.stringify(doc) });
/** Why only an owner can delete a family. */
export const why = (f: Pick<Family, "finished_as">) => (f.finished_as === "sent" ? "A claim for this family was marked as sent." : "This family was closed once.");
/** The day of death can't be after today in the workspace's own zone. */
export function assertPast(ws: { id: string }, died: string) {
  if (died > today(ws)) throw new Oops(400, "The date of death can't be after today.");
}
const NAME = "That family";

export const addFamily = (data: Scoped, doc: Doc) => open(data.insert<FamilyRow>("family", { ...columns(doc), rules: RULES }));
export const getFamily = (data: Scoped, id: string) => open(data.get<FamilyRow>("family", id, NAME));
export const listFamilies = (data: Scoped) => data.list<FamilyRow>("family", { desc: true, limit: 6000 }).map(open);

/** Saves a change if nobody else changed the family first, and keeps the version before it. */
export function saveFamily(ws: Workspace, id: string, version: number, doc: Doc): Family {
  return db().transaction(() => {
    const old = getFamily(ws.data, id);
    if (old.version !== version) throw new Oops(409, "Someone else changed this family while you had it open. Reload to see their change, then make yours again.", "stale");
    // A family from before this check can have a later day. It still opens, and everything else in it can change.
    if (doc.died !== old.doc.died) assertPast(ws, doc.died);
    const what = describe(old.doc, doc);
    if (!what.length) return old;
    ws.data.insert("family_before", { family_id: id, number: old.version, doc: JSON.stringify(old.doc), what: what.join(". "), user_name: ws.userName });
    // A family that was finished once keeps every version.
    if (!old.finished_at) db().prepare("delete from family_before where workspace_id = ? and family_id = ? and number <= ?").run(ws.id, id, old.version - 200);
    ws.data.update("family", id, { ...columns(doc), version: old.version + 1 }, NAME);
    // Read again, because the database may have marked it as finished.
    const now = getFamily(ws.data, id);
    ws.record("family.changed", now.name, undefined, what.join(". "));
    return now;
  }).immediate();
}

/** The newest change first. `made_by` is set on a change that Undo took back after the family was finished once. */
export type Change = Omit<Before, "doc"> & { made_by: string | null; made_at: string | null };
export const changesTo = (ws: Workspace, id: string) =>
  db().prepare(`select id, number, what, user_name, created_at, null made_by, null made_at from family_before where workspace_id = @ws and family_id = @id
    union all select id, number, what, user_name, created_at, made_by, made_at from family_undone where workspace_id = @ws and family_id = @id order by number desc limit 200`).all({ ws: ws.id, id }) as Change[];

/** Puts the family back to how it was before its last change. Undoing again goes one step further back. After a family was finished once, the version it replaces stays in the history. */
export function undo(ws: Workspace, id: string, version: number): Family {
  return db().transaction(() => {
    const now = getFamily(ws.data, id);
    if (now.version !== version) throw new Oops(409, "Someone else changed this family while you had it open. Reload to see their change.", "stale");
    if (now.closed) throw new Oops(409, "This family is closed. Open it again first, then undo.", "closed");
    const last = db().prepare("select * from family_before where workspace_id = ? and family_id = ? order by number desc limit 1").get(ws.id, id) as Before | undefined;
    if (!last) throw new Oops(400, "There is nothing to undo.");
    ws.data.remove("family_before", last.id);
    if (now.finished_at) ws.data.insert("family_undone", { family_id: id, number: now.version, doc: JSON.stringify(now.doc), what: last.what, made_by: last.user_name, made_at: last.created_at, user_name: ws.userName });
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
