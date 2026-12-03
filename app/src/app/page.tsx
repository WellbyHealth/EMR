"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { SPECIALTIES } from "@/lib/specialties";
import { ago, dayKey, isToday, money, time } from "@/lib/format";
import { Avatar, Kpi, STATUS_PILL } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { BriefingCard } from "@/components/BriefingCard";
import { needsYou } from "@/lib/briefing";

export default function Today() {
  const { data, specialty, update, ask } = useStore();
  const cfg = SPECIALTIES[specialty];
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const prov = (id: string) => data.providers.find((p) => p.id === id)!;
  const today = data.appointments.filter((a) => isToday(a.start) && a.status !== "cancelled").sort((a, b) => a.start.localeCompare(b.start));
  const next = today.find((a) => a.status === "checked-in" || a.status === "scheduled" || a.status === "in-room");
  const done = today.filter((a) => a.status === "done").length;
  const now = Date.now();
  const sumSince = (days: number) => data.payments.filter((p) => now - new Date(p.at).getTime() < days * 86400000).reduce((s, p) => s + p.amount, 0);
  const collectedToday = data.payments.filter((p) => isToday(p.at)).reduce((s, p) => s + p.amount, 0);
  const openThreads = data.threads.filter((t) => t.status === "open");
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const n0 = data.providers[0].name;
  const first = n0.startsWith("Dr.") ? `Dr. ${n0.split(" ").slice(-1)[0]}` : n0.split(" ")[0];
  const aiNotes = data.patients.reduce((s, p) => s + p.notes.filter((n) => n.aiDrafted).length, 0);
  const agentBooked = data.appointments.filter((a) => a.source.startsWith("ARIYA") || a.source === "Partner AI assistant").length;

  // 7-day revenue bars
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = dayKey(d);
    return { label: d.toLocaleDateString("en-US", { weekday: "short" }), v: data.payments.filter((p) => dayKey(p.at) === k).reduce((s, p) => s + p.amount, 0) };
  });
  const max = Math.max(1, ...days.map((d) => d.v));

  const members = data.patients.filter((p) => p.membership);
  const mrr = members.reduce((s, p) => s + Number((p.membership!.match(/\$(\d+)/) || [0, 0])[1]), 0);
  const ar = data.claims.filter((c) => c.status === "submitted").reduce((s, c) => s + c.billed, 0);
  const needs = needsYou(data).map((t) => ({ ...t, done: !!data.tasks.find((x) => x.id === t.id)?.done }));
  const cleanRate = data.claims.length ? Math.round((data.claims.filter((c) => c.status !== "denied").length / data.claims.length) * 100) : 0;

  return (
    <div className="page stack s16">
      <div className="hero">
        <div className="stack">
          <h1>{greet}, {first}</h1>
          <p className="muted">
            {today.length} {cfg.kind === "vet" ? "appointments" : "visits"} today, {done} done. {openThreads.filter((t) => t.unread).length} new messages
            {data.kind === "insurance" ? `, ${data.claims.filter((c) => c.status === "denied").length} denials with fixes ready.` : `, ${members.length} active members.`}
          </p>
        </div>
        <div className="row wrap">
          {next && <Link className="btn cta" href={`/visit/${next.id}`}><Icon name="mic" /> Start visit: {pt(next.patientId).name.split(" ")[0]}</Link>}
          <button className="btn" onClick={() => ask("Give me a quick briefing for today: schedule, anything urgent, and money.")}>✦ Ask ARIYA</button>
        </div>
      </div>

      <BriefingCard />

      <div className="grid g4">
        <Kpi label="Collected today" value={money(collectedToday)} delta={`${money(sumSince(7))} last 7 days`} />
        {data.kind === "insurance"
          ? <Kpi label="Clean claim rate" value={`${cleanRate}%`} delta={`${money(ar)} in A/R`} up={cleanRate > 90} />
          : <Kpi label="Membership revenue" value={`${money(mrr)}/mo`} delta={`${members.length} active members`} up />}
        <Kpi label="Booked by AI agents" value={String(agentBooked)} delta="Voice, chat, and partner AI, ±14 days" up />
        <Kpi label="Notes drafted by AI scribe" value={String(aiNotes)} delta={`~${Math.round(aiNotes * 11 / 60)} provider hours saved`} up />
      </div>

      <div className="split">
        <div className="card">
          <div className="ch">
            <h2>Today&apos;s schedule</h2>
            <Link href="/schedule" className="btn sm">Full calendar</Link>
          </div>
          {today.length === 0 && <div className="empty">No visits scheduled today.</div>}
          {today.map((a) => {
            const p = pt(a.patientId);
            return (
              <div className="appt" key={a.id}>
                <span className="tm">{time(a.start)}</span>
                <Link href={`/patients/${p.id}`} className="row">
                  <Avatar name={p.name} />
                  <div>
                    <div className="b">{p.name} {p.tags.includes("New") && <span className="pill peri">New</span>}</div>
                    <div className="tiny muted">{a.type} · {prov(a.providerId).name} · {a.room}{a.source !== "Front desk" ? ` · via ${a.source}` : ""}</div>
                  </div>
                </Link>
                <div className="row">
                  {a.intake && a.status !== "done" && <span className="pill teal" title="Intake completed in the patient app">Intake ✓</span>}
                  <span className={`pill ${STATUS_PILL[a.status]}`}>{a.status}</span>
                  {(a.status === "scheduled" || a.status === "checked-in") && (
                    <button className="btn sm" onClick={() => update((d) => { const x = d.appointments.find((y) => y.id === a.id)!; x.status = x.status === "scheduled" ? "checked-in" : "in-room"; })}>
                      {a.status === "scheduled" ? "Check in" : "Room"}
                    </button>
                  )}
                  {a.status === "in-room" && <Link className="btn sm ink" href={`/visit/${a.id}`}>Scribe</Link>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="stack s16">
          <div className="card">
            <div className="ch"><h2>Needs you</h2>{needs.length > 0 && <span className="pill">{needs.filter((t) => !t.done).length} open</span>}</div>
            <div className="list">
              {needs.length === 0 && <div className="empty">You&apos;re all caught up.</div>}
              {needs.map((t) => (
                <div key={t.id} className="row needs-row">
                  <input type="checkbox" checked={t.done} onChange={() => update((d) => { const x = d.tasks.find((y) => y.id === t.id); if (x) x.done = !x.done; else d.tasks.push({ id: t.id, text: t.text, module: t.module, href: t.href, done: true }); })} aria-label={`Mark done: ${t.text}`} />
                  <Link href={t.href} className="grow" style={{ textDecoration: t.done ? "line-through" : "none", opacity: t.done ? 0.5 : 1 }}>{t.text}</Link>
                  <span className="pill">{t.module}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="ch"><h2>Collections, last 7 days</h2><span className="b">{money(sumSince(7))}</span></div>
            <div className="row" style={{ alignItems: "flex-end", height: 120, gap: 8 }}>
              {days.map((d) => (
                <div key={d.label} className="grow" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }} title={money(d.v)}>
                  <div style={{ width: "100%", height: `${(d.v / max) * 90}%`, minHeight: 3, background: "var(--peri)", borderRadius: 6 }} />
                  <span className="tiny muted">{d.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h2>What ARIYA did for you</h2>
            <div className="list">
              {data.activity.slice(0, 6).map((a, i) => (
                <div key={i} className="row top">
                  <span className="ai">✦</span>
                  <div className="grow">
                    <div className="small">{a.text}</div>
                    <div className="tiny muted">{a.module} · {ago(a.at)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
