"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { snapshot } from "@/lib/snapshot";
import { callAi } from "@/lib/ai-client";
import { Drawer, LiveTag } from "./ui";
import { Icon } from "./Icon";

type Msg = { role: "user" | "assistant"; content: string };

export function AskDrawer() {
  const { data, askOpen, setAskOpen, askSeed } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSeed = useRef("");

  const insured = data.kind === "insurance";
  const suggestions = [
    "Who's on today's schedule, and who needs attention?",
    "What did we collect this week, and how?",
    insured ? "Which claims were denied and how do we fix them?" : "How many active members do we have?",
    "Which patients are lapsed and worth re-engaging?",
    "What bills are due this week?",
    "Anything urgent in the inbox?",
  ];

  async function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const history = msgs;
    setMsgs([...history, { role: "user", content: question }]);
    setInput("");
    setBusy(true);
    const res = await callAi({ mode: "ask", question, history, snapshot: snapshot(data) });
    setLive(res.live);
    setMsgs((m) => [...m, { role: "assistant", content: (res.text ?? "Sorry, I couldn't answer that.").replace(/\*\*/g, "") }]);
    setBusy(false);
  }

  useEffect(() => {
    if (askSeed && askSeed !== lastSeed.current && askOpen) {
      lastSeed.current = askSeed;
      void send(askSeed.split("\u0000")[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askSeed, askOpen]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, busy]);

  if (!askOpen) return null;
  return (
    <Drawer
      title={<span className="row">✦ Ask ARIYA <LiveTag live={live} /></span>}
      onClose={() => setAskOpen(false)}
      footer={
        <form className="row" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <input className="in" autoFocus placeholder="Ask about patients, revenue, claims, inbox, bills…" value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn ink" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" /></button>
        </form>
      }
    >
      <div className="chat">
        {msgs.length === 0 && (
          <div className="stack">
            <p className="muted">Ask anything across {data.practice}: clinical, scheduling, billing, marketing, and finance. ARIYA answers from the practice&apos;s live data.</p>
            <div className="sugg">{suggestions.map((s) => <button key={s} onClick={() => void send(s)}>{s}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => <div key={i} className={`bubble ${m.role === "user" ? "me" : ""}`}>{m.content}</div>)}
        {busy && <div className="bubble muted dots">Looking across the practice</div>}
        {msgs.length > 0 && !busy && (
          <div className="sugg">{suggestions.filter((s) => !msgs.some((m) => m.content === s)).slice(0, 3).map((s) => <button key={s} onClick={() => void send(s)}>{s}</button>)}</div>
        )}
        <div ref={endRef} />
      </div>
    </Drawer>
  );
}
