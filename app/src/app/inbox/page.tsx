"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { ago, date, money, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Channel, Thread } from "@/lib/types";
import { AiChip, Avatar, ChannelPill, LiveTag, channelLabel } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Filter = "open" | "unread" | "high" | "mine" | "done";

function intent(t: Thread) {
  const b = (t.subject + " " + t.messages.filter((m) => m.dir === "in").map((m) => m.body).join(" ")).toLowerCase();
  if (/chest|bruis|spread|stitch|licking|rash/.test(b)) return ["Clinical, urgent", "bad"];
  if (/result|biopsy|lab kit/.test(b)) return ["Results", "plum"];
  if (/refill|prior auth|dupixent|apoquel|supplement|iron/.test(b)) return ["Rx / refill", "teal"];
  if (/bill|superbill|claim|price|gift|credit|pay|membership/.test(b)) return ["Billing", "warn"];
  if (/reschedul|move my|book|opening|saturday|session|late|appointment/.test(b)) return ["Scheduling", "peri"];
  return ["General", ""];
}

export default function Inbox() {
  const { data, update, toast } = useStore();
  const qt = useQuery("t");
  const qp = useQuery("p");
  const [filter, setFilter] = useState<Filter>("open");
  const [sel, setSel] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [ch, setCh] = useState<Channel>("sms");
  const [drafting, setDrafting] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const [aiDrafted, setAiDrafted] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  // A conversation opened automatically (tablet/desktop) stays unread until someone actually picks or answers it.
  const autoSel = useRef<string | null>(null);

  useEffect(() => {
    if (qt) { if (data.threads.some((x) => x.id === qt)) setSel(qt); }
    else if (qp && data.patients.some((x) => x.id === qp)) {
      const t = data.threads.find((x) => x.patientId === qp);
      if (t) setSel(t.id);
      else {
        const id = uid("th");
        update((d) => d.threads.unshift({ id, patientId: qp, subject: "New message", messages: [], unread: false, status: "open", assignee: "Front desk", priority: "normal" }));
        setSel(id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qt, qp]);

  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const last = (t: Thread) => t.messages[t.messages.length - 1];
  const list = useMemo(() => data.threads
    .filter((t) => (filter === "done" ? t.status === "done" : t.status === "open"))
    .filter((t) => (filter === "unread" ? t.unread : filter === "high" ? t.priority === "high" : filter === "mine" ? t.assignee === "Front desk" : true))
    .sort((a, b) => (b.priority === "high" ? 1 : 0) - (a.priority === "high" ? 1 : 0) || (last(b)?.at ?? "").localeCompare(last(a)?.at ?? "")), [data.threads, filter]);

  // On tablets and desktops, open the top conversation instead of an empty pane (phones show the list first).
  useEffect(() => {
    if (!sel && !qt && !qp && list[0] && window.matchMedia("(min-width: 761px)").matches) { autoSel.current = list[0].id; setSel(list[0].id); }
  }, [sel, qt, qp, list]);

  const th = data.threads.find((t) => t.id === sel);
  const p = th ? pt(th.patientId) : null;

  useEffect(() => {
    if (!th) return;
    if (th.unread && autoSel.current !== th.id) update((d) => { d.threads.find((x) => x.id === th.id)!.unread = false; });
    const lc = last(th)?.channel;
    setCh(lc === "email" ? "email" : lc === "portal" ? "portal" : "sms");
    setBody("");
    setAiDrafted(false);
    endRef.current?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [th?.messages.length]);

  async function draft() {
    if (!th || !p) return;
    setDrafting(true);
    const lastIn = [...th.messages].reverse().find((m) => m.dir === "in");
    const next = data.appointments.filter((a) => a.patientId === p.id && new Date(a.start).getTime() > Date.now()).sort((a, b) => a.start.localeCompare(b.start))[0];
    const res = await callAi({
      mode: "reply", practice: data.practice, firstName: p.pet ? p.pet.owner.split(" ")[0] : p.firstName, channel: channelLabel(ch),
      history: th.messages.map((m) => ({ from: m.dir === "in" ? "Patient" : m.dir === "out" ? "Practice" : "Internal note", body: m.body })),
      lastMessage: lastIn?.body ?? "",
      context: `${p.pet ? `Pet ${p.name}, ${p.pet.species}, owner ${p.pet.owner}` : `${p.name}, ${p.age}`}. Payer: ${p.membership ?? p.payer}. Balance ${money(p.balance)}. Next visit: ${next ? `${date(next.start, { weekday: "long", month: "short", day: "numeric" })} ${time(next.start)} (${next.type})` : "none"}. Problems: ${p.problems.map((x) => x.label).join(", ")}. Meds: ${p.meds.join(", ") || "none"}. Open schedule slots: Tue 3:15 PM, Wed 10:00 AM, Thu 1:30 PM.`,
    });
    setLive(res.live);
    setBody(res.text ?? "");
    setAiDrafted(true);
    setDrafting(false);
  }

  function send() {
    if (!th || !body.trim()) return;
    const internal = ch === "note";
    update((d) => {
      const t = d.threads.find((x) => x.id === th.id)!;
      t.unread = false;
      t.messages.push({ id: uid("m"), dir: internal ? "internal" : "out", channel: ch, author: internal ? "You" : "Front desk", body: body.trim(), at: new Date().toISOString(), ai: aiDrafted });
    });
    setBody("");
    setAiDrafted(false);
    if (!internal) toast(`${channelLabel(ch)} sent to ${p?.pet?.owner ?? p?.name} (simulated)`);
  }

  function setStatus(status: "open" | "done") {
    if (!th) return;
    update((d) => { d.threads.find((x) => x.id === th.id)!.status = status; });
    if (status === "done") {
      const nextT = list.find((t) => t.id !== th.id);
      setSel(nextT?.id ?? null);
      toast("Marked done");
    }
  }
  function assign(a: string) {
    if (!th) return;
    update((d) => {
      const t = d.threads.find((x) => x.id === th.id)!;
      t.assignee = a;
      t.messages.push({ id: uid("m"), dir: "internal", channel: "note", author: "You", body: `Assigned to ${a}`, at: new Date().toISOString() });
    });
  }
  function logCall() {
    if (!th || !p) return;
    update((d) => {
      d.threads.find((x) => x.id === th.id)!.messages.push({ id: uid("m"), dir: "out", channel: "call", author: "Front desk", body: `Outbound call, 3m 12s. ARIYA summary: discussed "${th.subject.toLowerCase()}", ${p.firstName} confirmed next steps.`, at: new Date().toISOString(), ai: true });
    });
    toast("Call logged with AI summary (simulated)");
  }

  const next = p ? data.appointments.filter((a) => a.patientId === p.id && new Date(a.start).getTime() > Date.now() && a.status === "scheduled").sort((a, b) => a.start.localeCompare(b.start))[0] : undefined;
  const counts = { open: data.threads.filter((t) => t.status === "open").length, unread: data.threads.filter((t) => t.status === "open" && t.unread).length, high: data.threads.filter((t) => t.status === "open" && t.priority === "high").length };

  return (
    <div className={`inbox ${th ? "has-sel" : ""}`}>
      <div className="col list-col">
        <div style={{ padding: "16px 16px 10px" }}>
          <div className="row sb"><h1 style={{ fontSize: 20 }}>Inbox</h1><span className="muted small">{counts.open} open</span></div>
          <p className="tiny muted" style={{ margin: "4px 0 10px" }}>Texts, email, calls, voicemail, portal, and web chat in one place.</p>
          <div className="seg">
            {([["open", "Open"], ["unread", `Unread ${counts.unread}`], ["high", `Urgent ${counts.high}`], ["mine", "Front desk"], ["done", "Done"]] as [Filter, string][]).map(([k, l]) => (
              <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        {list.map((t) => {
          const lm = last(t);
          const [il, ic] = intent(t);
          return (
            <button key={t.id} className={`thr ${t.id === sel ? "on" : ""} ${t.unread ? "unread" : ""}`} onClick={() => { autoSel.current = null; if (t.id === sel && t.unread) update((d) => { d.threads.find((x) => x.id === t.id)!.unread = false; }); setSel(t.id); }}>
              <div className="row sb">
                <span className="n">{pt(t.patientId).pet?.owner ?? pt(t.patientId).name}</span>
                <span className="tiny muted">{lm ? ago(lm.at) : ""}</span>
              </div>
              <div className="row" style={{ gap: 6, margin: "3px 0" }}>
                {lm && <ChannelPill ch={lm.channel} />}
                <span className={`pill ${ic}`}>{il}</span>
                {t.priority === "high" && <span className="pill bad">Urgent</span>}
              </div>
              <div className="s">{lm ? lm.body : t.subject}</div>
            </button>
          );
        })}
        {list.length === 0 && <div className="empty">Inbox zero. Nice.</div>}
      </div>

      <div className="col conv">
        {!th || !p ? (
          <div className="empty" style={{ margin: "auto" }}>Select a conversation</div>
        ) : (
          <>
            <div className="row sb conv-head">
              <div className="row">
                <button className="btn ghost sm menu-btn" onClick={() => setSel(null)} aria-label="Back">←</button>
                <div>
                  <div className="b">{th.subject}</div>
                  <div className="tiny muted"><Link href={`/patients/${p.id}`}>{p.pet ? `${p.pet.owner} · ${p.name}` : p.name}</Link> · assigned to {th.assignee}</div>
                </div>
              </div>
              <div className="row">
                <select className="in" style={{ width: 140, padding: "6px 10px" }} value={th.assignee} onChange={(e) => assign(e.target.value)} aria-label="Assign">
                  {["Front desk", "Billing", "Nursing", ...data.providers.map((x) => x.name)].map((a) => <option key={a}>{a}</option>)}
                </select>
                <button className="btn sm" onClick={logCall}><Icon name="phone" /> Call</button>
                {th.status === "open" ? <button className="btn sm ink" onClick={() => setStatus("done")}><Icon name="check" /> Done</button> : <button className="btn sm" onClick={() => setStatus("open")}>Reopen</button>}
              </div>
            </div>
            <div className="msgs">
              {th.messages.map((m) => (
                <div key={m.id} className={`msg ${m.dir}`}>
                  <div className="meta">
                    <span className="ch-ico">{channelLabel(m.channel)}</span>· {m.author} · {ago(m.at)} {m.ai && <AiChip label={m.dir === "out" ? "AI" : "AI summary"} />}
                  </div>
                  {m.channel === "voicemail" && m.dir === "in" && <div className="tiny" style={{ opacity: 0.7, marginBottom: 4 }}>▶ 0:24 · transcribed by ARIYA</div>}
                  <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                </div>
              ))}
              {th.messages.length === 0 && <div className="empty">Start the conversation.</div>}
              <div ref={endRef} />
            </div>
            <div className="composer">
              <div className="row sb wrap" style={{ marginBottom: 8 }}>
                <div className="seg">
                  {(["sms", "email", "portal", "note"] as Channel[]).map((c) => <button key={c} className={ch === c ? "on" : ""} onClick={() => setCh(c)}>{channelLabel(c)}</button>)}
                </div>
                <div className="row"><LiveTag live={live} /><button className="btn sm peri" onClick={draft} disabled={drafting}>{drafting ? <span className="dots">Drafting</span> : "✦ Draft reply"}</button></div>
              </div>
              <textarea className="in" aria-label={ch === "note" ? "Internal note" : `Reply by ${channelLabel(ch).toLowerCase()}`} placeholder={ch === "note" ? "Internal note, only your team sees this" : `Reply by ${channelLabel(ch).toLowerCase()}…`} value={body} onChange={(e) => { setBody(e.target.value); }} style={ch === "note" ? { background: "var(--warn2)" } : undefined}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
              <div className="row sb" style={{ marginTop: 8 }}>
                <span className="tiny muted">{aiDrafted ? "AI draft, review before sending" : <span className="kbd">⌘↵ to send</span>}</span>
                <button className="btn ink" onClick={send} disabled={!body.trim()}><Icon name="send" /> {ch === "note" ? "Add note" : "Send"}</button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="col ctx">
        {p && (
          <div style={{ padding: 18 }} className="stack s16">
            <div className="row"><Avatar name={p.name} size="lg" /><div><div className="b">{p.name}</div><div className="tiny muted">{p.pet ? `${p.pet.breed} · Owner ${p.pet.owner}` : `${p.age}${p.sex} · ${p.phone}`}</div></div></div>
            <div className="list small">
              <div className="row sb"><span className="muted">Plan</span><span>{p.membership ?? p.payer}</span></div>
              <div className="row sb"><span className="muted">Next visit</span><span>{next ? `${date(next.start)} ${time(next.start)}` : "None"}</span></div>
              <div className="row sb"><span className="muted">Last visit</span><span>{p.lastVisit ? ago(p.lastVisit) : "New"}</span></div>
              <div className="row sb"><span className="muted">Balance</span><span className={p.balance ? "down b" : ""}>{money(p.balance, true)}</span></div>
              <div className="row sb"><span className="muted">Lifetime value</span><span>{money(p.ltv)}</span></div>
            </div>
            <div className="stack">
              <Link className="btn" href={`/schedule?book=${p.id}`}><Icon name="plus" /> Book visit</Link>
              <Link className="btn" href={`/patients/${p.id}`}>Open chart</Link>
            </div>
            <div>
              <h4 style={{ marginBottom: 6 }}>Problems</h4>
              <div className="row wrap" style={{ gap: 4 }}>{p.problems.map((x) => <span key={x.code} className="pill">{x.label}</span>)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
