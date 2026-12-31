"use client";
import { useId } from "react";
import { Field, Form } from "./form";
import { send } from "./send";
export function ContactForm() {
  const id = useId();
  return <Form button="Send message" action={async (v, f) => { await send("/api/contact", v); f.reset(); return "Your message is sent."; }}>
    <Field label="Your name" name="name" autoComplete="name" maxLength={100} /><Field label="Email" name="email" type="email" autoComplete="email" />
    <p data-part="field"><label htmlFor={id}>Message</label><textarea id={id} name="text" required maxLength={4000} /></p></Form>;
}
