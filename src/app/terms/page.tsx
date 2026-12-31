import type { Metadata } from "next";
import { Site } from "@/site/frame";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Burialaid." };
export default function Page() {
  return <Site><div className="wrap page"><h1>Terms</h1><div className="prose" style={{ marginTop: "1rem" }}>
    <p>Last changed December 31, 2026.</p>
    <h2>What Burialaid does</h2><p>It works out what published burial funds should pay and fills in claim papers from what you type. It is not legal, tax or benefits advice. We are not a government agency. The agency decides every claim.</p>
    <h2>Your part</h2><p>Check every figure and form before you sign or send it. Enter only what is true. Have the family&apos;s permission to enter their details. Follow the price rules for funeral homes, including the FTC Funeral Rule. Never change an order without the family&apos;s agreement.</p>
    <h2>Accounts</h2><p>Keep your password private. You are responsible for the people you invite. Don&apos;t try to reach another workspace or overload the service.</p>
    <h2>Trial and payment</h2><p>The trial is free. A paid plan is charged each month until you cancel, and cancelling stops the next charge. After a trial or plan ends you can read, print and download your data.</p>
    <h2>Mistakes and limits</h2><p>Rules change, and we may get one wrong. Each figure shows the source and the day we read it. As far as the law allows, we are not responsible for a claim that is refused, late or paid at another amount, and what we owe you is limited to what you paid us in the last 12 months.</p>
    <h2>Ending</h2><p>You can delete your workspace at any time. We may close an account that breaks these terms, and will let you download your data first unless the law stops us.</p></div></div></Site>;
}
