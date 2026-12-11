"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { CCM_FEE, ccmMonth, logAudit } from "@/lib/extras";
import { ago, date, money, uid } from "@/lib/format";
import { EmptyState, Kpi, PageHead } from "@/components/ui";
import { Icon } from "@/components/Icon";

const ACTIVITIES = ["Monthly check-in call", "Medication review", "Care plan update", "Coordinated with specialist", "Reviewed home readings", "Called about lab results", "Arranged a referral or ride"];

/** Care management: care plans for every patient who has one, and chronic care time (CCM) logged toward this month's codes. */
export default function Care() {
  const { data, update, toast } = useStore();
  const [tab, setTab] = useState<"ccm" | "plans">(data.ccm?.length ? "ccm" : "plans");
  const [logFor, setLogFor] = useState<string | null>(null);
  const [mins, setMins] = useState(10);
  const [act, setAct] = useState(ACTIVITIES[0]);
  const [timer, setTimer] = useState<{ pid: string; start: number } | null>(null);
  const [, tick] = useState(0);
  const iv = useRef<number | null>(null);
  useEffect(() => {
    if (!timer) return;
    iv.current = window.setInterval(() => tick((x) => x + 1), 1000);
    return () => { if (iv.current) window.clearInterval(iv.current); };
  }, [timer]);

  const pt = (id: string) => data.patients.find((p) => p.id === id);
  const me = data.team?.find((m) => m.role === "Medical assistant")?.name ?? data.providers[0].name;
  const enrolled = (data.ccm ?? []).map((e) => ({ e, p: pt(e.patientId), m: ccmMonth(data, e.patientId) })).filter((x) => x.p);
  const billable = enrolled.filter((x) => x.m.codes.length > 0);
  const totalMin = enrolled.reduce((s, x) => s + x.m.minutes, 0);
  const est = billable.reduce((s, x) => s + x.m.codes.reduce((t, c) => t + (CCM_FEE[c] ?? 0), 0), 0);
  const monthName = new Date().toLocaleString("en-US", { month: "long" });
  const claimed = (pid: string) => data.claims.some((c) => c.patientId === pid && c.codes.some((k) => /^994(90|39|26|27)$/.test(k)) && new Date(c.dos).getMonth() === new Date().getMonth());

  function addTime(pid: string, minutes: number, activity: string) {
    const p = pt(pid)!;
    update((d) => {
      d.careTime = d.careTime ?? [];
      d.careTime.unshift({ id: uid("ct"), patientId: pid, at: new Date().toISOString(), minutes, by: me, activity });
      logAudit(d, "Logged care time", `${p.name}, ${minutes} min`, me);
    });
    const m = ccmMonth(data, pid).minutes + minutes;
    toast(`${minutes} minutes logged for ${p.name}. ${m} this month.`);
  }

  function stopTimer() {
    if (!timer) return;
    const minutes = Math.max(1, Math.round((Date.now() - timer.start) / 60000));
    addTime(timer.pid, minutes, "Timed care management work");
    setTimer(null);
  }

  function makeClaim(pid: string) {
    const p = pt(pid)!;
    const m = ccmMonth(data, pid);
    const billed = m.codes.reduce((s, c) => s + (CCM_FEE[c] ?? 0), 0);
    update((d) => {
      const id = `CLM-${2700 + d.claims.length}`;
      d.claims.unshift({
        id, patientId: pid, payer: p.payer, dos: new Date().toISOString(), codes: m.codes, icd: p.problems.slice(0, 2).map((x) => x.code), billed, allowed: 0, paid: 0, patientResp: 0,
        status: "ready", history: [{ at: new Date().toISOString(), text: `${m.program} claim built from ${m.minutes} minutes of care time logged in ${monthName}` }],
      });
      logAudit(d, "Built claim", `${p.name}, ${m.codes.join(" + ")}`, me);
    });
    toast(`Claim ready to submit: ${m.codes.join(" + ")} for ${p.name}`);
  }

  return (
    <div className="page stack s16">
      <PageHead title="Care management" sub="Care plans, and the time your team spends on patients between visits, counted toward chronic care codes each month." />

      <div className="tabs" role="tablist">
        {data.kind === "insurance" && <button role="tab" aria-selected={tab === "ccm"} className={tab === "ccm" ? "on" : ""} onClick={() => setTab("ccm")}>Care time (CCM) <span className="tab-n">{enrolled.length}</span></button>}
        <button role="tab" aria-selected={tab === "plans"} className={tab === "plans" ? "on" : ""} onClick={() => setTab("plans")}>Care plans <span className="tab-n">{data.carePlans?.length ?? 0}</span></button>
      </div>

      {tab === "ccm" && (
        <>
          <div className="grid g4">
            <Kpi label="Enrolled" value={String(enrolled.length)} delta="Consent on file for each" />
            <Kpi label={`Minutes in ${monthName}`} value={String(totalMin)} delta={`${Math.round(totalMin / Math.max(1, enrolled.length))} per patient`} />
            <Kpi label="Ready to bill" value={String(billable.length)} delta="Reached the time threshold" up />
            <Kpi label="Estimated this month" value={money(est)} delta="Medicare national rates, before adjustment" />
          </div>
          {timer && (
            <div className="card row sb" role="status">
              <span className="row"><span className="pill bad"><Icon name="clock" size={12} /> Timing</span> <b>{pt(timer.pid)?.name}</b> <span className="mono">{Math.floor((Date.now() - timer.start) / 60000)}:{String(Math.floor(((Date.now() - timer.start) / 1000) % 60)).padStart(2, "0")}</span></span>
              <button className="btn cta sm" onClick={stopTimer}>Stop and log</button>
            </div>
          )}
          <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Enrolled patients">
            <table className="t resp">
              <thead><tr><th>Patient</th><th>Program</th><th>This month</th><th>Codes reached</th><th>Last activity</th><th className="right">Actions</th></tr></thead>
              <tbody>
                {enrolled.sort((a, b) => b.m.minutes - a.m.minutes).map(({ e, p, m }) => {
                  const last = (data.careTime ?? []).filter((t) => t.patientId === e.patientId).sort((a, b) => b.at.localeCompare(a.at))[0];
                  const pct = Math.min(100, Math.round((m.minutes / m.next) * 100));
                  return (
                    <tr key={e.patientId}>
                      <td><Link className="b" href={`/patients/${p!.id}?tab=care`}>{p!.name}</Link><div className="tiny muted">{p!.problems.slice(0, 2).map((x) => x.label).join(", ")}</div></td>
                      <td>{e.program}<div className="tiny muted">Consent {date(e.consentAt)}</div></td>
                      <td style={{ minWidth: 160 }}>
                        <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={m.next} aria-valuenow={m.minutes} aria-label={`${m.minutes} of ${m.next} minutes`}><span style={{ width: `${pct}%` }} className={m.codes.length ? "ok" : ""} /></div>
                        <div className="tiny muted">{m.minutes} min · next code at {m.next}</div>
                      </td>
                      <td>{m.codes.length ? m.codes.map((c, i) => <span key={i} className="pill ok" style={{ marginRight: 4 }}>{c}</span>) : <span className="tiny muted">{m.next - m.minutes} min to go</span>}</td>
                      <td className="small">{last ? <>{last.activity}<div className="tiny muted">{last.by}, {ago(last.at)}</div></> : "None yet"}</td>
                      <td className="right nowrap">
                        <button className="btn sm" onClick={() => setTimer({ pid: e.patientId, start: Date.now() })} disabled={!!timer}>Start timer</button>{" "}
                        <button className="btn sm" onClick={() => setLogFor(logFor === e.patientId ? null : e.patientId)}>Log time</button>{" "}
                        {m.codes.length > 0 && data.kind === "insurance" && (claimed(e.patientId) ? <span className="pill ok">Claim built</span> : <button className="btn sm ink" onClick={() => makeClaim(e.patientId)}>Build claim</button>)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {enrolled.length === 0 && <EmptyState icon="heart" art="care" title="No one enrolled yet" hint="Enroll a patient from their record, Care tab, once they agree to the program." />}
          </div>
          {logFor && (
            <div className="card stack">
              <h2>Log time for {pt(logFor)?.name}</h2>
              <div className="row wrap">
                <label className="stack tiny">Minutes<input className="in" type="number" min={1} max={120} value={mins} onChange={(e) => setMins(Number(e.target.value))} style={{ width: 90 }} /></label>
                <label className="stack tiny grow">What was done<select className="in" value={act} onChange={(e) => setAct(e.target.value)}>{ACTIVITIES.map((a) => <option key={a}>{a}</option>)}</select></label>
              </div>
              <div className="row"><button className="btn cta sm" disabled={!mins} onClick={() => { addTime(logFor, mins, act); setLogFor(null); }}>Save</button><button className="btn sm ghost" onClick={() => setLogFor(null)}>Cancel</button></div>
            </div>
          )}
          <p className="tiny muted">Time counts toward 99490 at 20 minutes and 99439 for each further 20 minutes (CCM), or 99426 and 99427 at 30 and 60 minutes (PCM). A provider reviews each claim before it is submitted.</p>
        </>
      )}

      {tab === "plans" && (
        <div className="grid g2">
          {(data.carePlans ?? []).map((cp) => {
            const p = pt(cp.patientId);
            const met = cp.goals.filter((g) => g.status === "met").length;
            const attn = cp.goals.filter((g) => g.status === "needs attention").length;
            return (
              <Link key={cp.id} href={`/patients/${cp.patientId}?tab=care`} className="card stack" style={{ textDecoration: "none", color: "inherit" }}>
                <div className="row sb"><div><div className="b">{p?.name}</div><div className="tiny muted">{cp.title}</div></div>{attn ? <span className="pill warn">{attn} needs attention</span> : <span className="pill ok">On track</span>}</div>
                <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{cp.goals.map((g) => <li key={g.id}>{g.text} <span className="muted">· {g.target}</span></li>)}</ul>
                <div className="tiny muted">{met} of {cp.goals.length} goals met · review by {date(cp.reviewBy)} · {cp.shared ? "Shared in the patient app" : "Not shared yet"}</div>
              </Link>
            );
          })}
          {!data.carePlans?.length && <EmptyState icon="heart" art="care" title="No care plans yet" hint="Start one from a patient's record, Care tab." />}
        </div>
      )}
    </div>
  );
}
