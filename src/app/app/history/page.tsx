import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";
import { timeOf } from "@/product/clock";
import { long } from "@/engine";

const words: Record<string, string> = { "family.added": "added a family", "family.changed": "changed", "family.undone": "undid a change to", "family.wrote": "sent a message about", "family.printed": "printed a claim for", "family.closed": "closed", "family.reopened": "opened again", "family.deleted": "deleted", "home.changed": "changed the funeral home details of", "file.added": "added", "file.deleted": "deleted", "file.removed": "removed for good", "link.made": "made a private link:", "link.renewed": "renewed a private link:", "link.stopped": "switched off a private link:", "workspace.zone": "changed the time zone to", "workspace.exported": "downloaded everything", "member.invited": "invited", "member.joined": "joined as", "member.role": "changed the role of", "member.left": "no longer includes", "invitation.cancelled": "cancelled the invitation to", "workspace.created": "set up", "workspace.renamed": "renamed the workspace to" };
export const metadata: Metadata = { title: "History" };

export default async function Page() {
  const ws = await pageWorkspace();
  return (
    <>
      <h1>History</h1>
      <p style={{ margin: ".5rem 0 1rem" }}>The last 200 changes by anyone in your workspace. The full record is in the download on the settings page.</p>
      <ul className="changes" style={{ maxWidth: "46rem" }}>{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><p style={{ overflowWrap: "anywhere" }}>{h.user_name} {words[h.action] ?? h.action.replace(".", " ")}{h.subject && ` ${h.subject}`}</p><small className="soft"><time dateTime={h.at}>{long(dayOf(ws, h.at))}, {timeOf(ws, h.at)}</time></small></li>
      ))}</ul>
    </>
  );
}
