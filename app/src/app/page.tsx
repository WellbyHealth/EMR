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
import { TH, TIco } from "@/components/Tone";
import { trendTo } from "@/components/charts";
import { SurgeryToday } from "@/components/Surgery";
import { BriefingCard, type TodayRole } from "@/components/BriefingCard";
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
  // Today is shaped by who is looking: the clinician's own day, the front desk's whole day, the biller's queue, or the owner's numbers.
  const [role, setRole] = useState<TodayRole>(() => { try { const r = localStorage.getItem("arrow:today-role"); return (["clinician", "front", "billing", "owner"] as const).find((x) => x === r) ?? "clinician"; } catch { return "clinician"; } });
  const pickRole = (r: TodayRole) => { setRole(r); try { localStorage.setItem("arrow:today-role", r); } catch {} };
  const cfg = SPECIALTIES[specialty];
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const prov = (id: string) => data.providers.find((p) => p.id === id)!;
  const today = data.appointments.filter((a) => isToday(a.start) && a.status !== "cancelled").sort((a, b) => a.start.localeCompare(b.start));
  const me = data.providers[0];
  const multi = data.providers.length > 1;
  const mineToday = today.filter((a) => a.providerId === me.id);
  const shown = multi && whose === "mine" && role === "clinician" ? mineToday : today;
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
  const unsignedNotes = data.patients.reduce((x, p) => x + p.notes.filter((n) => !n.signed && n.apptId).length, 0) + (data.asc?.cases.filter((c) => (c.stage === "pacu" || c.stage === "discharged") && !c.opNote?.signedAt).length ?? 0);
  const resultsToReview = (data.labs ?? []).filter((l) => l.status === "resulted").length + (data.imaging ?? []).filter((x) => x.status === "resulted").length;
  const aiNotes = data.patients.reduce((s, p) => s + p.notes.filter((n) => n.aiDrafted).length, 0);
  const agentBooked = data.appointments.filter((a) => (a.source.startsWith("Arrow") || a.source === "Partner AI assistant") && Math.abs(new Date(a.start).getTime() - Date.now()) < 14 * 86400000).length;


  const members = data.patients.filter((p) => p.membership);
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
          {a.status !== "scheduled" && a.status !== "done" && a.status !== "no-show" && caseHref(a) && <Link className={`btn sm ${a.status === "in-room" ? "ink" : ""}`} href={caseHref(a)!} aria-label={`Open the surgery case for ${p.name}`}><Icon name="joint" /> Open case</Link>}
          {a.status === "in-room" && !caseHref(a) && <Link className="btn sm ink" href={`/visit/${a.id}`} aria-label={`Start visit for ${p.name}`}><Icon name="mic" /> Start visit</Link>}
        </div>
      </div>
    );
  };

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
          {role === "billing" && <Link className="btn cta" href="/rcm"><Icon name="rcm" /> Work the claims queue</Link>}
          {role === "owner" && <Link className="btn cta" href="/owner"><Icon name="owner" /> Owner view</Link>}
          {next && (role === "clinician" || role === "front") && (caseHref(next)
            ? <Link className="btn cta" href={caseHref(next)!}><Icon name="joint" /> {next.status === "scheduled" ? "Next case" : "Open case"}: {pt(next.patientId).name.split(" ")[0]}</Link>
            : <Link className="btn cta" href={`/visit/${next.id}`}><Icon name="mic" /> {next.status === "in-room" ? "Start visit" : "Next visit"}: {pt(next.patientId).name.split(" ")[0]}</Link>)}
          <button className="btn" onClick={() => ask("Give me a quick briefing for today: schedule, anything urgent, and money.")}>Ask Anna</button>
        </div>
      </div>

      <div className="seg today-role" role="group" aria-label="Show Today for">
        {([["clinician", data.asc ? "Surgeon" : "Clinician"], ["front", "Front desk"], ["billing", "Billing"], ["owner", "Owner"]] as const).map(([k, l]) => (
          <button key={k} className={role === k ? "on" : ""} aria-pressed={role === k} onClick={() => pickRole(k)}>{l}</button>
        ))}
      </div>

      <BriefingCard role={role} />
      {data.asc && (role === "clinician" || role === "front") && <SurgeryToday />}

      <div className="grid g3 today-kpis">
        {role === "clinician" && <>
          <Kpi tone="note" icon="note" label="Notes to sign" value={String(unsignedNotes)} delta={unsignedNotes ? "Claims go out when you sign" : "All signed"} />
          <Kpi tone="lab" icon="lab" label="Results to review" value={String(resultsToReview)} delta={resultsToReview ? "Open them from the Inbox" : "Nothing waiting"} />
          <Kpi tone="note" icon="mic" label="Notes Anna drafted" value={String(aiNotes)} delta={`~${Math.round(aiNotes * 11 / 60)} provider hours saved`} up trend={trendTo("scribe", aiNotes, Math.max(2, aiNotes * 0.3), 8, 0, 0.9)} bars />
        </>}
        {role === "front" && <>
          <Kpi tone="info" icon="today" label="Checked in" value={`${today.filter((a) => a.status !== "scheduled").length} of ${today.length}`} delta={`${today.filter((a) => a.status === "scheduled").length} still to arrive`} />
          <Kpi tone="warn" icon="inbox" label="Unread messages" value={String(openThreads.filter((t) => t.unread).length)} delta="Anna drafted a reply for each" />
          <Kpi tone="info" icon="today" label="Booked by Anna" value={String(agentBooked)} delta="Voice, chat, and partner AI, ±14 days" up trend={trendTo("agents", agentBooked, agentBooked * 0.25, 8, 0, 0.9)} />
        </>}
        {role === "billing" && <>
          <Kpi tone="ok" icon="dollar" label="Collected today" value={money(collectedToday)} delta={`${money(sumSince(7))} last 7 days`} trend={dayTotals} bars />
          <Kpi tone="bad" icon="claim" label="Denials with a fix ready" value={String(data.claims.filter((c) => c.status === "denied").length)} delta={money(data.claims.filter((c) => c.status === "denied").reduce((x, c) => x + c.billed, 0)) + " at stake"} />
          <Kpi tone="ok" icon="send" label="Claims ready to send" value={String(data.claims.filter((c) => c.status === "ready").length)} delta="Scrubbed and coded" />
        </>}
        {role === "owner" && <>
          <Kpi tone="ok" icon="dollar" label="Collected today" value={money(collectedToday)} delta={`${money(sumSince(7))} last 7 days`} trend={dayTotals} bars />
          <Kpi tone="info" icon="today" label="Booked by Anna" value={String(agentBooked)} delta="Voice, chat, and partner AI, ±14 days" up trend={trendTo("agents", agentBooked, agentBooked * 0.25, 8, 0, 0.9)} />
          <Kpi tone="note" icon="mic" label="Notes Anna drafted" value={String(aiNotes)} delta={`~${Math.round(aiNotes * 11 / 60)} provider hours saved`} up trend={trendTo("scribe", aiNotes, Math.max(2, aiNotes * 0.3), 8, 0, 0.9)} bars />
        </>}
      </div>

      <div className={role === "clinician" || role === "front" ? "split today-main" : "today-main"}>
        {(role === "clinician" || role === "front") && (
        <div className="card today-sched">
          <div className="ch">
            <TH as="h2" tone="warn" icon="today">Today&apos;s schedule</TH>
            <Link href="/schedule" className="btn sm">Full calendar</Link>
          </div>
          {multi && role === "clinician" && today.length > 0 && (
            <div className="seg today-whose" role="group" aria-label="Whose schedule">
              <button className={whose === "mine" ? "on" : ""} aria-pressed={whose === "mine"} onClick={() => pickWhose("mine")}>Mine <span className="muted">{mineToday.length}</span></button>
              <button className={whose === "all" ? "on" : ""} aria-pressed={whose === "all"} onClick={() => pickWhose("all")}>Everyone <span className="muted">{today.length}</span></button>
            </div>
          )}
          {today.length > 0 && shown.length === 0 && <p className="small muted" style={{ padding: "10px 0" }}>No patients on your schedule today. <button className="ul linkish" onClick={() => pickWhose("all")}>See everyone&apos;s</button></p>}
          {today.length === 0 && <EmptyState art="calendar" title={`No ${cfg.kind === "vet" ? "appointments" : "visits"} today`} hint="Open slots are on the calendar, and the AI agents keep booking into them." action={<Link href="/schedule" className="btn sm">Open calendar</Link>} />}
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
        )}

        <div className="stack s16">
          <div className="card anna-today">
            <div className="ch" style={{ marginBottom: 12 }}><span className="row" style={{ gap: 10 }}><TH as="h2" tone="note" icon="spark">Anna today</TH></span><span className="pill ok anna-on"><span className="live-dot" aria-hidden="true" /> On duty</span></div>
            <div className="list">
              <Link href="/anna?tab=receptionist" className="row top anna-row" aria-label={`Receptionist. Booked ${agentBooked} visits by phone, chat and partner AI`}><TIco tone="info" icon="phone" size={12} /><div className="grow"><div className="small b">Receptionist</div><div className="tiny muted">Booked {agentBooked} visits by phone, chat and partner AI</div></div><Icon name="chevron" size={14} /></Link>
              <Link href="/anna?tab=scribe" className="row top anna-row" aria-label={`${specialty === "surgery-center" || specialty === "spine-ortho" ? "Orthopedic scribe" : "Scribe"}. Drafted ${aiNotes} notes for you to check and sign`}><TIco tone="note" icon="mic" size={12} /><div className="grow"><div className="small b">{specialty === "surgery-center" || specialty === "spine-ortho" ? "Orthopedic scribe" : "Scribe"}</div><div className="tiny muted">Drafted {aiNotes} notes for you to check and sign</div></div><Icon name="chevron" size={14} /></Link>
              <Link href="/anna?tab=dictation" className="row top anna-row" aria-label="Dictation"><TIco tone="lab" icon="mic" size={12} /><div className="grow"><div className="small b">Dictation</div><div className="tiny muted">{data.asc ? "Op notes drafted from each case, ready to sign" : "Dictate a note and get it back with codes"}</div></div><Icon name="chevron" size={14} /></Link>
              <Link href="/anna?tab=billing" className="row top anna-row" aria-label="Billing agent"><TIco tone="bill" icon="claim" size={12} /><div className="grow"><div className="small b">Billing agent</div><div className="tiny muted">{data.claims.filter((c) => c.aiNote && c.status !== "paid").length} claims with a fix or request drafted</div></div><Icon name="chevron" size={14} /></Link>
            </div>
          </div>
        </div>
      </div>
      {rooming && <RoomingDrawer appt={rooming} onClose={() => setRooming(null)} />}
    </div>
  );
}
