"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { snapshot } from "@/lib/snapshot";
import { callAi } from "@/lib/ai-client";
import { Drawer, LiveTag } from "./ui";
import { Icon } from "./Icon";

type Msg = { role: "user" | "assistant"; content: string; ctx?: string; sources?: { label: string; href: string }[] };
type Ctx = { label: string; prefix: string; suggestions: string[]; sources: { label: string; href: string }[] };

export function AskDrawer() {
  const { data, askOpen, setAskOpen, askSeed } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSeed = useRef("");

  const path = usePathname();
  const insured = data.kind === "insurance";
  // The panel knows where you are: on a chart it answers about that patient, on billing about claims, and so on.
  const ctx: Ctx | null = (() => {
    const m = path.match(/^\/patients\/([^/?#]+)/);
    const pat = m && data.patients.find((x) => x.id === m[1]);
    if (pat) return {
      label: pat.name, prefix: `About the patient ${pat.name} (${pat.age}${pat.sex}, ${pat.payer}; problems: ${pat.problems.map((x) => `${x.label} ${x.code}`).join(", ") || "none"}; meds: ${pat.meds.join(", ") || "none"}; allergies: ${pat.allergies.join(", ") || "none"}; balance ${pat.balance}). `,
      suggestions: [`Summarize ${pat.firstName}'s chart for today's visit`, `What care gaps does ${pat.firstName} have?`, `Draft a check-in message to ${pat.firstName}`, `Any billing issues for ${pat.firstName}?`],
      sources: [{ label: "Chart", href: `/patients/${pat.id}?tab=chart` }, { label: "Timeline", href: `/patients/${pat.id}` }, { label: insured ? "Claims" : "Payments", href: `/patients/${pat.id}?tab=billing` }],
    };
    if (path.startsWith("/rcm")) return { label: insured ? "Billing" : "Payments", prefix: "About billing and claims. ", suggestions: insured ? ["Which denials should we fix first, by dollars?", "Why is our top denial reason happening?", "What's stuck in prior auth?"] : ["Who owes us money?", "How are memberships trending?"], sources: [{ label: insured ? "Claims" : "Payments", href: "/rcm" }] };
    if (path.startsWith("/inbox")) return { label: "Inbox", prefix: "About the inbox. ", suggestions: ["What's urgent right now?", "Which messages are past their response target?", "Summarize today's refill requests"], sources: [{ label: "Inbox", href: "/inbox" }] };
    if (path.startsWith("/schedule")) return { label: "Schedule", prefix: "About the schedule. ", suggestions: ["Where are the open slots this week?", "Who is likely to no-show tomorrow?"], sources: [{ label: "Schedule", href: "/schedule" }] };
    return null;
  })();
  const suggestions = ctx ? [...ctx.suggestions, "Anything urgent in the inbox?"] : [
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
    const res = await callAi({ mode: "ask", question: ctx ? ctx.prefix + question : question, history, snapshot: snapshot(data) });
    setLive(res.live);
    setMsgs((m) => [...m, { role: "assistant", content: (res.text ?? "Sorry, I couldn't answer that.").replace(/\*\*/g, ""), ctx: ctx?.label, sources: ctx?.sources ?? [{ label: "Today", href: "/" }] }]);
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
      title={<span className="row">Arrow <LiveTag live={live} /></span>}
      onClose={() => setAskOpen(false)}
      footer={
        <form className="row" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <input className="in" autoFocus placeholder={ctx ? `Ask about ${ctx.label}…` : "Ask about patients, revenue, claims, inbox, bills…"} value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn ink" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" /></button>
        </form>
      }
    >
      <div className="chat">
        {ctx && <div className="ask-ctx"><Icon name="eye" size={14} /> Looking at <b>{ctx.label}</b></div>}
        {msgs.length === 0 && (
          <div className="stack">
            <p className="muted">Ask anything across {data.practice}: clinical, scheduling, billing, marketing, and finance. Arrow answers from the practice&apos;s live data.</p>
            <div className="sugg">{suggestions.map((s) => <button key={s} onClick={() => void send(s)}>{s}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`bubble ${m.role === "user" ? "me" : "ai-ans"}`}>
            {m.content}
            {m.role === "assistant" && m.sources && <div className="srcs"><span>Based on</span>{m.sources.map((x) => <Link key={x.href} href={x.href} onClick={() => setAskOpen(false)}>{x.label}</Link>)}</div>}
          </div>
        ))}
        {busy && <div className="bubble muted dots">Looking across the practice</div>}
        {msgs.length > 0 && !busy && (
          <div className="sugg">{suggestions.filter((s) => !msgs.some((m) => m.content === s)).slice(0, 3).map((s) => <button key={s} onClick={() => void send(s)}>{s}</button>)}</div>
        )}
        <div ref={endRef} />
      </div>
    </Drawer>
  );
}
