"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { generate } from "./generate";
import { sampleFeed } from "./bankfeed";
import { addExtras } from "./extras";
import { SPECIALTIES } from "./specialties";
import type { PracticeData, SpecialtyId } from "./types";
import { Wordmark } from "@/components/Brand";

const VERSION = 12;
const keyFor = (s: SpecialtyId) => `ariya:v${VERSION}:${s}`;
/** The practice type someone picked (switcher or a ?specialty= link). Kept apart from the saved practices, so a
 *  visitor who never picked one opens on the default, even if they looked around before the default changed. */
const SPEC_KEY = "ariya:chosen-specialty";
/** What a first-time visitor sees: the surgery center, the practice type Arrow leads with. */
export const DEFAULT_SPECIALTY: SpecialtyId = "surgery-center";
const SITE_KEY = `ariya:v${VERSION}:site`;

interface Store {
  data: PracticeData;
  specialty: SpecialtyId;
  setSpecialty: (s: SpecialtyId) => void;
  /** The location being looked at, or "all" for every site at once. */
  site: string;
  setSite: (id: string) => void;
  update: (fn: (draft: PracticeData) => void) => void;
  reset: () => void;
  askOpen: boolean;
  setAskOpen: (v: boolean) => void;
  askSeed: string;
  ask: (q: string) => void;
  /** Short confirmation at the bottom of the screen, optionally with one action such as Undo. */
  toast: (msg: string, action?: ToastAction) => void;
  toastMsg: string;
  toastAction: ToastAction | null;
  dismissToast: () => void;
}

export type ToastAction = { label: string; run: () => void };

const Ctx = createContext<Store | null>(null);

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** Move every timestamp in the saved practice forward by `ms`, so yesterday's demo becomes today's without losing edits. */
function shiftDates<T>(v: T, ms: number): T {
  if (typeof v === "string") return (ISO.test(v) ? new Date(new Date(v).getTime() + ms).toISOString() : v) as T;
  if (Array.isArray(v)) return v.map((x) => shiftDates(x, ms)) as T;
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = shiftDates(x, ms);
    return o as T;
  }
  return v;
}

/** Practices saved before bank feeds existed get the sample statement lines that tie out to their data. */
function withBank(d: PracticeData): PracticeData {
  if (!d.bankTxns) d.bankTxns = sampleFeed(d);
  return addExtras(d);
}

function load(s: SpecialtyId): PracticeData {
  try {
    const raw = localStorage.getItem(keyFor(s));
    if (raw) {
      const saved = JSON.parse(raw) as { day: string; data: PracticeData };
      const today = new Date().toDateString();
      // Provider colors follow the current brand palette even in practices saved before it changed.
      const cfgProv = SPECIALTIES[s].providers;
      saved.data.providers.forEach((p) => { const c = cfgProv.find((x) => x.id === p.id)?.color; if (c) p.color = c; });
      if (saved.day === today) return withBank(saved.data);
      // Sample data is built around "today". On a new day, slide the saved practice forward instead of
      // regenerating it, so changes people made (bookings, payments, setup) survive. Reset in Settings starts fresh.
      const days = Math.round((new Date(today).getTime() - new Date(saved.day).getTime()) / 86400000);
      if (days > 0 && days <= 60) {
        const data = shiftDates(saved.data, days * 86400000);
        data.briefing = undefined;
        return withBank(data);
      }
    }
  } catch {}
  return generate(s);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [specialty, setSpec] = useState<SpecialtyId | null>(null);
  const [data, setData] = useState<PracticeData | null>(null);
  const [site, setSiteState] = useState("all");
  const [askOpen, setAskOpen] = useState(false);
  const [askSeed, setAskSeed] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  // Latest practice and type, so switching practice types can save the one being left first.
  const latest = useRef<{ data: PracticeData | null; specialty: SpecialtyId | null }>({ data: null, specialty: null });
  useEffect(() => { latest.current = { data, specialty }; }, [data, specialty]);

  useEffect(() => {
    let s: SpecialtyId = DEFAULT_SPECIALTY;
    try {
      const url = new URL(window.location.href).searchParams.get("specialty") as SpecialtyId | null;
      const saved = localStorage.getItem(SPEC_KEY) as SpecialtyId | null;
      if (url && SPECIALTIES[url]) { s = url; localStorage.setItem(SPEC_KEY, url); }
      else if (saved && SPECIALTIES[saved]) s = saved;
    } catch {}
    setSpec(s);
    setData(load(s));
    try { setSiteState(localStorage.getItem(SITE_KEY) || "all"); } catch {}
  }, []);
  const setSite = useCallback((id: string) => { setSiteState(id); try { localStorage.setItem(SITE_KEY, id); } catch {} }, []);

  // Save at most a few times a second (typing in a note or reply shouldn't rewrite the whole practice on every
  // keystroke), and flush right away when the tab is hidden or closed.
  useEffect(() => {
    if (!data || !specialty) return;
    const save = () => {
      try {
        localStorage.setItem(keyFor(specialty), JSON.stringify({ day: new Date().toDateString(), data }));
      } catch {}
    };
    let pending = true;
    const flush = () => { if (pending) { pending = false; save(); } };
    const t = window.setTimeout(flush, 300);
    window.addEventListener("pagehide", flush);
    return () => { window.clearTimeout(t); window.removeEventListener("pagehide", flush); };
  }, [data, specialty]);

  // Another tab changed this practice (a caller's page from a link Anna texted, open next to the staff app):
  // pick up its copy so both stay in step. Writing the same value back doesn't fire another event.
  useEffect(() => {
    if (!specialty) return;
    const on = (e: StorageEvent) => {
      if (e.key !== keyFor(specialty) || !e.newValue) return;
      try { setData((JSON.parse(e.newValue) as { data: PracticeData }).data); } catch {}
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, [specialty]);

  const setSpecialty = useCallback((s: SpecialtyId) => {
    const { data: d, specialty: cur } = latest.current;
    if (d && cur) try { localStorage.setItem(keyFor(cur), JSON.stringify({ day: new Date().toDateString(), data: d })); } catch {}
    try { localStorage.setItem(SPEC_KEY, s); } catch {}
    setSpec(s);
    setData(load(s));
    setSite("all");
  }, [setSite]);

  const update = useCallback((fn: (d: PracticeData) => void) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    if (!specialty) return;
    try { localStorage.removeItem(keyFor(specialty)); } catch {}
    setData(generate(specialty));
  }, [specialty]);

  const toast = useCallback((msg: string, action?: ToastAction) => {
    setToastMsg(msg);
    setToastAction(action ?? null);
    // Toasts with an action stay longer, so there is time to press Undo.
    window.setTimeout(() => setToastMsg((m) => {
      if (m !== msg) return m;
      setToastAction(null);
      return "";
    }), action ? 6000 : 3200);
  }, []);
  const dismissToast = useCallback(() => { setToastMsg(""); setToastAction(null); }, []);

  const ask = useCallback((q: string) => {
    setAskSeed(q + "\u0000" + Date.now());
    setAskOpen(true);
  }, []);

  const value = useMemo(
    () => (data && specialty ? { data, specialty, setSpecialty, site: data.locations?.some((l) => l.id === site) ? site : "all", setSite, update, reset, askOpen, setAskOpen, askSeed, ask, toast, toastMsg, toastAction, dismissToast } : null),
    [data, specialty, setSpecialty, site, setSite, update, reset, askOpen, askSeed, ask, toast, toastMsg, toastAction, dismissToast],
  );

  if (!value) {
    return (
      <div className="boot">
        <span role="img" aria-label="Arrow"><Wordmark height={28} /></span>
      </div>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

export function usePatient(id: string | undefined) {
  const { data } = useStore();
  return data.patients.find((p) => p.id === id);
}
