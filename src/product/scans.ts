/** Where a scan is kept, and how an owner gets a wrong one out of the history. */
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { deleteFile, fileInUse, getFile } from "../server/files.ts";
import type { Workspace } from "../server/workspace.ts";
import { readDoc } from "./doc.ts";

const shownBy = (workspaceId: string, file: string) => db().prepare("select name from family where workspace_id = ? and instr(doc, ?) > 0 limit 1").get(workspaceId, file) as { name: string } | undefined;

/** "record": a family shows it now. "history": it was taken off, and only Undo could bring it back. "loose": nothing holds it. */
export const scanIn = (workspaceId: string, file: string) => (shownBy(workspaceId, file) ? "record" : fileInUse(workspaceId, file) ? "history" : "loose");

/** Deletes a scan that no family shows any more, and takes it out of every older version, so Undo can't bring back a dead link. */
export function removeForGood(ws: Workspace, id: string) {
  db().transaction(() => {
    getFile(ws.id, id);
    if (ws.role !== "owner") throw new Oops(403, "Only an owner can remove a scan for good.", "owner_only");
    const shown = shownBy(ws.id, id);
    if (shown) throw new Oops(409, `${shown.name} still shows this scan. Take it off that family first.`);
    const older = (["family_before", "family_undone"] as const).flatMap((table) => (db().prepare(`select b.id, b.doc, r.name, r.closed from ${table} b join family r on r.id = b.family_id where b.workspace_id = ? and instr(b.doc, ?) > 0`).all(ws.id, id) as { id: string; doc: string; name: string; closed: number }[]).map((o) => ({ ...o, table })));
    const closed = older.find((o) => o.closed);
    if (closed) throw new Oops(409, `${closed.name} is closed, and its history holds this scan. Open that family again first.`);
    for (const o of older) {
      const doc = readDoc(JSON.parse(o.doc));
      for (const p of doc.papers) if (p.file === id) delete p.file;
      ws.data.update(o.table, o.id, { doc: JSON.stringify(doc) });
    }
    if (fileInUse(ws.id, id)) throw new Oops(409, "Something else still holds this scan, so it can't be removed.");
    deleteFile(ws.id, id);
    // A file's name often holds a person's name, so this line leaves it out.
    ws.record("file.removed", "a scan");
  }).immediate();
}
