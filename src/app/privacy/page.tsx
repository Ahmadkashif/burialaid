import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/site/frame";
export const metadata: Metadata = { title: "Privacy", description: "What Burialaid keeps about funeral homes and families, and what it never keeps." };
export default function Page() {
  return <Site><div className="wrap page"><h1>Privacy</h1><div className="prose" style={{ marginTop: "1rem" }}>
    <p>Last changed December 31, 2026.</p>
    <h2>What we keep</h2><p>For your account: your name, email, a scrambled form of your password, and your sign-ins with their internet address and browser. For your workspace: its time zone. For each family: what you type in, the papers you upload, messages from the family&apos;s page, and a history of changes. We hold family details for the funeral home, which decides what goes in and when it is deleted.</p>
    <h2>What we never keep</h2><p>Social Security, Medicaid and bank account numbers typed when printing. They are used for that one PDF and are not saved or logged. Please don&apos;t type them in notes. Papers you upload may show them, so upload only what the claim needs.</p>
    <h2>Who can see it</h2><p>The people you invite to your workspace. Anyone holding a family&apos;s private link can see that family&apos;s page until it expires or you switch it off. We don&apos;t sell data, show adverts or use tracking cookies. The one cookie keeps you signed in.</p>
    <h2>Other companies</h2><p>Our hosting and email companies handle data for us. If you pay by card, Stripe handles the payment and we never see the card number. Family details are not sent to any AI service.</p>
    <h2>Sample workspaces</h2><p>They are deleted after 24 hours. Please don&apos;t put a real family in one.</p>
    <h2>Your choices</h2><p>Download or delete your workspace in settings, and your account on the account page. Deleting removes it from the live system straight away. Backups are overwritten in time.</p>
    <h2>Questions</h2><p><Link href="/contact">Write to us</Link>. A family should ask their funeral home first, since it holds their file.</p></div></div></Site>;
}
