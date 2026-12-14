"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { ago, date, money, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Channel, Thread } from "@/lib/types";
import { AiChip, Avatar, CHANNEL_ICON, EmptyState, LiveTag, channelLabel } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { TH, TIco } from "@/components/Tone";
import { checkRx } from "@/lib/safety";
import { shortLink } from "@/lib/links";
import { PayerMark } from "@/components/PayerMark";

type Filter = "open" | "unread" | "high" | "mine" | "done";

function intent(t: Thread) {
  const b = (t.subject + " " + t.messages.filter((m) => m.dir === "in").map((m) => m.body).join(" ")).toLowerCase();
  if (/chest|bruis|spread|stitch|licking|rash|limping|darker/.test(b)) return ["Clinical", "cond", "pulse"];
  if (/new patient|accepting|adopted|first time|bridal|how much|do you offer|do you take/.test(b)) return ["New lead", "notec", "plus"];
  if (/result|biopsy|lab kit/.test(b)) return ["Results", "lab", "lab"];
  if (/refill|prior auth|dupixent|apoquel|supplement|iron/.test(b)) return ["Rx / refill", "med", "pill"];
  if (/bill|superbill|claim|price|gift|credit|pay|membership/.test(b)) return ["Billing", "bill", "dollar"];
  if (/reschedul|move my|book|opening|saturday|session|late|appointment|vaccine/.test(b)) return ["Scheduling", "warn", "today"];
  return ["General", "", "chat"];
}

/** Reply templates. Texts, WhatsApp and email stay about scheduling; clinical wording only goes in the portal. */
function templatesFor(ch: Channel, kind: string): { name: string; body: string }[] {
  if (ch === "note") return [
    { name: "Call attempted", body: "Called, no answer. Left a voicemail asking for a call back. Will try again this afternoon." },
    { name: "Hand to nursing", body: "Clinical question, routing to nursing for a call back today." },
    { name: "Needs provider review", body: "Needs provider review before we reply. Flagged for the next open slot between visits." },
  ];
  if (ch === "portal") return [
    { name: "We got your message", body: "Hi {first}, thanks for your message. Your care team is reviewing it and will reply here today." },
    { name: "Results are normal", body: "Hi {first}, your recent results are normal and no changes are needed. Let us know if you have questions." },
    { name: kind === "vet" ? "Call us about this" : "A nurse will call", body: "Hi {first}, a nurse will call you today to talk this through. If anything gets worse before then, call us right away." },
  ];
  return [
    { name: "Offer times", body: "Hi {first}, we have openings Tuesday at 3:15 PM or Wednesday at 10:00 AM. Which works better?" },
    { name: "Booking link", body: "Hi {first}, you can pick a time that works for you here: {link}" },
    { name: "Confirm visit", body: "Hi {first}, you're confirmed at {practice}. Reply R if you need to reschedule." },
    { name: "Running late", body: "No problem, {first}. We'll hold your spot for 15 minutes. See you soon." },
    { name: "Move to portal", body: "Hi {first}, to keep your health information private we answer this in your patient portal. Your care team will reply there today." },
  ];
}

/** Response targets: symptoms in 30 minutes, clinical questions the same afternoon, everything else within a business day. */
function target(t: Thread): number {
  if (t.priority === "high") return 30;
  const [k] = intent(t);
  return k === "Clinical" || k === "Results" || k === "Rx / refill" ? 240 : 1440;
}
/** Minutes the patient has been waiting for a reply, or 0 if the practice spoke last. */
function waiting(t: Thread): number {
  const lastReal = [...t.messages].reverse().find((m) => m.dir !== "internal");
  return lastReal?.dir === "in" ? Math.max(0, Math.round((Date.now() - new Date(lastReal.at).getTime()) / 60000)) : 0;
}
const dur = (m: number) => (m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ""}`.trim() : `${Math.floor(m / 1440)}d`);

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
  const { data, specialty, update, toast } = useStore();
  const qt = useQuery("t");
  const qp = useQuery("p");
  const [filter, setFilter] = useState<Filter>("open");
  const [me, setMe] = useState("Front desk");
  const [kind, setKind] = useState<"patients" | "internal">("patients");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"priority" | "waiting" | "newest">("priority");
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
  const team = ["Front desk", "Nursing", "Billing", ...data.providers.map((x) => x.name)];
  const last = (t: Thread) => t.messages[t.messages.length - 1];
  const isInternal = (t: Thread) => t.messages.length > 0 && t.messages.every((m) => m.dir === "internal");
  const list = useMemo(() => data.threads
    .filter((t) => (filter === "done" ? t.status === "done" : t.status === "open"))
    .filter((t) => (kind === "internal" ? isInternal(t) || t.messages.some((m) => m.dir === "internal") : !isInternal(t)))
    .filter((t) => inTab(threadChannel(t), chTab))
    .filter((t) => (filter === "unread" ? t.unread : filter === "high" ? t.priority === "high" : filter === "mine" ? t.assignee === me : true))
    .filter((t) => { const s = q.trim().toLowerCase(); if (!s) return true; const p = data.patients.find((x) => x.id === t.patientId); return [t.subject, p?.name, p?.pet?.owner, ...t.messages.map((m) => m.body)].join(" ").toLowerCase().includes(s); })
    .sort((a, b) => sort === "newest" ? (last(b)?.at ?? "").localeCompare(last(a)?.at ?? "")
      : sort === "waiting" ? waiting(b) - waiting(a)
      // Urgent first, then anything past its response target, then newest.
      : (b.priority === "high" ? 1 : 0) - (a.priority === "high" ? 1 : 0) || Number(waiting(b) > target(b)) - Number(waiting(a) > target(a)) || (last(b)?.at ?? "").localeCompare(last(a)?.at ?? "")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.threads, filter, chTab, me, kind, q, sort]);

  // On tablets and desktops, open the top conversation instead of an empty pane (phones show the list first).
  useEffect(() => {
    if (!sel && !qt && !qp && list[0] && window.matchMedia("(min-width: 761px)").matches) { autoSel.current = list[0].id; setSel(list[0].id); }
  }, [sel, qt, qp, list]);

  const th = data.threads.find((t) => t.id === sel);
  const p = th ? pt(th.patientId) : null;

  useEffect(() => {
    if (!th) return;
    if (th.unread && autoSel.current !== th.id) update((d) => { d.threads.find((x) => x.id === th.id)!.unread = false; });
    // Clinical conversations are answered in the secure portal; texts, WhatsApp and email stay about scheduling.
    setCh(["Clinical", "Results", "Rx / refill"].includes(intent(th)[0]) || th.priority === "high" ? "portal" : defaultReply(threadChannel(th)));
    setBody("");
    setAiDrafted(false);
    { const box = endRef.current?.parentElement; if (box) box.scrollTop = box.scrollHeight; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  // Linear-style keys: J/K move through the list, E marks done, R jumps to the reply box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      const i = list.findIndex((x) => x.id === sel);
      if (e.key === "j" || e.key === "k") {
        const next = list[Math.min(Math.max((i < 0 ? -1 : i) + (e.key === "j" ? 1 : -1), 0), list.length - 1)];
        if (next) { e.preventDefault(); autoSel.current = null; setSel(next.id); document.querySelector(`[data-thr="${next.id}"]`)?.scrollIntoView({ block: "nearest" }); }
      } else if (e.key === "e" && th && th.status === "open") { e.preventDefault(); setStatus("done"); }
      else if (e.key === "r" && th) { e.preventDefault(); document.querySelector<HTMLTextAreaElement>(".composer textarea")?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  // Scroll only the message pane; scrollIntoView would also shift the list and page.
  useEffect(() => { const box = endRef.current?.parentElement; if (box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" }); }, [th?.messages.length]);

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
      d.threads.find((x) => x.id === th.id)!.messages.push({ id: uid("m"), dir: "out", channel: "call", author: "Front desk", body: `Outbound call, 3m 12s. Arrow summary: discussed "${th.subject.toLowerCase()}", ${p.firstName} confirmed next steps.`, at: new Date().toISOString(), ai: true });
    });
    toast("Call logged with AI summary (simulated)");
  }

  const next = p ? data.appointments.filter((a) => a.patientId === p.id && new Date(a.start).getTime() > Date.now() && a.status === "scheduled").sort((a, b) => a.start.localeCompare(b.start))[0] : undefined;
  const scoped = data.threads.filter((t) => inTab(threadChannel(t), chTab));
  const counts = { open: scoped.filter((t) => t.status === "open").length, unread: scoped.filter((t) => t.status === "open" && t.unread).length, high: scoped.filter((t) => t.status === "open" && t.priority === "high").length };
  const perChannel = (tab: ChannelTab) => data.threads.filter((t) => t.status === "open" && inTab(threadChannel(t), tab));
  const origin = th ? threadChannel(th) : "sms";
  const contact = p ? (p.pet ? p.pet.owner : p.name) : "";
  const emptyText: Record<Filter, string> = { open: "No open conversations", unread: "Nothing unread", high: "No urgent conversations", mine: `Nothing assigned to ${me}`, done: "No finished conversations yet" };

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
          <div className="row sb" style={{ marginBottom: 8, gap: 8 }}>
            <div className="seg kind-seg" role="tablist" aria-label="Conversations">
              <button role="tab" aria-selected={kind === "patients"} className={kind === "patients" ? "on" : ""} onClick={() => setKind("patients")}>{data.kind === "vet" ? "Clients" : "Patients"}</button>
              <button role="tab" aria-selected={kind === "internal"} className={kind === "internal" ? "on" : ""} onClick={() => setKind("internal")}>Internal</button>
            </div>
            <select className="in sort-pick" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort"><option value="priority">Urgent first</option><option value="waiting">Longest waiting</option><option value="newest">Newest</option></select>
          </div>
          <label className="search-in" style={{ margin: "0 0 8px" }}><Icon name="search" size={15} /><input className="in" placeholder="Search name or message" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search conversations" /></label>
          <div className="seg" aria-label="Show">
            {([["open", "Open"], ["unread", `Unread ${counts.unread}`], ["high", `Urgent ${counts.high}`], ["mine", "Mine"], ["done", "Done"]] as [Filter, string][]).map(([k, l]) => (
              <button key={k} className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
          <label className="row tiny muted me-pick">I&apos;m working as <select className="in" value={me} onChange={(e) => { setMe(e.target.value); setFilter("mine"); }}>{team.map((a) => <option key={a}>{a}</option>)}</select></label>
        </div>
        {list.map((t) => {
          const lm = last(t);
          const [il] = intent(t);
          return (
            <button key={t.id} data-thr={t.id} className={`thr ${t.id === sel ? "on" : ""} ${t.unread ? "unread" : ""} ${t.priority === "high" ? "urgent" : ""}`} aria-current={t.id === sel ? "true" : undefined} onClick={() => { autoSel.current = null; if (t.id === sel && t.unread) update((d) => { d.threads.find((x) => x.id === t.id)!.unread = false; }); setSel(t.id); }}>
              {/* Three quiet lines: who and when, what it is about, the last words. Color only for urgent or overdue. */}
              <div className="row sb">
                <span className="n">{pt(t.patientId).pet?.owner ?? pt(t.patientId).name}</span>
                <span className="tiny muted nowrap">{lm ? ago(lm.at) : ""}</span>
              </div>
              <div className="thr-meta tiny">
                <Icon name={CHANNEL_ICON[threadChannel(t)]} size={12} />
                <span>{channelLabel(threadChannel(t))}</span>
                <span>{il}</span>
                {t.priority === "high" ? <span className="urg"><Icon name="alert" size={12} /> Urgent</span> : <span>{t.assignee}</span>}
                {t.status === "open" && waiting(t) > target(t) && <span className="late">{dur(waiting(t))}, over {dur(target(t))}</span>}
              </div>
              <div className="s">{t.unread && <span className="dot-new" aria-label="Unread" />}{lm ? lm.body : t.subject}</div>
            </button>
          );
        })}
        {list.length === 0 && (
          <EmptyState icon={chTab === "all" ? "inbox" : CHANNEL_ICON[chTab === "phone" ? "call" : chTab]} art={filter === "open" && chTab === "all" ? "inbox" : undefined} title={`${emptyText[filter]}${chTab !== "all" ? ` on ${CHANNEL_TABS.find((c) => c[0] === chTab)![1]}` : ""}`}
            hint={filter === "open" && chTab === "all" ? "Inbox zero. New texts, WhatsApp messages, emails, calls and chats land here." : undefined}
            action={chTab !== "all" || filter !== "open" ? <button className="btn sm" onClick={() => { setChTab("all"); setFilter("open"); }}>Show all open</button> : undefined} />
        )}
      </div>

      <div className="col conv">
        {!th || !p ? (
          <div style={{ margin: "auto" }}><EmptyState icon="inbox" art="inbox" title="Pick a conversation" hint="Replies go out on the channel you choose: text, WhatsApp, email or the patient app." /></div>
        ) : (
          <>
            <div className="row sb conv-head">
              <div className="row">
                <button className="btn ghost sm menu-btn" onClick={() => setSel(null)} aria-label="Back to conversations"><Icon name="back" /></button>
                <div>
                  <div className="b row" style={{ gap: 8 }}>{th.subject} {th.priority === "high" && <span className="pill bad"><Icon name="alert" size={12} /> Urgent</span>}</div>
                  <div className="tiny muted"><Link href={`/patients/${p.id}`} className="ul">{p.pet ? `${p.pet.owner} · ${p.name}` : p.name}</Link> · via {channelLabel(origin)} · assigned to {th.assignee}</div>
                </div>
              </div>
              <div className="row">
                <select className="in assign" value={th.assignee} onChange={(e) => assign(e.target.value)} aria-label="Assign">
                  {team.map((a) => <option key={a}>{a}</option>)}
                </select>
                <button className="btn sm" onClick={logCall}><Icon name="phone" /> Call</button>
                {th.status === "open" ? <button className="btn sm ink" onClick={() => setStatus("done")}><Icon name="check" /> Done</button> : <button className="btn sm" onClick={() => setStatus("open")}>Reopen</button>}
              </div>
            </div>
            <div className="msgs" tabIndex={0} role="log" aria-label="Conversation">
            {th.priority === "high" && th.status === "open" && (
              <div className="triage" role="note"><Icon name="alert" size={16} /><span><b>Symptom message.</b> {p.pet ? "A nurse or tech" : "A nurse"} should call back within 30 minutes{waiting(th) ? ` (waiting ${dur(waiting(th))})` : ""}. If it sounds severe, tell the {p.pet ? "owner to go to the nearest emergency hospital" : "patient to call 911"}. Document the call here.</span></div>
            )}
            {th.status === "open" && <RefillPanel th={th} />}
              {th.messages.map((m) => (
                <div key={m.id} className={`msg ${m.dir}`}>
                  <div className="meta">
                    <span className="ch-ico"><Icon name={CHANNEL_ICON[m.channel]} size={12} />{channelLabel(m.channel)}</span>· {m.author} · {ago(m.at)} {m.ai && <AiChip label={m.dir === "out" ? "AI" : "AI summary"} />}
                  </div>
                  {m.channel === "voicemail" && m.dir === "in" && <div className="tiny" style={{ opacity: 0.7, marginBottom: 4 }}>▶ 0:24 · transcribed by Arrow</div>}
                  <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                </div>
              ))}
              {th.messages.length === 0 && <EmptyState icon="sms" title={`Start a conversation with ${contact}`} hint="Pick a channel below. Arrow can draft the first message." />}
              <div ref={endRef} />
            </div>
            <div className="composer">
              <div className="row sb wrap" style={{ marginBottom: 8 }}>
                <div className="seg" role="tablist" aria-label="Write">
                  <button role="tab" aria-selected={ch !== "note"} className={ch !== "note" ? "on" : ""} onClick={() => ch === "note" && setCh(defaultReply(origin))}>Reply</button>
                  <button role="tab" aria-selected={ch === "note"} className={ch === "note" ? "on" : ""} onClick={() => setCh("note")}>Internal note</button>
                </div>
                <div className="row">
                  <select className="in tpl-pick" value="" onChange={(e) => { const t = templatesFor(ch, data.kind)[Number(e.target.value)]; if (t) setBody(t.body.replaceAll("{first}", p.pet ? p.pet.owner.split(" ")[0] : p.firstName).replaceAll("{practice}", data.practice).replaceAll("{link}", shortLink("book", p.id, specialty))); }} aria-label="Insert a template">
                    <option value="">Templates</option>
                    {templatesFor(ch, data.kind).map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
                  </select>
                  <LiveTag live={live} /><button className="btn sm peri" onClick={draft} disabled={drafting}>{drafting ? <span className="dots">Drafting</span> : "Draft reply"}</button>
                </div>
              </div>
              <textarea className="in" aria-label={ch === "note" ? "Internal note" : `Reply by ${channelLabel(ch).toLowerCase()}`} placeholder={ch === "note" ? "Internal note, only your team sees this" : `Reply by ${channelLabel(ch).toLowerCase()}…`} value={body} onChange={(e) => { setBody(e.target.value); }} style={ch === "note" ? { background: "var(--warn2)" } : undefined}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
              <div className="row sb" style={{ marginTop: 8, gap: 10 }}>
                <span className="tiny muted">{aiDrafted ? "Draft, review before sending" : ch === "note" ? "Only your team sees internal notes" : <>To {contact}{ch === "whatsapp" ? " (opted in)" : ""}{ch === "sms" || ch === "whatsapp" || ch === "email" ? ". Scheduling only, health details go in the portal" : ""} <span className="kbd">⌘↵</span></>}</span>
                <div className="send-group">
                  {ch !== "note" && (
                    <label className="send-ch"><Icon name={CHANNEL_ICON[ch]} size={14} /><span className="sr">Send by</span>
                      <select value={ch} onChange={(e) => setCh(e.target.value as Channel)}>{replyChannels(origin).filter((c) => c !== "note").map((c) => <option key={c} value={c}>{channelLabel(c)}</option>)}</select>
                    </label>
                  )}
                  <button className="btn ink" onClick={send} disabled={!body.trim()}><Icon name="send" /> {ch === "note" ? "Add note" : "Send"}</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="col ctx">
        {p && (
          <div style={{ padding: 18 }} className="stack s16">
            <div className="row"><Avatar name={p.name} patient={p} size="lg" /><div><div className="b">{p.name}</div><div className="tiny muted">{p.pet ? `${p.pet.breed} · Owner ${p.pet.owner}` : `${p.age}${p.sex} · ${p.phone}`}</div></div></div>
            <div className="list small">
              <div className="irow"><TIco tone="med" icon="shield" size={12} /><span className="muted grow">Plan</span><span>{p.membership ?? <PayerMark payer={p.payer} />}</span></div>
              <div className="irow"><TIco tone="warn" icon="today" size={12} /><span className="muted grow">Next visit</span><span className={next ? "hv-t b" : ""}>{next ? `${date(next.start)} ${time(next.start)}` : "None"}</span></div>
              <div className="irow"><TIco tone="note" icon="clock" size={12} /><span className="muted grow">Last visit</span><span>{p.lastVisit ? ago(p.lastVisit) : "New"}</span></div>
              <div className="irow"><TIco tone={p.balance ? "cond" : "ok"} icon="card" size={12} /><span className="muted grow">Balance</span><span className={p.balance ? "down b" : ""}>{money(p.balance, true)}</span></div>
              <div className="irow"><TIco tone="bill" icon="dollar" size={12} /><span className="muted grow">Lifetime value</span><span className="hv-t b">{money(p.ltv)}</span></div>
            </div>
            <div className="row wrap" style={{ gap: 8 }}>
              <Link className="btn" href={`/schedule?book=${p.id}`}><Icon name="plus" /> Book visit</Link>
              <Link className="btn" href={`/patients/${p.id}`}>Open chart</Link>
            </div>
            <div>
              <TH tone="cond">Problems</TH>
              <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>{p.problems.map((x) => <span key={x.code} className="pill cond">{x.label}</span>)}{!p.problems.length && <span className="small muted">None recorded</span>}</div>
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}

/** Refill protocol: a nurse can send a refill when the drug is on the active list, the patient was seen within a year, and the safety checks pass. Anything else goes to a visit. */
function RefillPanel({ th }: { th: Thread }) {
  const { data, specialty, update, toast } = useStore();
  const asks = th.messages.filter((m) => m.dir === "in").map((m) => m.body).join(" ");
  if (!/refill|almost out|running out|ran out/i.test(th.subject + " " + asks)) return null;
  const p = data.patients.find((x) => x.id === th.patientId)!;
  const med = p.meds.find((m) => m !== "None" && asks.toLowerCase().includes(m.split(" ")[0].toLowerCase()));
  const seenDays = p.lastVisit ? Math.floor((Date.now() - new Date(p.lastVisit).getTime()) / 86400000) : null;
  const chk = med ? checkRx(med, { allergies: p.allergies, meds: p.meds.filter((m) => m !== med) }) : null;
  const rules = [
    { ok: !!med, text: med ? `${med} is on the active med list` : "The drug asked for isn't on the active med list" },
    { ok: seenDays !== null && seenDays <= 365, text: seenDays === null ? "No visit on file" : `Last seen ${seenDays} days ago (within 12 months: ${seenDays <= 365 ? "yes" : "no"})` },
    { ok: !!chk && !chk.allergy && !chk.interactions.length, text: !chk ? "Safety checks need a drug" : chk.allergy ?? (chk.interactions[0] ?? "No allergy or interaction flags") },
  ];
  const ok = rules.every((r) => r.ok);
  const contact = p.pet ? p.pet.owner.split(" ")[0] : p.firstName;
  // Medication details only go through the secure portal; texts, WhatsApp and email stay about scheduling.
  const replyOn: Channel = "portal";
  function approve() {
    const now = new Date().toISOString();
    update((d) => {
      const [drug, ...rest] = med!.split(/ (?=\d)/);
      d.prescriptions.unshift({ id: uid("rx"), patientId: p.id, drug: med!, sig: rest.join(" ") || "As directed", qty: "90", refills: 1, pharmacy: d.kind === "vet" ? "In-house pharmacy" : "CVS #4410, Main St", status: "sent", at: now });
      const t = d.threads.find((x) => x.id === th.id)!;
      t.messages.push({ id: uid("m"), dir: "internal", channel: "note", author: "Nursing", body: `Refill sent per protocol: ${drug}. Checks passed.`, at: now });
      t.messages.push({ id: uid("m"), dir: "out", channel: replyOn, author: "Nursing", body: `Hi ${contact}, your ${med!.split(" ")[0]} refill is on its way to the pharmacy. It's usually ready in about 2 hours.`, at: now });
      t.status = "done"; t.unread = false;
    });
    toast("Refill sent and the patient told");
  }
  function needsVisit() {
    const now = new Date().toISOString();
    update((d) => {
      const t = d.threads.find((x) => x.id === th.id)!;
      t.messages.push({ id: uid("m"), dir: "out", channel: "sms", author: "Nursing", body: `Hi ${contact}, it's time to book a visit with us. Pick a time here: ${shortLink("book", p.id, specialty)}`, at: now });
      t.assignee = "Front desk";
    });
    toast("Booking link sent; handed to the front desk");
  }
  return (
    <div className="refill" aria-label="Refill request">
      <div className="row sb wrap"><b className="small">Refill request{med ? `: ${med}` : ""}</b><span className={`pill ${ok ? "ok" : "warn"}`}>{ok ? "Meets protocol" : "Needs provider review"}</span></div>
      <ul className="checks" style={{ margin: "6px 0 8px" }}>{rules.map((r) => <li key={r.text} className={r.ok ? "ok" : "soft"}><span aria-hidden="true">{r.ok ? "✓" : "!"}</span> {r.text}</li>)}</ul>
      <div className="row wrap"><button className="btn sm ink" disabled={!ok} onClick={approve}>Send refill</button><button className="btn sm" onClick={needsVisit}>Needs a visit first</button></div>
    </div>
  );
}
