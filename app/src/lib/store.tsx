"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { generate } from "./generate";
import { SPECIALTIES } from "./specialties";
import type { PracticeData, SpecialtyId } from "./types";

const VERSION = 4;
const keyFor = (s: SpecialtyId) => `ariya:v${VERSION}:${s}`;
const SPEC_KEY = `ariya:v${VERSION}:specialty`;

interface Store {
  data: PracticeData;
  specialty: SpecialtyId;
  setSpecialty: (s: SpecialtyId) => void;
  update: (fn: (draft: PracticeData) => void) => void;
  reset: () => void;
  askOpen: boolean;
  setAskOpen: (v: boolean) => void;
  askSeed: string;
  ask: (q: string) => void;
  toast: (msg: string) => void;
  toastMsg: string;
}

const Ctx = createContext<Store | null>(null);

function load(s: SpecialtyId): PracticeData {
  try {
    const raw = localStorage.getItem(keyFor(s));
    if (raw) {
      const saved = JSON.parse(raw) as { day: string; data: PracticeData };
      // Sample data is built around "today"; regenerate on a new day so the schedule stays current.
      if (saved.day === new Date().toDateString()) return saved.data;
    }
  } catch {}
  return generate(s);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [specialty, setSpec] = useState<SpecialtyId | null>(null);
  const [data, setData] = useState<PracticeData | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [askSeed, setAskSeed] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    let s: SpecialtyId = "primary-care";
    try {
      const url = new URL(window.location.href).searchParams.get("specialty") as SpecialtyId | null;
      const saved = localStorage.getItem(SPEC_KEY) as SpecialtyId | null;
      if (url && SPECIALTIES[url]) s = url;
      else if (saved && SPECIALTIES[saved]) s = saved;
    } catch {}
    setSpec(s);
    setData(load(s));
  }, []);

  useEffect(() => {
    if (!data || !specialty) return;
    try {
      localStorage.setItem(keyFor(specialty), JSON.stringify({ day: new Date().toDateString(), data }));
      localStorage.setItem(SPEC_KEY, specialty);
    } catch {}
  }, [data, specialty]);

  const setSpecialty = useCallback((s: SpecialtyId) => {
    setSpec(s);
    setData(load(s));
  }, []);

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

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((m) => (m === msg ? "" : m)), 3200);
  }, []);

  const ask = useCallback((q: string) => {
    setAskSeed(q + "\u0000" + Date.now());
    setAskOpen(true);
  }, []);

  const value = useMemo(
    () => (data && specialty ? { data, specialty, setSpecialty, update, reset, askOpen, setAskOpen, askSeed, ask, toast, toastMsg } : null),
    [data, specialty, setSpecialty, update, reset, askOpen, askSeed, ask, toast, toastMsg],
  );

  if (!value) {
    return (
      <div className="boot">
        <div className="logo">ARIYA</div>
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
