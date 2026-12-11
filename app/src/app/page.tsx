"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { SPECIALTIES } from "@/lib/specialties";
import { ago, dayKey, isToday, money, time } from "@/lib/format";
import { Avatar, EmptyState, Kpi, StatusPill } from "@/components/ui";
import type { Appointment } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { ModulePill, TH, TIco, moduleTone } from "@/components/Tone";
import { Columns, trendTo } from "@/components/charts";
import { SurgeryToday } from "@/components/Surgery";
import { BriefingCard } from "@/components/BriefingCard";
import { needsYou } from "@/lib/briefing";
import { checkIn, checkedInText, copayDue, undoCheckIn } from "@/lib/workflow";
import { RoomingDrawer } from "@/components/RoomingDrawer";

export default function Today() {
  const { data, specialty, update, ask, toast } = useStore();
  const router = useRouter();
  const [showDone, setShowDone] = useState(false);
  const [rooming, setRooming] = useState<Appointment | null>(null);
  // The signed-in clinician's own day first; the front desk switches to everyone. Remembered on this device.
  const [whose, setWhose] = useState<"mine" | "all">(() => { try { return localStorage.getItem("arrow:today-whose") === "all" ? "all" : "mine"; } catch { return "mine"; } });
  const pickWhose = (w: "mine" | "all") => { setWhose(w); try { localStorage.setItem("arrow:today-whose", w); } catch {} };
  const [allComing, setAllComing] = useState(false);
  const cfg = SPECIALTIES[specialty];
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const prov = (id: string) => data.providers.find((p) => p.id === id)!;
  const today = data.appointments.filter((a) => isToday(a.start) && a.status !== "cancelled").sort((a, b) => a.start.localeCompare(b.start));
  const me = data.providers[0];
  const multi = data.providers.length > 1;
  const mineToday = today.filter((a) => a.providerId === me.id);
  const shown = multi && whose === "mine" ? mineToday : today;
  // Next patient for the signed-in clinician: whoever is already in the room, then checked in, then the next on the schedule.
  const nextFor = (list: Appointment[]) => list.find((a) => a.status === "in-room") ?? list.find((a) => a.status === "checked-in") ?? list.find((a) => a.status === "scheduled");
  const next = nextFor(mineToday) ?? nextFor(today);
  const caseHref = (a: Appointment) => { const c = data.asc?.cases.find((x) => x.apptId === a.id); return c ? `/surgery/${c.id}` : null; };
  const done = today.filter((a) => a.status === "done").length;
  const nowList = shown.filter((a) => a.status === "in-room" || a.status === "checked-in").sort((a, b) => (a.status === "in-room" ? 0 : 1) - (b.status === "in-room" ? 0 : 1) || a.start.localeCompare(b.start));
  const comingUp = shown.filter((a) => a.status === "scheduled");
  const COMING = 6;
  const comingShown = allComing ? comingUp : comingUp.slice(0, COMING);
  const finished = shown.filter((a) => a.status === "done" || a.status === "no-show");
  const now = Date.now();
  const sumSince = (days: number) => data.payments.filter((p) => now - new Date(p.at).getTime() < days * 86400000).reduce((s, p) => s + p.amount, 0);
  const collectedToday = data.payments.filter((p) => isToday(p.at)).reduce((s, p) => s + p.amount, 0);
  // the last 8 days of collections, today last (today is still partial, so it's the short bar)
  const dayTotals = Array.from({ length: 8 }, (_, i) => { const k = dayKey(new Date(now - (7 - i) * 86400000).toISOString()); return data.payments.filter((p) => dayKey(p.at) === k).reduce((s, p) => s + p.amount, 0); });
  const openThreads = data.threads.filter((t) => t.status === "open");
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const n0 = data.providers[0].name;
  const first = n0.startsWith("Dr.") ? `Dr. ${n0.split(" ").slice(-1)[0]}` : n0.split(" ")[0];
  const aiNotes = data.patients.reduce((s, p) => s + p.notes.filter((n) => n.aiDrafted).length, 0);
  const agentBooked = data.appointments.filter((a) => (a.source.startsWith("Arrow") || a.source === "Partner AI assistant") && Math.abs(new Date(a.start).getTime() - Date.now()) < 14 * 86400000).length;

  // 7-day revenue bars
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = dayKey(d);
    return { label: d.toLocaleDateString("en-US", { weekday: "short" }), v: data.payments.filter((p) => dayKey(p.at) === k).reduce((s, p) => s + p.amount, 0) };
  });

  const members = data.patients.filter((p) => p.membership);
  const mrr = members.reduce((s, p) => s + Number((p.membership!.match(/\$(\d+)/) || [0, 0])[1]), 0);
  const ar = data.claims.filter((c) => c.status === "submitted").reduce((s, c) => s + c.billed, 0);
  // Open tasks first; finished ones sink to the bottom.
  const needs = needsYou(data).map((t) => ({ ...t, done: !!data.tasks.find((x) => x.id === t.id)?.done })).sort((a, b) => Number(a.done) - Number(b.done));
  const advance = (a: Appointment) => {
    if (a.status === "checked-in") { const href = caseHref(a); if (href) { router.push(href); return; } setRooming(a); return; }
    const due = copayDue(data, a.id);
    update((d) => { checkIn(d, a.id); });
    toast(checkedInText(pt(a.patientId).name, due), { label: "Undo", run: () => update((d) => undoCheckIn(d, a.id)) });
  };
  const row = (a: Appointment, isNext = false) => {
    const p = pt(a.patientId);
    return (
      <div className={`appt ${a.status === "in-room" ? "is-now" : ""}`} key={a.id}>
        <span className="tm">{time(a.start)}{isNext && <span className="tiny next-in">{ago(a.start)}</span>}</span>
        <Link href={`/patients/${p.id}`} className="row appt-who">
          <Avatar name={p.name} patient={p} />
          <div>
            <div className="b">{p.name} {p.tags.includes("New") && <span className="pill notec"><Icon name="plus" size={12} /> New</span>}{p.allergies.length > 0 && a.status !== "done" && <span className="pill bad" title={`Allergies: ${p.allergies.join(", ")}`}><Icon name="alert" size={12} /> Allergy</span>}</div>
            <div className="tiny muted appt-meta"><span className="dot" style={{ background: prov(a.providerId).color }} aria-hidden="true" /> {a.type} · {prov(a.providerId).name} · {a.room}{a.source !== "Front desk" ? ` · via ${a.source}` : ""}</div>
          </div>
        </Link>
        <div className="row appt-act">
          {a.intake && a.status !== "done" && <span className="pill ok" title="Intake completed in the patient app"><Icon name="note" size={12} /> Intake done</span>}
          <StatusPill s={a.status} />
          {(a.status === "scheduled" || (a.status === "checked-in" && !caseHref(a))) && (
            <button className="btn sm" onClick={() => advance(a)} aria-label={`${a.status === "scheduled" ? "Check in" : "Room"} ${p.name}`}>{a.status === "scheduled" ? "Check in" : "Room"}</button>
          )}
          {a.status !== "scheduled" && a.status !== "done" && a.status !== "no-show" && caseHref(a) && <Link className={`btn sm ${a.status === "in-room" ? "ink" : ""}`} href={caseHref(a)!} aria-label={`Open the surgery case for ${p.name}`}><Icon name="eye" /> Open case</Link>}
          {a.status === "in-room" && !caseHref(a) && <Link className="btn sm ink" href={`/visit/${a.id}`} aria-label={`Start visit for ${p.name}`}><Icon name="mic" /> Start visit</Link>}
        </div>
      </div>
    );
  };
  const cleanRate = data.claims.length ? Math.round((data.claims.filter((c) => c.status !== "denied").length / data.claims.length) * 100) : 0;

  return (
    <div className="page stack s16 today">
      <div className="hero">
        <div className="stack">
          <h1>{greet}, {first}</h1>
          <p className="muted">
            {today.length} {cfg.kind === "vet" ? "appointments" : "visits"} today, {done} done. {openThreads.filter((t) => t.unread).length} new messages
            {data.kind === "insurance" ? (() => { const n = data.claims.filter((c) => c.status === "denied").length; return n ? `, ${n} denial${n === 1 ? "" : "s"} with fixes ready.` : ", no open denials."; })() : `, ${members.length} active members.`}
          </p>
        </div>
        <div className="row wrap">
          {next && (caseHref(next)
            ? <Link className="btn cta" href={caseHref(next)!}><Icon name="eye" /> {next.status === "scheduled" ? "Next case" : "Open case"}: {pt(next.patientId).name.split(" ")[0]}</Link>
            : <Link className="btn cta" href={`/visit/${next.id}`}><Icon name="mic" /> {next.status === "in-room" ? "Start visit" : "Next visit"}: {pt(next.patientId).name.split(" ")[0]}</Link>)}
          <button className="btn" onClick={() => ask("Give me a quick briefing for today: schedule, anything urgent, and money.")}>Ask Anna</button>
        </div>
      </div>

      <BriefingCard />
      {data.asc && <SurgeryToday />}

      <div className="grid g4 today-kpis">
        <Kpi tone="ok" icon="dollar" label="Collected today" value={money(collectedToday)} delta={`${money(sumSince(7))} last 7 days`} trend={dayTotals} bars />
        {data.kind === "insurance"
          ? <Kpi tone="bill" icon="claim" label="Clean claim rate" value={`${cleanRate}%`} delta={`${money(ar)} in A/R`} up={cleanRate > 90} trend={trendTo("ccr", cleanRate, 3, 8).map((v) => Math.min(100, v))} trendTone="ok" />
          : <Kpi tone="bill" icon="card" label="Membership revenue" value={`${money(mrr)}/mo`} delta={`${members.length} active members`} up />}
        <Kpi tone="info" icon="today" label="Booked by AI agents" value={String(agentBooked)} delta="Voice, chat, and partner AI, ±14 days" up trend={trendTo("agents", agentBooked, agentBooked * 0.25, 8, 0, 0.9)} />
        <Kpi tone="note" icon="mic" label="Notes drafted by AI scribe" value={String(aiNotes)} delta={`~${Math.round(aiNotes * 11 / 60)} provider hours saved`} up trend={trendTo("scribe", aiNotes, Math.max(2, aiNotes * 0.3), 8, 0, 0.9)} bars />
      </div>

      <div className="split today-main">
        <div className="card today-sched">
          <div className="ch">
            <TH as="h2" tone="warn" icon="today">Today&apos;s schedule</TH>
            <Link href="/schedule" className="btn sm">Full calendar</Link>
          </div>
          {multi && today.length > 0 && (
            <div className="seg today-whose" role="group" aria-label="Whose schedule">
              <button className={whose === "mine" ? "on" : ""} aria-pressed={whose === "mine"} onClick={() => pickWhose("mine")}>Mine <span className="muted">{mineToday.length}</span></button>
              <button className={whose === "all" ? "on" : ""} aria-pressed={whose === "all"} onClick={() => pickWhose("all")}>Everyone <span className="muted">{today.length}</span></button>
            </div>
          )}
          {today.length > 0 && shown.length === 0 && <p className="small muted" style={{ padding: "10px 0" }}>No patients on your schedule today. <button className="ul linkish" onClick={() => pickWhose("all")}>See everyone&apos;s</button></p>}
          {today.length === 0 && <EmptyState icon="today" title={`No ${cfg.kind === "vet" ? "appointments" : "visits"} today`} hint="Open slots are on the calendar, and the AI agents keep booking into them." action={<Link href="/schedule" className="btn sm">Open calendar</Link>} />}
          {nowList.length > 0 && <h3 className="sec-h"><span className="live-dot" aria-hidden="true" />In the clinic now <span className="muted">{nowList.length}</span></h3>}
          {nowList.map((a) => row(a))}
          {comingUp.length > 0 && <h3 className="sec-h">Coming up <span className="muted">{comingUp.length}</span></h3>}
          {comingShown.map((a, i) => row(a, i === 0))}
          {comingUp.length > COMING && (
            <button className="fold" aria-expanded={allComing} onClick={() => setAllComing((v) => !v)}>
              <Icon name="chevron" className={`ico ${allComing ? "flip" : ""}`} /> {allComing ? "Show fewer" : `Show ${comingUp.length - COMING} more coming up`}
            </button>
          )}
          {shown.length > 0 && comingUp.length === 0 && nowList.length === 0 && <p className="small muted" style={{ padding: "10px 0" }}>Everyone has been seen today.</p>}
          {finished.length > 0 && (
            <>
              <button className="fold" aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}>
                <Icon name="chevron" className={`ico ${showDone ? "flip" : ""}`} /> {showDone ? "Hide" : "Show"} {finished.length} finished
              </button>
              {showDone && finished.map((a) => row(a))}
            </>
          )}
        </div>

        <div className="stack s16">
          <div className="card">
            <div className="ch"><TH as="h2" tone="alert" icon="flag">Needs you</TH>{needs.length > 0 && <span className="pill">{needs.filter((t) => !t.done).length} open</span>}</div>
            <div className="list">
              {needs.length === 0 && <EmptyState icon="check" art="caught-up" title="You're all caught up" hint="New work from the inbox, billing and the pharmacy shows up here." />}
              {needs.map((t) => (
                <div key={t.id} className="row needs-row">{(() => { const m = moduleTone(t.module); return <TIco tone={m.tone} icon={m.icon} size={12} />; })()}
                  <input type="checkbox" checked={t.done} onChange={() => {
                    const flip = () => update((d) => { const x = d.tasks.find((y) => y.id === t.id); if (x) x.done = !x.done; else d.tasks.push({ id: t.id, text: t.text, module: t.module, href: t.href, done: true }); });
                    flip();
                    if (!t.done) toast("Marked done", { label: "Undo", run: flip });
                  }} aria-label={`Mark done: ${t.text}`} />
                  <Link href={t.href} className="grow" style={{ textDecoration: t.done ? "line-through" : "none", opacity: t.done ? 0.5 : 1 }}>{t.text}</Link>
                  <ModulePill m={t.module} />
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="ch"><TH as="h2" tone="ok" icon="dollar">Collections, last 7 days</TH><span className="b hv-t">{money(sumSince(7))}</span></div>
            <Columns label="Collections by day, last 7 days" series={[{ name: "Collected", color: "var(--ariya-blue)" }]} data={days.map((d) => ({ label: d.label, values: [d.v] }))} fmt={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : money(v))} height={130} />
          </div>
          <div className="card">
            <div className="ch" style={{ marginBottom: 12 }}><span className="row" style={{ gap: 10 }}><TH as="h2" tone="note" icon="layers">What Arrow did for you</TH></span><span className="ai-tag">Automated</span></div>
            <div className="list">
              {data.activity.slice(0, 6).map((a, i) => (
                <div key={i} className="row top">
                  {(() => { const m = moduleTone(a.module); return <TIco tone={m.tone} icon={m.icon} size={12} />; })()}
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
      {rooming && <RoomingDrawer appt={rooming} onClose={() => setRooming(null)} />}
    </div>
  );
}
