"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Doc } from "@/product/doc";
import type { Family } from "@/product/families";
import { send } from "../send";

export type Change = (f: (d: Doc) => Doc) => void;
/** Holds one family on the screen and saves every change, one after the other. */
export function useFamily(first: Family) {
  const [doc, setDoc] = useState(first.doc);
  const [state, setState] = useState<"saved" | "saving" | "error">("saved");
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(first.finished_as);
  const latest = useRef(first.doc), saved = useRef(first.doc), version = useRef(first.version), running = useRef<Promise<boolean> | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Saves now what is not saved yet. True when all is safe on the server. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    // With nothing to send the work below would end before `running` is set, and block every later save.
    if (!running.current && latest.current === saved.current) { setState("saved"); return Promise.resolve(true); }
    return (running.current ??= (async () => {
      try {
        while (latest.current !== saved.current) {
          setState("saving");
          const sending = latest.current;
          const { family } = await send<{ family: Family }>(`/api/families/${first.id}`, { version: version.current, doc: sending }, "PUT");
          version.current = family.version; saved.current = sending; setFinished(family.finished_as);
        }
        setState("saved"); setError("");
        return true;
      } catch (e) { setState("error"); setError((e as Error).message); return false; } finally { running.current = null; }
    })());
  }, [first.id]);

  const change: Change = useCallback((f) => {
    latest.current = f(latest.current);
    setDoc(latest.current); setState("saving");
    clearTimeout(timer.current); timer.current = setTimeout(flush, 500);
  }, [flush]);

  const undo = useCallback(async () => {
    if (!(await flush())) return;
    try {
      const { family } = await send<{ family: Family }>(`/api/families/${first.id}/undo`, { version: version.current });
      version.current = family.version; latest.current = saved.current = family.doc; setDoc(family.doc); setError("");
    } catch (e) { setError((e as Error).message); }
  }, [first.id, flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (latest.current !== saved.current) { void flush(); e.preventDefault(); } };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); void flush(); };
  }, [flush]);
  return { doc, change, undo, flush, state, error, finished };
}
