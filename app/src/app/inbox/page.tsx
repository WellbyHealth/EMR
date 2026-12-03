"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { ago, date, money, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Channel, Thread } from "@/lib/types";
import { AiChip, Avatar, CHANNEL_ICON, ChannelPill, EmptyState, LiveTag, channelLabel } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Filter = "open" | "unread" | "high" | "mine" | "done";

function intent(t: Thread) {
  const b = (t.subject + " " + t.messages.filter((m) => m.dir === "in").map((m) => m.body).join(" ")).toLowerCase();
  if (/chest|bruis|spread|stitch|licking|rash|limping|darker/.test(b)) return ["Clinical", "bad"];
  if (/new patient|accepting|adopted|first time|bridal|how much|do you offer|do you take/.test(b)) return ["New lead", "peri"];
  if (/result|biopsy|lab kit/.test(b)) return ["Results", "plum"];
  if (/refill|prior auth|dupixent|apoquel|supplement|iron/.test(b)) return ["Rx / refill", "teal"];
  if (/bill|superbill|claim|price|gift|credit|pay|membership/.test(b)) return ["Billing", "warn"];
  if (/reschedul|move my|book|opening|saturday|session|late|appointment|vaccine/.test(b)) return ["Scheduling", ""];
  return ["General", ""];
}

/** Channel groups for the bar at the top of the Inbox. Calls and voicemail sit together, as front desks treat them as one queue. */
type ChannelTab = "all" | "sms" | "whatsapp" | "email" | "phone" | "portal" | "chat" | "instagram";
const CHANNEL_TABS: [ChannelTab, string, string][] = [
  ["all", "All channels", "layers"], ["sms", "Text", "sms"], ["whatsapp", "WhatsApp", "whatsapp"], ["email", "Email", "email"],
  ["phone", "Calls & voicemail", "phone"], ["portal", "Portal", "phoneapp"], ["chat", "Web chat", "chat"], ["instagram", "Instagram", "instagram"],
];
/** The channel a conversation lives on: where the patient last reached out from (internal notes don't count). */
export function threadChannel(t: Thread): Channel {
  const fromPatient = [...t.messages].reverse().find((m) => m.dir === "in");
  return (fromPatient ?? [...t.messages].reverse().find((m) => m.dir !== "internal") ?? t.messages[t.messages.length - 1])?.channel ?? "sms";
}
const inTab = (c: Channel, tab: ChannelTab) => tab === "all" || (tab === "phone" ? c === "call" || c === "voicemail" : c === tab);
/** Channels staff can reply on. Calls and voicemails are answered by text; Instagram and web chat only when the patient wrote there. */
function replyChannels(origin: Channel): Channel[] {
  const base: Channel[] = ["sms", "whatsapp", "email", "portal"];
  if (origin === "chat" || origin === "instagram") base.unshift(origin);
  return [...base, "note"];
}
const defaultReply = (origin: Channel): Channel => (origin === "call" || origin === "voicemail" ? "sms" : origin === "note" ? "sms" : origin);

export default function Inbox() {
  const { data, update, toast } = useStore();
  const qt = useQuery("t");
  const qp = useQuery("p");
  const [filter, setFilter] = useState<Filter>("open");
  const [chTab, setChTab] = useState<ChannelTab>("all");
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
    .filter((t) => inTab(threadChannel(t), chTab))
    .filter((t) => (filter === "unread" ? t.unread : filter === "high" ? t.priority === "high" : filter === "mine" ? t.assignee === "Front desk" : true))
    .sort((a, b) => (b.priority === "high" ? 1 : 0) - (a.priority === "high" ? 1 : 0) || (last(b)?.at ?? "").localeCompare(last(a)?.at ?? "")), [data.threads, filter, chTab]);

  // On tablets and desktops, open the top conversation instead of an empty pane (phones show the list first).
  useEffect(() => {
    if (!sel && !qt && !qp && list[0] && window.matchMedia("(min-width: 761px)").matches) { autoSel.current = list[0].id; setSel(list[0].id); }
  }, [sel, qt, qp, list]);

  const th = data.threads.find((t) => t.id === sel);
  const p = th ? pt(th.patientId) : null;

  useEffect(() => {
    if (!th) return;
    if (th.unread && autoSel.current !== th.id) update((d) => { d.threads.find((x) => x.id === th.id)!.unread = false; });
    setCh(defaultReply(threadChannel(th)));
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
      const id = th.id;
      const nextT = list.find((t) => t.id !== id);
      setSel(nextT?.id ?? null);
      toast("Marked done", { label: "Undo", run: () => { update((d) => { d.threads.find((x) => x.id === id)!.status = "open"; }); setSel(id); } });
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
  const scoped = data.threads.filter((t) => inTab(threadChannel(t), chTab));
  const counts = { open: scoped.filter((t) => t.status === "open").length, unread: scoped.filter((t) => t.status === "open" && t.unread).length, high: scoped.filter((t) => t.status === "open" && t.priority === "high").length };
  const perChannel = (tab: ChannelTab) => data.threads.filter((t) => t.status === "open" && inTab(threadChannel(t), tab));
  const origin = th ? threadChannel(th) : "sms";
  const contact = p ? (p.pet ? p.pet.owner : p.name) : "";
  const emptyText: Record<Filter, string> = { open: "No open conversations", unread: "Nothing unread", high: "No urgent conversations", mine: "Nothing waiting for the front desk", done: "No finished conversations yet" };

  return (
    <div className={`inbox-page ${th ? "has-sel" : ""}`}>
      <div className="inbox-top">
        <div className="row sb inbox-title">
          <h1>Inbox</h1>
          <span className="muted small">{data.threads.filter((t) => t.status === "open").length} open across every channel</span>
        </div>
        <div className="chbar" role="tablist" aria-label="Channel">
          {CHANNEL_TABS.filter(([k]) => k === "all" || k === "sms" || k === "whatsapp" || k === "email" || k === "phone" || k === "portal" || k === chTab || data.threads.some((t) => inTab(threadChannel(t), k))).map(([k, label, icon]) => {
            const n = perChannel(k);
            const unread = n.filter((t) => t.unread).length;
            return (
              <button key={k} role="tab" aria-selected={chTab === k} className={chTab === k ? "on" : ""} onClick={() => setChTab(k)}
                aria-label={`${label}, ${n.length} open${unread ? `, ${unread} unread` : ""}`}>
                <Icon name={icon} />
                <span>{label}</span>
                <span className={`cnt ${unread ? "new" : ""}`}>{n.length}</span>
              </button>
            );
          })}
        </div>
      </div>
    <div className={`inbox ${th ? "has-sel" : ""}`}>
      <div className="col list-col">
        <div className="list-filters">
          <div className="seg" aria-label="Show">
            {([["open", "Open"], ["unread", `Unread ${counts.unread}`], ["high", `Urgent ${counts.high}`], ["mine", "Front desk"], ["done", "Done"]] as [Filter, string][]).map(([k, l]) => (
              <button key={k} className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        {list.map((t) => {
          const lm = last(t);
          const [il, ic] = intent(t);
          return (
            <button key={t.id} className={`thr ${t.id === sel ? "on" : ""} ${t.unread ? "unread" : ""} ${t.priority === "high" ? "urgent" : ""}`} aria-current={t.id === sel ? "true" : undefined} onClick={() => { autoSel.current = null; if (t.id === sel && t.unread) update((d) => { d.threads.find((x) => x.id === t.id)!.unread = false; }); setSel(t.id); }}>
              <div className="row sb">
                <span className="n">{pt(t.patientId).pet?.owner ?? pt(t.patientId).name}</span>
                <span className="tiny muted">{lm ? ago(lm.at) : ""}</span>
              </div>
              <div className="row" style={{ gap: 6, margin: "3px 0" }}>
                <ChannelPill ch={threadChannel(t)} />
                {t.priority === "high" ? <span className="pill bad">Urgent</span> : <span className={`pill ${ic}`}>{il}</span>}
                <span className="tiny muted grow right nowrap">{t.assignee}</span>
              </div>
              <div className="s">{t.unread && <span className="dot-new" aria-label="Unread" />}{lm ? lm.body : t.subject}</div>
            </button>
          );
        })}
        {list.length === 0 && (
          <EmptyState icon={chTab === "all" ? "inbox" : CHANNEL_ICON[chTab === "phone" ? "call" : chTab]} title={`${emptyText[filter]}${chTab !== "all" ? ` on ${CHANNEL_TABS.find((c) => c[0] === chTab)![1]}` : ""}`}
            hint={filter === "open" && chTab === "all" ? "Inbox zero. New texts, WhatsApp messages, emails, calls and chats land here." : undefined}
            action={chTab !== "all" || filter !== "open" ? <button className="btn sm" onClick={() => { setChTab("all"); setFilter("open"); }}>Show all open</button> : undefined} />
        )}
      </div>

      <div className="col conv">
        {!th || !p ? (
          <div style={{ margin: "auto" }}><EmptyState icon="inbox" title="Pick a conversation" hint="Replies go out on the channel you choose: text, WhatsApp, email or the patient app." /></div>
        ) : (
          <>
            <div className="row sb conv-head">
              <div className="row">
                <button className="btn ghost sm menu-btn" onClick={() => setSel(null)} aria-label="Back to conversations"><Icon name="back" /></button>
                <div>
                  <div className="b row" style={{ gap: 8 }}>{th.subject} {th.priority === "high" && <span className="pill bad">Urgent</span>}</div>
                  <div className="tiny muted"><Link href={`/patients/${p.id}`} className="ul">{p.pet ? `${p.pet.owner} · ${p.name}` : p.name}</Link> · via {channelLabel(origin)} · assigned to {th.assignee}</div>
                </div>
              </div>
              <div className="row">
                <select className="in assign" value={th.assignee} onChange={(e) => assign(e.target.value)} aria-label="Assign">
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
                    <span className="ch-ico"><Icon name={CHANNEL_ICON[m.channel]} size={12} />{channelLabel(m.channel)}</span>· {m.author} · {ago(m.at)} {m.ai && <AiChip label={m.dir === "out" ? "AI" : "AI summary"} />}
                  </div>
                  {m.channel === "voicemail" && m.dir === "in" && <div className="tiny" style={{ opacity: 0.7, marginBottom: 4 }}>▶ 0:24 · transcribed by ARIYA</div>}
                  <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                </div>
              ))}
              {th.messages.length === 0 && <EmptyState icon="sms" title={`Start a conversation with ${contact}`} hint="Pick a channel below. ARIYA can draft the first message." />}
              <div ref={endRef} />
            </div>
            <div className="composer">
              <div className="row sb wrap" style={{ marginBottom: 8 }}>
                <div className="seg reply-ch" role="radiogroup" aria-label="Reply on">
                  {replyChannels(origin).map((c) => (
                    <button key={c} role="radio" aria-checked={ch === c} className={ch === c ? "on" : ""} onClick={() => setCh(c)}>
                      <Icon name={CHANNEL_ICON[c]} size={14} />{c === "note" ? "Internal note" : channelLabel(c)}
                    </button>
                  ))}
                </div>
                <div className="row"><LiveTag live={live} /><button className="btn sm peri" onClick={draft} disabled={drafting}>{drafting ? <span className="dots">Drafting</span> : "✦ Draft reply"}</button></div>
              </div>
              <textarea className="in" aria-label={ch === "note" ? "Internal note" : `Reply by ${channelLabel(ch).toLowerCase()}`} placeholder={ch === "note" ? "Internal note, only your team sees this" : `Reply by ${channelLabel(ch).toLowerCase()}…`} value={body} onChange={(e) => { setBody(e.target.value); }} style={ch === "note" ? { background: "var(--warn2)" } : undefined}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
              <div className="row sb" style={{ marginTop: 8 }}>
                <span className="tiny muted">{aiDrafted ? "AI draft, review before sending" : ch === "note" ? "Only your team sees internal notes" : <>To {contact} by {channelLabel(ch)}{ch === "whatsapp" ? " (opted in)" : ""} <span className="kbd">⌘↵</span></>}</span>
                <button className="btn ink" onClick={send} disabled={!body.trim()}><Icon name="send" /> {ch === "note" ? "Add note" : `Send ${channelLabel(ch) === "Text" ? "text" : channelLabel(ch)}`}</button>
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
    </div>
  );
}
