import { z } from "zod";
import { addressOf, answer } from "@/server/api";
import { sendMail } from "@/server/email";
import { env } from "@/server/env";
import { Oops } from "@/server/errors";
import { limit } from "@/server/limit";

const Note = z.object({ name: z.string().trim().min(1, "Add your name").max(100), email: z.email("Enter an email address we can answer").max(200), text: z.string().trim().min(1, "Write your message first").max(4000) });
/** The contact page. Goes to CONTACT_EMAIL, or to the outbox until that and SMTP_URL are set. */
export const POST = (req: Request) => answer(req, async () => {
  limit(`contact:${addressOf(req.headers)}`, 5, 3600);
  const raw = await req.text();
  if (raw.length > 20_000) throw new Oops(413, "That message is too long.");
  const { name, email, text } = Note.parse(JSON.parse(raw || "{}"));
  const out = await sendMail({ to: env.named("CONTACT_EMAIL") ?? "owner@example.com", subject: "Message from the website", text: `${name} <${email}> wrote:\n\n${text}` });
  if (out === "failed") throw new Oops(502, "Your message did not go through. Please try again later.");
  return { ok: true };
});
