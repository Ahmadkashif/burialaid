"use client";
import { useId, useMemo, useState } from "react";
import { type Case, curve, dollars, type Limit } from "@/engine";

const W = 640, H = 300, L = 12, R = 12, T = 34, B = 34;
/** What the family has left to find, at every size of one part of the bill. The step is where the state's money stops. */
export function Edge({ c, limit, today, who, children }: { c: Case; limit: Limit; today: string; who: string; children?: React.ReactNode }) {
  const [tryAt, setTry] = useState<number | null>(null);
  const id = useId();
  const now = limit.counted, cap = limit.cap;
  const from = Math.max(0, Math.floor(Math.min(now, cap) * 0.6 / 5000) * 5000), to = Math.ceil(Math.max(now, cap) * 1.18 / 5000) * 5000;
  const points = useMemo(() => {
    const xs = [...Array.from({ length: 49 }, (_, i) => Math.round(from + ((to - from) * i) / 48)), cap, cap + 1].sort((a, b) => a - b);
    return curve(c, limit, xs, today);
  }, [c, limit, from, to, cap, today]);
  const at = tryAt ?? now;
  const here = useMemo(() => curve(c, limit, [at], today)[0], [c, limit, at, today]);
  const top = Math.max(...points.map((p) => p.left), 1);
  const x = (v: number) => L + ((v - from) / (to - from)) * (W - L - R), y = (v: number) => H - B - (v / (top * 1.08)) * (H - T - B);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.bill).toFixed(1)} ${y(p.left).toFixed(1)}`).join("");
  const before = points.find((p) => p.bill === cap)!, after = points.find((p) => p.bill === cap + 1)!;
  const jump = after.left - before.left, sharp = jump > 100;
  const past = at > cap;
  const right = x(cap) > W * 0.6;
  return (
    <figure className="edge">
      <p className="edge-say small" aria-hidden="true">{who} stops at {dollars(cap)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Up to ${dollars(cap)} the family has ${dollars(before.left)} or less to find. ${sharp ? `One cent past it they have ${dollars(after.left)} to find.` : `Past it ${who} pays less with every dollar.`} This bill is ${dollars(now)}.`}>
        <path d={`${path}L${x(to)} ${H - B}L${x(from)} ${H - B}Z`} fill="var(--wash)" />
        <rect x={x(cap)} y={T - 8} width={W - R - x(cap)} height={H - B - T + 8} fill="var(--marigold-wash)" opacity=".75" />
        <path d={path} fill="none" stroke="var(--mauve)" strokeWidth="3" strokeLinejoin="round" />
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--field)" />
        <line x1={x(cap)} x2={x(cap)} y1={T - 14} y2={H - B} stroke="var(--marigold)" strokeWidth="2" strokeDasharray="5 4" />
        <text x={x(cap) + (right ? -8 : 8)} y={T - 6} textAnchor={right ? "end" : "start"} className="say">{`${who} stops at ${dollars(cap)}`}</text>
        <text x={L} y={H - 10}>{dollars(from)}</text><text x={W - R} y={H - 10} textAnchor="end">{dollars(to)}</text>
        <g className="now" style={{ transform: `translate(${x(at)}px, ${y(here.left)}px)` }}><circle r="9" fill={past ? "var(--marigold)" : "var(--fern)"} stroke="#fff" strokeWidth="3" /></g>
      </svg>
      <div className="edge-out">
        <label htmlFor={id} className="small">{limit.label}: {dollars(at)}</label>
        <output htmlFor={id} className="small"><b>Family finds {dollars(here.left)}</b></output>
      </div>
      <input id={id} type="range" min={from} max={to} step={500} value={at} onChange={(e) => setTry(Number(e.target.value))} aria-valuetext={`${dollars(at)}. The family finds ${dollars(here.left)}.`} />
      <figcaption className="small soft">{children ?? "Slide to try another size of bill. Nothing is saved."} {tryAt !== null && tryAt !== now && <button type="button" className="linklike" onClick={() => setTry(null)}>Back to this bill</button>}</figcaption>
    </figure>
  );
}
