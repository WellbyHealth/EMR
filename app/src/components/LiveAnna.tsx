"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { ANNA_AGENT_ID, annaContext, runAnnaTool, type AnnaAction, type AnnaContext } from "@/lib/live-anna";
import { time } from "@/lib/format";

type Line = { who: "anna" | "caller" | "screen"; text: string };
type Status = "idle" | "connecting" | "live" | "ended";
type Session = { endSession(): Promise<void> };

/**
 * Talk to Anna for real: a live ElevenLabs voice call from the browser. Anna answers as this practice's front desk,
 * knows the sample patients and the open times, and what she does on the call (bookings, nurse callbacks, messages)
 * lands on the same calendar and inbox while the visitor is still talking.
 */
export function LiveAnna() {
  const { data, update } = useStore();
  const [status, setStatus] = useState<Status>("idle");
  const [speaking, setSpeaking] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [did, setDid] = useState<AnnaAction[]>([]);
  const [err, setErr] = useState("");
  const [secs, setSecs] = useState(0);
  const conv = useRef<Session | null>(null);
  const ctx = useRef<AnnaContext | null>(null);
  const latest = useRef(data);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = data; }, [data]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [lines.length]);
  useEffect(() => {
    if (status !== "live") return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [status]);
  useEffect(() => () => { conv.current?.endSession(); }, []);
  // Demo calls end after five minutes.
  useEffect(() => { if (secs >= 300 && conv.current) { conv.current.endSession(); conv.current = null; setStatus("ended"); } }, [secs]);

  const preview = data ? annaContext(data) : null;
  const personas = preview?.personas ?? [];

  /** Run one of Anna's client tools against the latest record and hand her the result. */
  function tool(name: string) {
    return (args: Record<string, unknown>) => {
      if (!latest.current || !ctx.current) return "The record isn't loaded yet. Take a message instead.";
      const next = structuredClone(latest.current);
      const r = runAnnaTool(next, ctx.current, name, args);
      latest.current = next;
      update((d) => { Object.assign(d, next); });
      if (r.action) { setDid((x) => [...x, r.action!]); setLines((l) => [...l, { who: "screen", text: r.action!.text }]); }
      return r.reply;
    };
  }

  async function start() {
    if (!data) return;
    setErr(""); setLines([]); setDid([]); setSecs(0); setStatus("connecting");
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErr("Anna needs your microphone. Allow it in the address bar, then press Call Anna again.");
      setStatus("idle");
      return;
    }
    ctx.current = annaContext(data);
    try {
      const { Conversation } = await import("@elevenlabs/client");
      conv.current = await Conversation.startSession({
        agentId: ANNA_AGENT_ID,
        connectionType: "webrtc",
        dynamicVariables: ctx.current.vars,
        clientTools: { book_visit: tool("book_visit"), flag_for_nurse: tool("flag_for_nurse"), take_message: tool("take_message") },
        onConnect: () => setStatus("live"),
        onDisconnect: () => { setStatus("ended"); setSpeaking(false); conv.current = null; },
        onError: () => setErr("The call dropped. Press Call Anna to try again."),
        onModeChange: ({ mode }) => setSpeaking(mode === "speaking"),
        onMessage: ({ message, role }) => { if (message.trim()) setLines((l) => [...l, { who: role === "agent" ? "anna" : "caller", text: message }]); },
      });
    } catch {
      setErr("Couldn't reach Anna just now. Check your connection and try again.");
      setStatus("idle");
    }
  }

  async function end() {
    await conv.current?.endSession();
    conv.current = null;
    setStatus("ended");
  }

  if (!data) return null;
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const on = status === "live" || status === "connecting";

  return (
    <div className="card la" id="talk-to-anna" style={{ marginBottom: 16 }}>
      <div className="lc-head">
        <div>
          <h2>Talk to Anna live</h2>
          <p className="muted small" style={{ marginTop: 4, maxWidth: 600 }}>Call Anna from your browser and play a caller. She answers for {data.practice}, knows the sample patients below and today&apos;s open times, and anything she books or sends to nursing shows up on this calendar and in the inbox while you talk.</p>
        </div>
        {on
          ? <button className="btn" onClick={end}>End call</button>
          : <button className="btn cta" onClick={start}>Call Anna</button>}
      </div>

      {personas.length > 0 && (
        <div className="la-try" role="list" aria-label="Callers you can play">
          {personas.map((x) => (
            <div key={x.patientId} className="la-p" role="listitem">
              <span className="tiny muted">{x.label}</span>
              <b className="small">{x.name}</b>
              <span className="tiny muted">Born {x.dob}</span>
              <span className="small">{x.try}</span>
            </div>
          ))}
          <div className="la-p" role="listitem">
            <span className="tiny muted">New patient</span>
            <b className="small">Use your own name</b>
            <span className="small">&ldquo;My doctor referred me for knee pain. Can I see someone next week?&rdquo;</span>
          </div>
        </div>
      )}

      <div className="la-body" style={{ marginTop: 16 }}>
        <div>
          <div className="row sb small" style={{ marginBottom: 10 }}>
            <span className="row" style={{ gap: 8 }}>
              <span className={`la-orb ${status === "live" ? (speaking ? "talk" : "listen") : ""}`} aria-hidden="true" />
              <b>{status === "connecting" ? "Calling Anna" : status === "live" ? (speaking ? "Anna is talking" : "Anna is listening") : status === "ended" ? "Call ended" : "Ready when you are"}</b>
            </span>
            {status === "live" && <span className="pill ok">On the call · {clock}</span>}
          </div>
          {err && <p className="small" role="alert" style={{ color: "var(--bad, #c0392b)", marginBottom: 8 }}>{err}</p>}
          <div className="lc-tx" aria-live="polite">
            {!lines.length && <p className="muted small">{status === "connecting" ? "Connecting. Anna will say hello first." : "Press Call Anna and allow the microphone. Pick one of the callers above, or be yourself. Calls are sample data and last up to five minutes."}</p>}
            {lines.map((x, i) => (
              <div key={i} className={`lc-l ${x.who}`}>
                <span>{x.who === "anna" ? "Anna" : x.who === "caller" ? "You" : "Record"}</span>
                <p>{x.text}</p>
              </div>
            ))}
            <div ref={endRef} />
          </div>
        </div>
        <aside className="la-did">
          <h3 className="small b" style={{ marginBottom: 8 }}>What Anna did</h3>
          {!did.length && <p className="tiny muted">Bookings, nurse callbacks and messages appear here as Anna makes them.</p>}
          {did.map((a, i) => (
            <div key={i} className="la-a">
              <span className={`pill ${a.kind === "nurse" ? "bad" : "ok"}`}>{a.kind === "book" ? "Booked" : a.kind === "nurse" ? "Nursing" : "Message"}</span>
              <p className="small">{a.text}</p>
              <span className="tiny muted">{time(a.at)}{a.href && <> · <Link href={a.href}>Open</Link></>}</span>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
