"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { ccmMonth, logAudit } from "@/lib/extras";
import { ago, date, time, uid } from "@/lib/format";
import type { CareGoal, JournalEntry, Patient } from "@/lib/types";
import { EmptyState } from "./ui";
import { Icon } from "./Icon";
import { TH } from "./Tone";

const KIND_LABEL: Record<JournalEntry["kind"], string> = { food: "Food", sleep: "Sleep", symptom: "Symptom", mood: "Mood", activity: "Activity" };
const NEXT: Record<CareGoal["status"], CareGoal["status"]> = { "on track": "needs attention", "needs attention": "met", met: "on track" };

/** The patient record's Care plan section: care plan, chronic care time and journal. Imaging and referrals have their own sections. */
export function PatientCare({ p }: { p: Patient }) {
  const { data, update, toast } = useStore();
  const me = data.providers[0].name;
  const plan = data.carePlans?.find((c) => c.patientId === p.id);
  const enrolled = data.ccm?.find((e) => e.patientId === p.id);
  const month = ccmMonth(data, p.id);
  const journal = (data.journals ?? []).filter((j) => j.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at));
  const [goal, setGoal] = useState("");
  const [target, setTarget] = useState("");
  const [action, setAction] = useState("");
  const [jk, setJk] = useState<"all" | JournalEntry["kind"]>("all");

  const sleep = journal.filter((j) => j.kind === "sleep" && j.value != null).slice(0, 7).reverse();

  function startPlan() {
    update((d) => {
      d.carePlans = d.carePlans ?? [];
      d.carePlans.unshift({ id: uid("CP-"), patientId: p.id, title: p.problems[0] ? `${p.problems[0].label} care plan` : "Care plan", conditions: p.problems.slice(0, 2).map((x) => x.label), goals: [], actions: [], reviewBy: new Date(Date.now() + 90 * 86400000).toISOString(), updatedAt: new Date().toISOString(), updatedBy: me, shared: false });
      logAudit(d, "Started care plan", p.name);
    });
    toast("Care plan started. Add the goals you agreed with the patient.");
  }
  function edit(fn: (cp: NonNullable<typeof plan>) => void, what: string) {
    update((d) => {
      const cp = d.carePlans!.find((c) => c.patientId === p.id)!;
      fn(cp);
      cp.updatedAt = new Date().toISOString();
      cp.updatedBy = me;
      logAudit(d, what, p.name);
    });
  }
  function enroll() {
    update((d) => {
      d.ccm = d.ccm ?? [];
      d.ccm.push({ patientId: p.id, consentAt: new Date().toISOString(), consentBy: "Verbal, recorded by staff", program: p.problems.length >= 2 ? "CCM" : "PCM" });
      logAudit(d, "Enrolled in chronic care management", p.name);
    });
    toast(`${p.firstName} enrolled. Care time now counts toward this month's codes.`);
  }

  return (
    <div className="stack s16">
      <div className="card">
        <div className="ch">
          <TH as="h2" tone="ok" icon="heart">{plan ? plan.title : "Care plan"}</TH>
          {plan && <label className="row tiny"><input type="checkbox" checked={plan.shared} onChange={(e) => { edit((cp) => { cp.shared = e.target.checked; }, e.target.checked ? "Shared care plan with patient" : "Stopped sharing care plan"); toast(e.target.checked ? "Shared in the patient app" : "No longer shown in the patient app"); }} /> Show in the patient app</label>}
        </div>
        {!plan ? (
          <EmptyState icon="heart" art="care" title="No care plan yet" hint="Write down the goals you agree on with the patient, and who does what before the next visit." action={<button className="btn sm cta" onClick={startPlan}>Start a care plan</button>} />
        ) : (
          <div className="stack">
            <div className="tiny muted">For {plan.conditions.join(", ") || "general health"} · updated by {plan.updatedBy} {ago(plan.updatedAt)} · review by {date(plan.reviewBy)}</div>
            <h3 className="small b" style={{ margin: "6px 0 0" }}>Goals</h3>
            <div className="list">
              {plan.goals.map((g) => (
                <div key={g.id} className="row sb">
                  <div><div className="b small">{g.text}</div><div className="tiny muted">{g.target}</div></div>
                  <button className={`pill ${g.status === "met" ? "ok" : g.status === "needs attention" ? "warn" : "peri"}`} style={{ cursor: "pointer" }} title="Change status" onClick={() => edit((cp) => { const x = cp.goals.find((y) => y.id === g.id)!; x.status = NEXT[x.status]; }, "Updated care goal")}>{g.status === "met" ? "Met" : g.status === "needs attention" ? "Needs attention" : "On track"}</button>
                </div>
              ))}
              {!plan.goals.length && <p className="small muted">No goals yet.</p>}
            </div>
            <div className="row wrap">
              <input className="in grow" placeholder="New goal, in the patient's words" value={goal} onChange={(e) => setGoal(e.target.value)} aria-label="New goal" />
              <input className="in" placeholder="Target" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Target" style={{ maxWidth: 200 }} />
              <button className="btn sm" disabled={!goal.trim()} onClick={() => { edit((cp) => { cp.goals.push({ id: uid("g"), text: goal.trim(), target: target.trim() || "Set at next visit", status: "on track" }); }, "Added care goal"); setGoal(""); setTarget(""); }}>Add goal</button>
            </div>
            <h3 className="small b" style={{ margin: "6px 0 0" }}>Who does what</h3>
            <div className="list">
              {plan.actions.map((a) => (
                <label key={a.id} className="row small">
                  <input type="checkbox" checked={a.done} onChange={() => edit((cp) => { const x = cp.actions.find((y) => y.id === a.id)!; x.done = !x.done; }, "Updated care plan step")} />
                  <span className="grow" style={a.done ? { textDecoration: "line-through", color: "var(--mute)" } : undefined}>{a.text}</span>
                  <span className="pill">{a.owner}</span>
                </label>
              ))}
            </div>
            <div className="row wrap">
              <input className="in grow" placeholder="New step, for example: Recheck lipids in 3 months" value={action} onChange={(e) => setAction(e.target.value)} aria-label="New step" />
              <button className="btn sm" disabled={!action.trim()} onClick={() => { edit((cp) => { cp.actions.push({ id: uid("a"), text: action.trim(), owner: "Care team", done: false }); }, "Added care plan step"); setAction(""); }}>Add step</button>
            </div>
          </div>
        )}
      </div>

      {data.kind === "insurance" && data.specialty !== "surgery-center" && data.specialty !== "eye-care" && (
        <div className="card">
          <div className="ch"><TH as="h2" tone="info" icon="clock">Chronic care management</TH>{enrolled && <Link className="btn sm" href="/care">All enrolled</Link>}</div>
          {enrolled ? (
            <div className="stack">
              <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={month.next} aria-valuenow={month.minutes} aria-label={`${month.minutes} of ${month.next} minutes`}><span style={{ width: `${Math.min(100, (month.minutes / month.next) * 100)}%` }} className={month.codes.length ? "ok" : ""} /></div>
              <div className="small">{month.minutes} minutes this month · {month.codes.length ? `reached ${month.codes.join(" + ")}` : `${month.next - month.minutes} minutes to ${month.program === "CCM" ? "99490" : "99426"}`}</div>
              <div className="tiny muted">{enrolled.program} · consent {date(enrolled.consentAt)} ({enrolled.consentBy.toLowerCase()})</div>
              <div className="list">
                {(data.careTime ?? []).filter((t) => t.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5).map((t) => (
                  <div key={t.id} className="row sb small"><span>{t.activity}<span className="tiny muted"> · {t.by}</span></span><span className="tiny muted nowrap">{t.minutes} min · {date(t.at)}</span></div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon="clock" title="Not enrolled" hint="With two or more chronic conditions and the patient's consent, the time your team spends between visits can be billed each month." action={<button className="btn sm" onClick={enroll}>Record consent and enroll</button>} />
          )}
        </div>
      )}

      <div className="card">
        <div className="ch"><TH as="h2" tone="note" icon="note">Journal</TH><span className="tiny muted">Logged by {p.pet ? p.pet.owner : p.firstName} in the patient app</span></div>
        {journal.length === 0 ? <EmptyState art="notes" title="No journal entries" hint="Food, sleep, symptoms and mood that the patient logs in the app show up here." /> : (
          <>
            {sleep.length > 1 && (
              <div className="jr-spark" aria-label={`Sleep, last ${sleep.length} nights: ${sleep.map((s) => s.value).join(", ")} hours`}>
                {sleep.map((s) => <span key={s.id} style={{ height: `${Math.round(((s.value ?? 0) / 10) * 100)}%` }} title={`${s.value} h, ${date(s.at)}`} />)}
                <small>Sleep, hours</small>
              </div>
            )}
            <div className="seg" style={{ margin: "8px 0" }} aria-label="Show">
              {(["all", "food", "sleep", "symptom", "mood", "activity"] as const).map((k) => <button key={k} className={jk === k ? "on" : ""} aria-pressed={jk === k} onClick={() => setJk(k)}>{k === "all" ? "All" : KIND_LABEL[k]}</button>)}
            </div>
            <div className="list">
              {journal.filter((j) => jk === "all" || j.kind === jk).slice(0, 12).map((j) => (
                <div key={j.id} className="row sb small"><span><span className="pill" style={{ marginRight: 6 }}>{KIND_LABEL[j.kind]}</span>{j.text}{j.kind === "symptom" && j.value ? <span className="tiny muted"> · severity {j.value}/10</span> : null}</span><span className="tiny muted nowrap">{date(j.at)}, {time(j.at)}</span></div>
              ))}
            </div>
          </>
        )}
      </div>

      <p className="tiny muted"><Icon name="shield" size={12} /> Every change here is saved to the activity log.</p>
    </div>
  );
}

/** The patient record's Imaging section. */
export function PatientImaging({ p }: { p: Patient }) {
  const { data } = useStore();
  const imaging = (data.imaging ?? []).filter((x) => x.patientId === p.id);
  return (
    <div className="card">
      <div className="ch"><TH as="h2" tone="lab" icon="scan">Imaging</TH><Link className="btn sm" href={`/results?tab=imaging&new=${p.id}`}>Order imaging</Link></div>
      <div className="list">
        {imaging.map((x) => <Link key={x.id} href={`/results?tab=imaging&i=${x.id}`} className="row sb"><span className="small"><b>{x.study}</b><span className="tiny muted"> · {x.facility}</span></span><span className={`pill ${x.status === "resulted" ? (x.abnormal ? "bad" : "warn") : x.status === "reviewed" ? "ok" : ""}`}>{x.status === "resulted" ? "Report in" : x.status[0].toUpperCase() + x.status.slice(1)}</span></Link>)}
        {!imaging.length && <EmptyState icon="scan" title="No imaging ordered" />}
      </div>
    </div>
  );
}

/** The patient record's Labs section. */
export function PatientLabs({ p }: { p: Patient }) {
  const { data } = useStore();
  const labs = (data.labs ?? []).filter((l) => l.patientId === p.id);
  return (
    <div className="card">
      <div className="ch"><TH as="h2" tone="lab" icon="lab">Labs</TH><Link className="btn sm" href="/results">All results</Link></div>
      <div className="list">
        {labs.map((l) => <Link key={l.id} href={`/results?l=${l.id}`} className="row sb"><span className="small"><b>{l.test}</b></span><span className={`pill ${l.status === "resulted" ? (l.abnormal ? "bad" : "warn") : l.status === "reviewed" ? "ok" : ""}`}>{l.status === "resulted" ? (l.abnormal ? "Abnormal" : "Review") : l.status === "reviewed" ? "Reviewed" : "Pending"}</span></Link>)}
        {!labs.length && <EmptyState icon="lab" title="No labs ordered" />}
      </div>
    </div>
  );
}

/** The patient record's Referrals section. */
export function PatientReferrals({ p }: { p: Patient }) {
  const { data } = useStore();
  const refs = (data.referrals ?? []).filter((x) => x.patientId === p.id);
  return (
    <div className="card">
      <div className="ch"><TH as="h2" tone="bill" icon="send">Referrals</TH><Link className="btn sm" href={`/referrals?new=${p.id}`}>Refer</Link></div>
      <div className="list">
        {refs.map((x) => <Link key={x.id} href={`/referrals?r=${x.id}`} className="row sb"><span className="small"><b>{x.dir === "out" ? `To ${x.party}` : `From ${x.party}`}</b><span className="tiny muted"> · {x.reason}</span></span><span className="pill">{x.status[0].toUpperCase() + x.status.slice(1)}</span></Link>)}
        {!refs.length && <EmptyState icon="send" title="No referrals" />}
      </div>
    </div>
  );
}
