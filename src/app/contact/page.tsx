import type { Metadata } from "next";
import { ContactForm } from "@/client/contact-form";
import { Gate } from "@/site/frame";
export const metadata: Metadata = { title: "Contact", description: "Write to Burialaid." };
export default function Page() { return <Gate title="Write to us"><p>A question, a mistake in a rule, or a state you need. Please don&apos;t include a family&apos;s private details.</p><ContactForm /></Gate>; }
