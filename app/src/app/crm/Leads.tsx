"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { ago, date, money, time, uid } from "@/lib/format";
import type { Lead, LeadSource, LeadStatus, PracticeData } from "@/lib/types";
import { LEAD_SOURCES, LEAD_STATUS, aOrAn, convertLead, enroll, fillLead, sourceIsAgent } from "@/lib/leads";
import { openSlots } from "@/lib/slots";
import { BarList } from "@/components/charts";
import { Avatar, Drawer, EmptyState, Kpi } from "@/components/ui";

type Filter = "open" | LeadStatus | "all";
const DAY = 86400000;
const OPEN: LeadStatus[] = ["new", "contacted", "booked"];

function followLabel(iso?: string) {
  if (!iso) return { t: "-", tone: "" };
  const d = new Date(iso), now = new Date();
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const diff = Math.floor((d.getTime() - today.getTime()) / DAY);
  if (d.getTime() < now.getTime()) return { t: diff === 0 ? `Due ${time(iso)}` : "Overdue", tone: "bad" };
  if (diff === 0) return { t: `Today ${time(iso)}`, tone: "warn" };
  if (diff === 1) return { t: "Tomorrow", tone: "" };
  return { t: date(iso, { weekday: "short", month: "short", day: "numeric" }), tone: "" };
}

export function LeadsView({ who, onPatientCampaigns }: { who: string; onPatientCampaigns: () => void }) {
  const { data, update, toast } = useStore();
  const [filter, setFilter] = useState<Filter>("open");
  const [q, setQ] = useState("");
  const [selId, setSelId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const all = data.leads ?? [];
  const seqs = data.leadSequences ?? [];
  const now = Date.now();

  const count = (s: LeadStatus) => all.filter((l) => l.status === s).length;
  const shown = all
    .filter((l) => filter === "all" ? true : filter === "open" ? OPEN.includes(l.status) : l.status === filter)
    .filter((l) => !q.trim() || `${l.name} ${l.email} ${l.phone} ${l.interest}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const week = all.filter((l) => now - new Date(l.createdAt).getTime() < 7 * DAY).length;
  const fast = all.filter((l) => { const r = l.events.find((e) => e.by === "Arrow"); return r && new Date(r.at).getTime() - new Date(l.createdAt).getTime() <= 2 * 60000; }).length;
  const won = seqs.reduce((s, n) => s + n.booked, 0);
  const rev = seqs.reduce((s, n) => s + n.revenue, 0);
  const src = useMemo(() => {
    const m: Record<string, number> = {};
    all.forEach((l) => (m[l.source] = (m[l.source] ?? 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [all]);
  const sel = all.find((l) => l.id === selId) ?? null;
  const stages: [Filter, string, number][] = [["new", "New", count("new")], ["contacted", "Contacted", count("contacted")], ["booked", "Visit booked", count("booked")], ["patient", `Became ${who}`, count("patient")]];

  return (
    <>
      <div className="grid g4">
        <Kpi label="New leads" value={String(week)} delta="Last 7 days" up />
        <Kpi label="Answered in a minute" value={`${Math.round((fast / Math.max(1, all.length)) * 100)}%`} delta="First reply sent by Arrow" up />
        <Kpi label={`Leads who booked`} value={String(won)} delta="From lead campaigns, last 30 days" up />
        <Kpi label="Revenue from leads" value={money(rev)} delta="First visits booked from a lead campaign" up />
      </div>

      <div className="split">
        <div className="card pad0 tw" role="region" aria-label="Leads">
          <div className="ch lead-ch">
            <h2>Leads</h2>
            <div className="row" style={{ gap: 8 }}>
              <input className="in lead-q" type="search" placeholder="Name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" />
              <button className="btn cta sm" onClick={() => setAdding(true)}>New lead</button>
            </div>
          </div>
          <div className="lead-stages" role="group" aria-label="Filter by stage">
            {stages.map(([k, l, n]) => (
              <button key={k} type="button" className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(filter === k ? "open" : k)}>
                <span className="tiny muted">{l}</span><b>{n}</b>
              </button>
            ))}
          </div>
          <div className="lead-show tiny">
            {(["open", "lost", "all"] as Filter[]).map((k) => (
              <button key={k} type="button" className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{k === "open" ? "Open" : k === "lost" ? "Not now" : "All"} <span className="muted">{k === "open" ? all.filter((l) => OPEN.includes(l.status)).length : k === "lost" ? count("lost") : all.length}</span></button>
            ))}
          </div>
          {shown.length ? (
            <table className="t resp lead-t">
              <thead><tr><th>Lead</th><th>Status</th><th>Follow-up</th><th>Campaign</th><th className="right">Age</th></tr></thead>
              <tbody>
                {shown.map((l) => {
                  const f = followLabel(l.followUpAt);
                  const seq = seqs.find((s) => s.id === l.sequenceId);
                  const open = l.tasks.filter((t) => !t.done).length;
                  return (
                    <tr key={l.id} className="click" onClick={() => setSelId(l.id)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") setSelId(l.id); }}>
                      <td><div className="row" style={{ gap: 10 }}><Avatar name={l.name} patient={l} /><div><div className="b">{l.name}</div><div className="tiny muted">{l.interest} · {l.source}</div></div></div></td>
                      <td><span className={`pill ${LEAD_STATUS[l.status].tone}`}>{l.status === "patient" ? `Became ${who.replace(/s$/, "")}` : LEAD_STATUS[l.status].label}</span></td>
                      <td><div className="lead-cell">{l.followUpAt ? <span className={`pill ${f.tone}`}>{f.t}</span> : <span className="muted">-</span>}{open ? <div className="tiny muted">{open} task{open > 1 ? "s" : ""}</div> : null}</div></td>
                      <td className="small">{seq ? <div className="lead-cell"><div>{seq.name}</div><div className="tiny muted">Step {Math.min(l.sequenceStep ?? 0, seq.steps.length)} of {seq.steps.length}</div></div> : <span className="muted">-</span>}</td>
                      <td className="right tiny muted">{ago(l.createdAt).replace(" ago", "")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <EmptyState icon="send" art="send" title="No leads here" hint="New inquiries from calls, forms, chat and ads land here on their own." />}
        </div>

        <div className="stack s16">
          <div className="card">
            <div className="ch"><h2>Lead campaigns</h2><span className="tiny muted">Always on</span></div>
            <p className="muted small" style={{ marginBottom: 8 }}>Text and email that work each lead until they book. Replies stop the sequence and come to you.</p>
            <div className="list">
              {seqs.map((s) => (
                <div key={s.id} className="row sb" style={{ alignItems: "flex-start" }}>
                  <div>
                    <div className="b small">{s.name}</div>
                    <div className="tiny muted">{s.steps.map((x) => `${x.channel === "sms" ? "Text" : "Email"} ${x.afterHours === 0 ? "now" : x.afterHours < 24 ? `in ${x.afterHours}h` : `day ${Math.round(x.afterHours / 24)}`}`).join(" · ")}</div>
                    <div className="tiny">{s.booked} of {s.entered} booked · <b>{money(s.revenue)}</b></div>
                  </div>
                  <label className="switch"><input type="checkbox" checked={s.on} aria-label={`${s.name} on`} onChange={(e) => { const on = e.target.checked; update((d) => { const x = d.leadSequences?.find((y) => y.id === s.id); if (x) x.on = on; }); toast(on ? `${s.name} is on` : `${s.name} paused. Leads in it get nothing more`); }} /><span /></label>
                </div>
              ))}
            </div>
            <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={onPatientCampaigns}>Campaigns for {who} →</button>
          </div>
          <div className="card">
            <div className="ch"><h2>Where leads come from</h2></div>
            <BarList share fmt={(v) => String(v)} rows={src.map(([k, v]) => ({ label: k, value: v, color: sourceIsAgent(k as LeadSource) ? "var(--ariya-blue)" : "var(--ariya-pastel-blue)" }))} />
            <p className="tiny muted" style={{ marginTop: 10 }}>Dark bars are leads Anna caught on calls and chat.</p>
          </div>
        </div>
      </div>

      {sel && <LeadDrawer lead={sel} who={who} onClose={() => setSelId(null)} />}
      {adding && <NewLead onClose={() => setAdding(false)} onAdded={(id) => { setAdding(false); setFilter("open"); setSelId(id); }} />}
    </>
  );
}

function NewLead({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) {
  const { data, update, toast } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState<LeadSource>("Website form");
  const [interest, setInterest] = useState(data.visitTypes[0]?.name ?? "New patient visit");
  const [consent, setConsent] = useState(true);
  const ok = name.trim().split(/\s+/).length >= 1 && name.trim().length > 1 && (phone.trim() || email.includes("@"));
  const add = () => {
    const id = uid("ld");
    let sent = false;
    update((d) => {
      const vt = d.visitTypes.find((v) => v.name === interest);
      const nm = name.trim();
      const l: Lead = {
        id, name: nm, firstName: nm.split(/\s+/)[0], age: 40, sex: "F", phone: phone.trim(), email: email.trim(), source, interest, status: "new",
        createdAt: new Date().toISOString(), owner: "Front desk", consentMarketing: consent, tasks: [], value: Math.round(vt?.price ?? 200),
        events: [{ at: new Date().toISOString(), by: "Staff", text: `Added by the front desk. Asked about ${aOrAn(interest.toLowerCase())}.` }],
        followUpAt: new Date(Date.now() + 3 * 3600000).toISOString(),
      };
      enroll(d, l, source === "Anna, after hours" ? "after-hours" : "new");
      sent = l.status === "contacted";
      (d.leads ??= []).unshift(l);
    });
    toast(sent ? `${name.trim().split(/\s+/)[0]} added. Arrow texted a booking link (simulated)` : "Lead added");
    onAdded(id);
  };
  return (
    <Drawer title="New lead" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn cta" disabled={!ok} onClick={add}>Add lead</button></>}>
      <div className="stack s12">
        <label className="field"><span>Name</span><input className="in" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
        <div className="grid g2">
          <label className="field"><span>Mobile</span><input className="in" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          <label className="field"><span>Email</span><input className="in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        </div>
        <div className="grid g2">
          <label className="field"><span>Source</span><select className="in" value={source} onChange={(e) => setSource(e.target.value as LeadSource)}>{LEAD_SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="field"><span>Interested in</span><select className="in" value={interest} onChange={(e) => setInterest(e.target.value)}>{data.visitTypes.map((v) => <option key={v.name}>{v.name}</option>)}</select></label>
        </div>
        <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />They agreed to texts and email from the practice</label>
        <p className="tiny muted">With consent, the New lead welcome campaign texts them a booking link right away.</p>
      </div>
    </Drawer>
  );
}

function LeadDrawer({ lead: l, who, onClose }: { lead: Lead; who: string; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const seqs = data.leadSequences ?? [];
  const [ch, setCh] = useState<"sms" | "email">("sms");
  const [msg, setMsg] = useState("");
  const [task, setTask] = useState("");
  const mins = data.visitTypes.find((v) => v.name === l.interest)?.minutes ?? 30;
  const slots = useMemo(() => openSlots(data, new Date(), 6, mins).filter((_, i) => i % 3 === 0).slice(0, 4), [data, mins]);
  const [slot, setSlot] = useState<string>("");
  const pick = slots.find((s) => s.id === slot) ?? slots[0];
  const one = who.replace(/s$/, "");
  const edit = (f: (x: Lead, d: PracticeData) => void) => update((d) => { const x = d.leads?.find((y) => y.id === l.id); if (x) f(x, d); });

  const send = () => {
    const body = msg.trim();
    if (!body) return;
    edit((x) => { x.events.push({ at: new Date().toISOString(), by: "Staff", text: body, channel: ch }); if (x.status === "new") x.status = "contacted"; });
    setMsg(""); toast(`${ch === "sms" ? "Text" : "Email"} sent to ${l.firstName} (simulated)`);
  };
  const draft = () => setMsg(fillLead(ch === "sms" ? "Hi {first}, it's {practice}. I can get you in for a {interest} this week. Want me to hold a time? Or book here:" : "Hi {first},\n\nThanks for asking about a {interest}. Here's what to expect, what it costs and our next open times. Reply with a day that works and I'll book it.\n\n{practice}", l, data.practice));
  const follow = (h: number) => { const at = new Date(Date.now() + h * 3600000); if (h >= 24) at.setHours(9, 30, 0, 0); edit((x) => { x.followUpAt = at.toISOString(); }); toast(`Follow-up set for ${date(at.toISOString(), { weekday: "short" })} ${time(at.toISOString())}`); };
  const done = l.status === "patient" || l.status === "booked";

  return (
    <Drawer title={<span className="row" style={{ gap: 10 }}><Avatar name={l.name} patient={l} />{l.name}</span>} onClose={onClose}
      footer={!done ? <>
        {l.status !== "lost" ? <button className="btn" onClick={() => { edit((x, d) => { x.status = "lost"; x.lostReason = "Not ready yet"; x.followUpAt = undefined; x.events.push({ at: new Date().toISOString(), by: "Staff", text: "Marked not now. Moved to the win-back campaign." }); enroll(d, x, "lost"); }); toast("Marked not now. The win-back campaign checks in later"); }}>Not now</button>
          : <button className="btn" onClick={() => { edit((x) => { x.status = "contacted"; x.events.push({ at: new Date().toISOString(), by: "Staff", text: "Reopened" }); }); toast("Reopened"); }}>Reopen</button>}
        <button className="btn cta" onClick={() => { let pid = ""; update((d) => { const x = d.leads?.find((y) => y.id === l.id); if (x) pid = convertLead(d, x, pick ? { providerId: pick.providerId, start: pick.start, minutes: mins } : undefined).patient.id; }); toast(pick ? `${l.firstName} is now a ${one}, booked ${pick.label}` : `${l.firstName} is now a ${one}`); void pid; }}>
          {pick ? `Make ${one} and book` : `Make ${one}`}
        </button>
      </> : undefined}>
      <div className="stack s16">
        <div className="lead-meta small">
          <div><span className="muted">Status</span><span className={`pill ${LEAD_STATUS[l.status].tone}`}>{l.status === "patient" ? `Became a ${one}` : LEAD_STATUS[l.status].label}</span></div>
          <div><span className="muted">Interested in</span><b>{l.interest}</b></div>
          <div><span className="muted">Source</span><b>{l.source}</b></div>
          <div><span className="muted">Contact</span><b>{l.phone || l.email}</b></div>
          <div><span className="muted">Value</span><b>{money(l.value)}</b></div>
          <div><span className="muted">Consent</span><b>{l.consentMarketing ? "Texts and email" : "None yet"}</b></div>
        </div>

        {done && l.patientId ? <div className="lead-box row sb"><span className="small">Now a {one}. Patient campaigns take it from here.</span><Link className="btn sm" href={`/patients/${l.patientId}`}>Open chart</Link></div> : null}

        {!done && (
          <div className="lead-box stack s8">
            <div className="b small">Make {l.firstName} a {one} in one step</div>
            <p className="tiny muted">Creates the chart from this lead, books the first visit and texts intake forms. The lead campaign gets the credit.</p>
            {slots.length ? (
              <div className="lead-slots" role="radiogroup" aria-label="First visit">
                {slots.map((s) => <button key={s.id} type="button" role="radio" aria-checked={pick?.id === s.id} className={pick?.id === s.id ? "on" : ""} onClick={() => setSlot(s.id)}>{s.label.replace(/ with .*/, "")}<span className="tiny muted">{data.providers.find((p) => p.id === s.providerId)?.name}</span></button>)}
              </div>
            ) : <p className="tiny muted">No open times in the next few days. Make them a {one} now and book later.</p>}
          </div>
        )}

        <div>
          <div className="ch"><h3 className="small b">Lead campaign</h3></div>
          <select className="in" value={l.sequenceId ?? ""} disabled={done} aria-label="Lead campaign" onChange={(e) => { const id = e.target.value; edit((x, d) => { x.sequenceId = id || undefined; x.sequenceStep = 0; const s = d.leadSequences?.find((y) => y.id === id); if (s) s.entered++; }); toast(id ? `Added to ${seqs.find((s) => s.id === id)?.name}` : "Taken out of the campaign"); }}>
            <option value="">Not in a campaign</option>
            {seqs.map((s) => <option key={s.id} value={s.id} disabled={!s.on}>{s.name}{s.on ? "" : " (paused)"}</option>)}
          </select>
        </div>

        {!done && (
          <div className="stack s8">
            <h3 className="small b">Follow-up</h3>
            <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
              {l.followUpAt ? <span className={`pill ${followLabel(l.followUpAt).tone}`}>{followLabel(l.followUpAt).t}</span> : null}
              <button className="btn sm" onClick={() => follow(2)}>In 2 hours</button>
              <button className="btn sm" onClick={() => follow(24)}>Tomorrow</button>
              <button className="btn sm" onClick={() => follow(72)}>In 3 days</button>
            </div>
            <div className="list">
              {l.tasks.map((t) => (
                <label key={t.id} className="row small" style={{ gap: 8 }}>
                  <input type="checkbox" checked={t.done} onChange={(e) => { const v = e.target.checked; edit((x) => { const y = x.tasks.find((z) => z.id === t.id); if (y) y.done = v; if (v) x.events.push({ at: new Date().toISOString(), by: "Staff", text: `Done: ${t.text}` }); }); }} />
                  <span style={{ textDecoration: t.done ? "line-through" : undefined }}>{t.text}</span><span className="tiny muted">{date(t.due, { weekday: "short" })}</span>
                </label>
              ))}
            </div>
            <form className="row" style={{ gap: 6 }} onSubmit={(e) => { e.preventDefault(); const t = task.trim(); if (!t) return; edit((x) => { x.tasks.push({ id: uid("lt"), text: t, due: x.followUpAt ?? new Date(Date.now() + DAY).toISOString(), done: false }); }); setTask(""); }}>
              <input className="in" placeholder="Add a task, like Call about insurance" value={task} onChange={(e) => setTask(e.target.value)} aria-label="New task" />
              <button className="btn sm" disabled={!task.trim()}>Add</button>
            </form>
          </div>
        )}

        {!done && (
          <div className="stack s8">
            <div className="row sb"><h3 className="small b">Message {l.firstName}</h3>
              <div className="seg"><button className={ch === "sms" ? "on" : ""} onClick={() => setCh("sms")} disabled={!l.phone}>Text</button><button className={ch === "email" ? "on" : ""} onClick={() => setCh("email")} disabled={!l.email}>Email</button></div>
            </div>
            <textarea className="in" rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} aria-label="Message" placeholder={`Write to ${l.firstName}…`} />
            <div className="row sb"><button className="btn ghost sm" onClick={draft}>Draft with Arrow</button><button className="btn sm cta" onClick={send} disabled={!msg.trim()}>Send</button></div>
          </div>
        )}

        <div>
          <h3 className="small b" style={{ marginBottom: 6 }}>Activity</h3>
          <ol className="lead-tl">
            {[...l.events].reverse().map((e, i) => (
              <li key={i}><span className={`lead-by by-${e.by.toLowerCase()}`}>{e.by === "Lead" ? l.firstName : e.by}</span><p className="small">{e.text}</p><time className="tiny muted">{ago(e.at)}{e.channel ? ` · ${e.channel === "sms" ? "Text" : e.channel === "email" ? "Email" : e.channel === "call" ? "Call" : e.channel === "chat" ? "Chat" : e.channel === "instagram" ? "Instagram" : e.channel}` : ""}</time></li>
            ))}
          </ol>
        </div>
      </div>
    </Drawer>
  );
}
