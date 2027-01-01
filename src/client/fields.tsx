"use client";
import { type ReactNode, useEffect, useId, useState } from "react";
import { isDate } from "@/product/doc";

const show = (c: number) => (c ? (c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0 }) : "");
export const readMoney = (s: string) => { const t = s.replace(/[$,\s]/g, ""); return t === "" ? 0 : /^\d{1,7}(\.\d{0,2})?$/.test(t) ? Math.round(Number(t) * 100) : null; };

/** Dollars typed by a person, cents given to the rest. Saves when they leave the box. */
export function Money({ label, value, onChange, hideLabel }: { label: string; value: number; onChange: (cents: number) => void; hideLabel?: boolean }) {
  const id = useId(), [text, setText] = useState(show(value)), [bad, setBad] = useState(false);
  useEffect(() => setText(show(value)), [value]);
  const done = () => { const n = readMoney(text); setBad(n === null); if (n !== null) { setText(show(n)); if (n !== value) onChange(n); } };
  const input = <input id={id} className="money" inputMode="decimal" value={text} placeholder="0" aria-invalid={bad} aria-describedby={bad ? `${id}-e` : undefined} aria-label={hideLabel ? label : undefined} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === "Enter" && done()} />;
  const error = bad && <small id={`${id}-e`} role="alert">Enter dollars, like 1250 or 1,250.50</small>;
  return hideLabel ? <span>{input}{error}</span> : <div className="field"><label htmlFor={id}>{label}</label>{input}{error}</div>;
}

export function Text({ label, value, onChange, hint, type = "text", max = 120, hideLabel, area, placeholder, last }: { label: string; value: string; onChange: (v: string) => void; hint?: string; type?: "text" | "date" | "email" | "tel"; max?: number; hideLabel?: boolean; area?: boolean; placeholder?: string; /** For a date: the last day to take, and what to say about a later one. */ last?: { day: string; say: string } }) {
  const id = useId(), [text, setText] = useState(value), [bad, setBad] = useState("");
  useEffect(() => setText(value), [value]);
  const done = () => { const v = text.trim(), wrong = type !== "date" || v === "" || v === value ? "" : !isDate(v) ? "Enter a real date" : last && v > last.day ? last.say : ""; setBad(wrong); if (!wrong && v !== value) onChange(v); };
  const props = { id, value: text, maxLength: type === "date" ? undefined : max, placeholder, "aria-label": hideLabel ? label : undefined, "aria-describedby": hint ? `${id}-h` : undefined, onBlur: done, onChange: (e: { target: { value: string } }) => setText(e.target.value) };
  const input = area ? <textarea {...props} /> : <input type={type} max={type === "date" ? last?.day : undefined} {...props} />;
  if (hideLabel) return input;
  return <div className="field"><label htmlFor={id}>{label}</label>{input}{hint && <small id={`${id}-h`}>{hint}</small>}{bad && <small role="alert">{bad}</small>}</div>;
}

export function Pick<T extends string>({ label, value, options, onChange, hideLabel }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; hideLabel?: boolean }) {
  const id = useId();
  const box = <select id={id} value={value} aria-label={hideLabel ? label : undefined} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>;
  return hideLabel ? box : <div className="field"><label htmlFor={id}>{label}</label>{box}</div>;
}

/** One question with its answers in view. */
export function Ask<T extends string>({ title, hint, value, options, onChange, children }: { title: string; hint?: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; children?: ReactNode }) {
  const name = useId();
  return (
    <fieldset className="question"><legend>{title}</legend>{hint && <small>{hint}</small>}
      <div className="options">{options.map(([v, t]) => <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />{t}</label>)}</div>{children}
    </fieldset>
  );
}
