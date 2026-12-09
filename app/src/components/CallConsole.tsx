"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { uid } from "@/lib/format";
import { SCENARIOS, callerName, companionPath, findCall, opened, startCall } from "@/lib/companion";
import type { CallLinkKind } from "@/lib/types";
import { CallCompanion } from "./CallCompanion";
import { PracticeLogo } from "./PracticeLogo";

/**
 * Staff view of a live call where Anna texts the caller a link. Left: the call as it happens, Anna's lines and
 * each tap the caller makes. Right: the caller's iPhone, showing the page they opened. Everything the caller does
 * writes to the live record, so the booking shows up on the calendar and the copay in Billing as it happens.
 */
export function CallConsole() {
  const { data, update, specialty } = useStore();
  const [id, setId] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);
  const [secs, setSecs] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const l = findCall(data, id);
  const p = l ? data.patients.find((x) => x.id === l.patientId) : undefined;

  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [l?.log.length]);
  useEffect(() => {
    if (!l || l.ended) return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [l, l?.ended]);
  // Autoplay: the caller taps the text a moment after it arrives.
  useEffect(() => {
    if (!auto || !l || l.step !== "sent") return;
    const t = window.setTimeout(() => update((d) => opened(d, l.id)), 2400);
    return () => window.clearTimeout(t);
  }, [auto, l, update]);

  function start(kind: CallLinkKind) {
    const nid = uid("cl");
    update((d) => { startCall(d, kind, nid); });
    setId(nid);
    setSecs(14);
  }

  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const url = l ? `${typeof window !== "undefined" ? window.location.origin : ""}${companionPath(l.id, specialty)}` : "";

  return (
    <div className="card" id="live-call" style={{ marginBottom: 16 }}>
      <div className="lc-head">
        <div>
          <h2>Anna texts a link mid-call</h2>
          <p className="muted small" style={{ marginTop: 4, maxWidth: 560 }}>On a call, Anna can text the caller a secure page that follows the conversation: check coverage, pick a clinician and a time, pay the copay or a balance, or check in. What they tap lands here on the same record.</p>
        </div>
        <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />Play the caller&apos;s taps</label>
      </div>
      <div className="lc-scen" role="group" aria-label="Start a sample call">
        {SCENARIOS.map((s) => (
          <button key={s.kind} className={`btn${l?.kind === s.kind ? " ink" : ""}`} onClick={() => start(s.kind)}>{s.label}</button>
        ))}
      </div>
      <div className="lc" style={{ marginTop: 16 }}>
        <div>
          {!l ? (
            <p className="muted small">Pick a sample call to start. Turn off &ldquo;Play the caller&apos;s taps&rdquo; to tap through the caller&apos;s phone yourself.</p>
          ) : (
            <>
              <div className="row sb small" style={{ marginBottom: 10 }}>
                <span><b>{p ? callerName(p) : "Caller"}</b>{l.newPatient ? " · new patient" : ""} · {p?.phone}</span>
                <span className={`pill ${l.ended ? "" : "ok"}`}>{l.ended ? "Done" : `On the call · ${clock}`}</span>
              </div>
              <div className="lc-tx" aria-live="polite">
                {l.log.map((x, i) => (
                  <div key={i} className={`lc-l ${x.who}`}>
                    <span>{x.who === "anna" ? "Anna" : x.who === "caller" ? (p ? callerName(p).split(" ")[0] : "Caller") : "On screen"}</span>
                    <p>{x.text}</p>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <div className="lc-out">
                <a className="btn sm" href={url} target="_blank" rel="noreferrer">Open the caller&apos;s page in a new tab</a>
                {l.apptId && <Link className="btn sm" href="/schedule">See it on the calendar</Link>}
                {l.paid && <Link className="btn sm" href="/rcm">See the payment in Billing</Link>}
                {l.ended && <Link className="btn sm" href="/inbox">Call filed in the Inbox</Link>}
              </div>
              <p className="tiny muted" style={{ marginTop: 10 }}>Sample call with fictional data. A new tab in this browser stays in step with this view. Arrow&apos;s voice agent isn&apos;t on live phone lines yet.</p>
            </>
          )}
        </div>
        <div className="lc-phone" aria-label="The caller's iPhone">
          <div className="lc-scr">
            <div className="lc-sb" aria-hidden>{l && !l.ended ? <span className="pill">{clock}</span> : <span>{new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/, "")}</span>}<span className="row" style={{ gap: 5 }}><span className="lc-sig">{[4, 6, 8, 11].map((h) => <i key={h} style={{ height: h }} />)}</span><span className="lc-bat" /></span></div>
            {!l || l.step === "sent" ? (
              <div className="lc-call">
                <small>{l ? "On a call with" : "No call yet"}</small>
                <PracticeLogo name={data.practice} size={72} />
                <b>{data.practice}</b>
                <small>{l ? clock : ""}</small>
              </div>
            ) : (
              <CallCompanion id={l.id} embedded autoplay={auto} />
            )}
            {l?.step === "sent" && p && (
              <button className="lc-sms" onClick={() => update((d) => opened(d, l.id))}>
                <b>{data.practice}</b>Here&apos;s the secure link Anna mentioned: <u>{url.replace(/^https?:\/\//, "")}</u>
              </button>
            )}
          </div>
          <img className="lc-bez" src="/frames/iphone-frame-760.webp" alt="" />
        </div>
      </div>
    </div>
  );
}
