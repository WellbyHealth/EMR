"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@/lib/store";
import { chartFor, ensureChart, recAge, tracksPrevention, SEVERITY_PILL } from "@/lib/chart";
import { date, time, isToday } from "@/lib/format";
import { SNOMED, SUGGEST_META, isIcd, overviewFor, suggestionsFor, vitalTiles, type Suggestion, type SuggestKind, type VitalTile } from "@/lib/overview";
import type { Patient } from "@/lib/types";
import { Icon } from "./Icon";
import { HlText, TH, TIco } from "./Tone";
import { MedRecDrawer } from "./ChartData";
import { PointsChart, trendTo } from "./charts";

const KINDS: SuggestKind[] = ["diagnosis", "medication", "allergy", "observation", "recommendation"];
const short = (iso: string) => date(iso, { month: "short", year: "numeric" });

/** A small line of the last six readings. Decorative: the value and its reading are in the text. */
function Spark({ pts, flag }: { pts: number[]; flag?: VitalTile["flag"] }) {
  if (pts.length < 2) return null;
  const w = 72, h = 26, pad = 3;
  const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
  const xy = pts.map((v, i) => [pad + (i * (w - pad * 2)) / (pts.length - 1), h - pad - ((v - lo) / span) * (h - pad * 2)]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg className={`ov-spark ${flag ?? "ok"}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={d} fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3" />
    </svg>
  );
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monYr = (d: Date) => `${MON[d.getMonth()]} ’${String(d.getFullYear()).slice(2)}`;

type Trend = { title: string; sub: string; data: { label: string; v: number; text?: string }[]; fmt: (v: number) => string; goal?: number; goalLabel?: string };
/**
 * The two readings that matter most for the patient's conditions, as labeled points: A1c every quarter for diabetes,
 * and blood pressure at the last visits for everyone (systolic plotted, both numbers labeled).
 * A1c uses the chart's resulted labs when there are any, then sample quarterly history ending there.
 */
function chartTrends(p: Patient, labs: { patientId: string; test: string; resultAt?: string; lines?: { name: string; value: string }[] }[], tiles: VitalTile[]): Trend[] {
  if (p.pet) return [];
  const out: Trend[] = [];
  if (p.problems.some((x) => /^E1[01]/.test(x.code))) {
    const own = labs.filter((l) => l.patientId === p.id && /A1c/i.test(l.test) && l.resultAt && l.lines?.length).sort((a, b) => a.resultAt!.localeCompare(b.resultAt!));
    const lastVal = own.length ? parseFloat(own[own.length - 1].lines![0].value) : 7.8;
    const lastAt = own.length ? new Date(own[own.length - 1].resultAt!) : new Date(Date.now() - 215 * 86400000);
    const vals = trendTo(p.id + "a1c", lastVal, 0.45, 5, 1, -0.6);
    const data = vals.map((v, i) => { const d = new Date(lastAt); d.setMonth(d.getMonth() - (4 - i) * 3); return { label: monYr(d), v }; });
    out.push({ title: "A1c", sub: "every 3 months", data, fmt: (v) => `${v.toFixed(1)}%`, goal: 7, goalLabel: "Goal under 7%" });
  }
  const bp = tiles.find((t) => t.key === "BP");
  if (bp && bp.trend.length > 1) {
    const [, dNow] = bp.value.split("/").map(Number);
    const sys = bp.trend.slice(-5);
    const dia = trendTo(p.id + "dia", dNow || 78, 5, sys.length);
    const data = sys.map((v, i) => { const d = new Date(); d.setMonth(d.getMonth() - (sys.length - 1 - i) * 4); return { label: i === sys.length - 1 ? "Today" : monYr(d), v, text: `${v}/${dia[i]}` }; });
    out.push({ title: "Blood pressure", sub: "last 5 visits", data, fmt: (v) => String(v), goal: 130, goalLabel: "Goal under 130/80" });
  }
  return out;
}

/** Up-to-date share of prevention items, drawn as a ring. */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 22, c = 2 * Math.PI * r, f = total ? done / total : 1;
  return (
    <svg className="ov-ring" width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r={r} className="bg" />
      <circle cx="28" cy="28" r={r} className="fg" strokeDasharray={`${c * f} ${c}`} transform="rotate(-90 28 28)" />
    </svg>
  );
}

export function ChartOverview({ p, onOpenNote }: { p: Patient; onOpenNote: (id: string) => void }) {
  const { data, specialty, update, toast, ask } = useStore();
  const chart = chartFor(p, specialty);
  const ov = useMemo(() => overviewFor(p, data, specialty), [p, data, specialty]);
  const sugg = useMemo(() => suggestionsFor(p, data, specialty), [p, data, specialty]);
  const vit = useMemo(() => vitalTiles(p, data), [p, data]);
  const trends = useMemo(() => chartTrends(p, data.labs, vit.tiles), [p, data.labs, vit.tiles]);
  const [review, setReview] = useState(false);
  const [medRec, setMedRec] = useState(false);
  // The patient header is sticky on wide screens: the section bar sits just under it.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const head = document.querySelector<HTMLElement>(".pt-head");
    const el = root.current;
    if (!head || !el) return;
    const set = () => el.style.setProperty("--pth", getComputedStyle(head).position === "sticky" ? `${head.offsetHeight + 12}px` : "0px");
    set();
    const ro = new ResizeObserver(set);
    ro.observe(head);
    window.addEventListener("resize", set);
    return () => { ro.disconnect(); window.removeEventListener("resize", set); };
  }, []);
  const prov = (id: string) => data.providers.find((x) => x.id === id)?.name ?? "";
  const me = data.providers[0].name;
  const live = chart.problems.filter((x) => x.status !== "resolved");
  const resolved = chart.problems.filter((x) => x.status === "resolved");
  const meds = chart.medRec.items.filter((x) => x.status !== "not-taking");
  const labs = (data.labs ?? []).filter((l) => l.patientId === p.id).sort((a, b) => (b.resultAt ?? b.orderedAt).localeCompare(a.resultAt ?? a.orderedAt));
  const prevention = tracksPrevention(specialty);
  const due = chart.preventive.filter((x) => x.status !== "done").sort((a, b) => a.due.localeCompare(b.due));
  const upToDate = chart.preventive.filter((x) => x.status === "done").length + chart.immunizations.length;
  const notes = [...p.notes].sort((a, b) => b.date.localeCompare(a.date));
  const counts = KINDS.map((k) => [k, sugg.filter((s) => s.kind === k).length] as const).filter(([, n]) => n > 0);
  const medAge = recAge(chart.medRec);
  const word = p.pet ? p.name : p.firstName;

  function decide(list: Suggestion[], ok: boolean) {
    const now = new Date().toISOString();
    update((d) => {
      const c = ensureChart(d, p.id);
      const pt = d.patients.find((x) => x.id === p.id)!;
      c.suggestions = { ...(c.suggestions ?? {}) };
      for (const s of list) {
        c.suggestions[s.key] = ok ? "accepted" : "dismissed";
        if (!ok) continue;
        if (s.kind === "diagnosis" && s.payload?.code && !pt.problems.some((x) => x.code === s.payload!.code)) {
          pt.problems.push({ code: s.payload.code, label: s.payload.label ?? s.title });
          c.problems.push({ code: s.payload.code, status: "chronic", onset: now });
        }
        if (s.kind === "medication" && s.payload?.med) {
          c.medRec.items.push({ med: s.payload.med, kind: "Rx", status: "taking" });
          pt.meds = [...pt.meds.filter((m) => m !== "None"), s.payload.med];
        }
        if (s.kind === "allergy" && s.payload?.substance && !pt.allergies.includes(s.payload.substance)) {
          pt.allergies.push(s.payload.substance);
          c.allergies.push({ substance: s.payload.substance, reaction: "Reaction not recorded", severity: "moderate", kind: "drug" });
        }
        if (s.kind === "recommendation") d.tasks.unshift({ id: `tk-${s.key}-${p.id}`, text: `${s.title} for ${pt.name}`, module: "EMR", href: `/patients/${p.id}`, done: false });
      }
      if (ok) d.activity.unshift({ at: now, text: `${me} confirmed ${list.length === 1 ? `"${list[0].title}"` : `${list.length} items`} on ${pt.name}'s chart`, module: "EMR" });
    });
    toast(ok ? (list.length === 1 ? `${SUGGEST_META[list[0].kind].label[0].toUpperCase()}${SUGGEST_META[list[0].kind].label.slice(1)} added to the chart` : `${list.length} items added to the chart`) : "Dismissed. It won't be suggested again.");
  }

  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const nav: [string, string, string, number | string | null][] = [
    ["ov-summary", "Summary", "spark", null],
    ["ov-vitals", "Vitals", "thermo", vit.tiles.length],
    ["ov-dx", p.pet ? "Problems" : "Diagnoses", "pulse", live.length],
    ["ov-meds", "Medications", "pill", meds.length],
    ["ov-allergies", "Allergies", "alert", chart.allergies.length],
    ...(prevention ? [["ov-prevention", p.pet ? "Vaccines" : "Prevention", "syringe", due.length ? `${due.length} due` : 0] as [string, string, string, string]] : []),
    ["ov-labs", "Labs", "lab", labs.length],
    ["ov-notes", "Notes", "note", notes.length],
  ];

  return (
    <div className="ov stack s16" ref={root}>
      <nav className="ov-nav" aria-label="Chart sections">
        {nav.map(([id, l, ic, n]) => (
          <button key={id} onClick={() => jump(id)}><Icon name={ic} size={14} /> {l}{n !== null && <span className="n">{n}</span>}</button>
        ))}
      </nav>

      {sugg.length > 0 && (
        <section className="card ov-sugg ai-edge" aria-label="Suggestions to confirm">
          <div className="ov-sugg-head">
            <span className="ov-sugg-ico" aria-hidden="true"><Icon name="spark" size={18} /></span>
            <div className="grow">
              <h2 className="ov-sugg-t">{sugg.length} {sugg.length === 1 ? "thing" : "things"} to add to {word}&apos;s chart</h2>
              <p className="ov-sugg-k">{counts.map(([k, n]) => <span key={k} className={`ov-dot d-${SUGGEST_META[k].tone}`}>{n} {n === 1 ? SUGGEST_META[k].label : SUGGEST_META[k].plural}</span>)}</p>
            </div>
            <div className="row ov-sugg-act">
              <button className="btn sm" aria-expanded={review} onClick={() => setReview((v) => !v)}>{review ? "Hide" : "Review"}</button>
              <button className="btn sm ink" onClick={() => decide(sugg, true)}>Confirm all</button>
            </div>
          </div>
          {review && (
            <ul className="ov-sugg-list">
              {sugg.map((s) => (
                <li key={s.key}>
                  <TIco tone={SUGGEST_META[s.kind].tone} icon={SUGGEST_META[s.kind].icon} size={13} />
                  <span className="grow"><span className="b">{s.title}</span>{s.code && <code className={`ov-code ${s.kind === "observation" ? (s.code === "High" ? "hi" : "lo") : ""}`}>{s.kind === "diagnosis" ? `ICD-10 ${s.code}` : s.code}</code>}
                    <span className="ov-src">{s.source}</span></span>
                  <span className="row ov-yn">
                    <button className="btn sm" onClick={() => decide([s], true)} aria-label={`Confirm ${s.title}`}><Icon name="check" size={14} /> Confirm</button>
                    <button className="btn sm ghost" onClick={() => decide([s], false)} aria-label={`Dismiss ${s.title}`}><Icon name="close" size={14} /> Dismiss</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="ov-foot">Found in prescriptions, results, messages and visit notes. Nothing is filed until you confirm it.</p>
        </section>
      )}

      <section className="card ov-sum" id="ov-summary" aria-labelledby="ov-sum-h">
        <div className="ch"><span className="row" style={{ gap: 10 }}><TH as="h2" tone="note" icon="spark"><span id="ov-sum-h">Summary</span></TH><span className="ai-tag">Written by Arrow from the chart</span></span>
          <button className="btn sm peri" onClick={() => ask(`Summarize everything about ${p.name}: clinical, messages, billing, and what we should do next.`)}><Icon name="ask" size={14} /> Ask about {word}</button></div>
        <div className="ov-sum-body">
          <div>
            <p className="ov-para">{ov.summary}</p>
            {trends.length > 0 && (
              <div className={`ov-trends n${trends.length}`}>
                {trends.map((t) => (
                  <div key={t.title} className="ov-trend">
                    <div className="ov-trend-h"><span className="b small">{t.title} <span className="tiny muted" style={{ fontWeight: 400 }}>{t.sub}</span></span>{t.goalLabel && <span className="ov-goal tiny"><i aria-hidden="true" />{t.goalLabel}</span>}</div>
                    <PointsChart data={t.data} fmt={t.fmt} goal={t.goal} goalLabel={t.goalLabel} label={t.title} height={84} />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <h3 className="ov-sub">Next steps</h3>
            <ul className="ov-next">
              {ov.next.map((n, i) => <li key={i} className={`t-${n.tone}`}><span className="dot" aria-hidden="true" />{n.href ? <Link href={n.href}>{n.text}</Link> : <span>{n.text}</span>}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="card" id="ov-vitals" aria-labelledby="ov-vit-h">
        <div className="ch"><TH as="h2" tone="lab" icon="thermo"><span id="ov-vit-h">Vitals</span></TH>
          {vit.at && <span className="tiny muted">{isToday(vit.at) ? `Today at ${time(vit.at)}` : date(vit.at, { month: "short", day: "numeric", year: "numeric" })}{vit.by ? ` · ${vit.by}` : ""}</span>}</div>
        {vit.tiles.length ? (
          <ul className="ov-vitals">
            {vit.tiles.map((t) => (
              <li key={t.key} className={t.flag ? `f-${t.flag}` : ""}>
                <span className="ov-vl">{t.label}</span>
                <span className="ov-vv"><b>{t.value}</b>{t.unit && <small>{t.unit}</small>}</span>
                <span className="ov-vrow"><span className={`ov-vn ${t.flag ?? ""}`}>{t.flag && <Icon name={t.flag === "low" ? "chevron" : "alert"} size={12} />}{t.note}</span><Spark pts={t.trend} flag={t.flag} /></span>
              </li>
            ))}
          </ul>
        ) : <p className="muted small">No vitals recorded yet.</p>}
      </section>

      <section className="card" id="ov-dx" aria-labelledby="ov-dx-h">
        <div className="ch"><TH as="h2" tone="cond" icon="pulse"><span id="ov-dx-h">{p.pet ? "Problems" : "Diagnoses"}</span></TH><span className="tiny muted">{live.length} active{resolved.length ? ` · ${resolved.length} resolved` : ""}</span></div>
        <ul className="ov-dx">
          {live.map((x) => {
            const label = p.problems.find((y) => y.code === x.code)?.label ?? x.code;
            return (
              <li key={x.code} className={`s-${x.status}`}>
                <span className="ov-dxn">{label}</span>
                <span className="ov-dxc">
                  {isIcd(x.code) && <code className="ov-code"><span>ICD-10</span>{x.code}</code>}
                  {SNOMED[x.code] && <code className="ov-code"><span>SNOMED</span>{SNOMED[x.code]}</code>}
                </span>
                <span className="ov-dxs">{x.status === "chronic" ? "Chronic" : "Active"} · since {short(x.onset)}</span>
              </li>
            );
          })}
          {!live.length && <li className="muted small">None on the list</li>}
        </ul>
      </section>

      <div className="grid g2 ov-pair">
        <section className="card" id="ov-meds" aria-labelledby="ov-med-h">
          <div className="ch"><TH as="h2" tone="med" icon="pill"><span id="ov-med-h">Medications</span></TH><span className="tiny muted">{meds.length}</span></div>
          <ul className="ov-list">
            {meds.map((m) => <li key={m.med}><span className="grow"><HlText text={m.med} />{m.note && <span className="ov-src">{m.note}</span>}</span><span className={`pill ${m.kind === "Rx" ? "med" : ""}`}>{m.kind}</span></li>)}
            {!meds.length && <li className="muted small">None recorded</li>}
          </ul>
          <button className={`cx-rec ${medAge === null || medAge > 90 ? "stale" : ""}`} onClick={() => setMedRec(true)}>
            <Icon name={medAge === null || medAge > 90 ? "clock" : "check"} size={13} />
            <span>{medAge === null ? "Never reconciled" : `Reconciled ${medAge === 0 ? "today" : `${medAge} day${medAge === 1 ? "" : "s"} ago`}`}{chart.medRec.by ? ` · ${chart.medRec.by}` : ""}</span>
            <span className="cx-go">Reconcile</span>
          </button>
          {medRec && createPortal(<MedRecDrawer p={p} onClose={() => setMedRec(false)} />, document.body)}
        </section>
        <section className="card" id="ov-allergies" aria-labelledby="ov-alg-h">
          <div className="ch"><TH as="h2" tone="alert" icon="alert"><span id="ov-alg-h">Allergies</span></TH><span className="tiny muted">{chart.allergies.length}</span></div>
          {chart.allergies.length ? (
            <ul className="ov-list">
              {chart.allergies.map((a) => <li key={a.substance}><span className="grow"><span className="b bad-t">{a.substance}</span><span className="ov-src">{a.reaction} · {a.kind}</span></span><span className={`pill ${SEVERITY_PILL[a.severity]}`}>{a.severity[0].toUpperCase() + a.severity.slice(1)}</span></li>)}
            </ul>
          ) : (
            <div className="ov-none"><span className="tico t-ok" aria-hidden="true"><Icon name="shield" size={16} /></span><div><div className="b">No known allergies</div><div className="ov-src">{p.pet ? "Confirmed with the owner" : "NKDA, confirmed at rooming"}</div></div></div>
          )}
        </section>
      </div>

      <div className={`grid ${prevention ? "g2" : ""} ov-pair`}>
        {prevention && (
          <section className="card" id="ov-prevention" aria-labelledby="ov-prev-h">
            <div className="ch"><TH as="h2" tone="ok" icon="syringe"><span id="ov-prev-h">{p.pet ? "Vaccines and wellness" : "Prevention"}</span></TH></div>
            <div className="ov-prev">
              <Ring done={upToDate} total={upToDate + due.length} />
              <div><div className="ov-big">{upToDate}<small> of {upToDate + due.length}</small></div><div className="ov-src">up to date · {chart.immunizations.length} immunizations on file</div></div>
            </div>
            <ul className="ov-list">
              {due.slice(0, 4).map((x) => <li key={x.item}><span className="grow">{x.item}<span className="ov-src">{x.status === "overdue" ? "Overdue since" : "Due"} {short(x.due)}</span></span><span className={`pill ${x.status === "overdue" ? "bad" : "warn"}`}>{x.status === "overdue" ? "Overdue" : "Due"}</span></li>)}
              {!due.length && <li className="muted small">Everything is up to date</li>}
            </ul>
          </section>
        )}
        <section className="card" id="ov-labs" aria-labelledby="ov-lab-h">
          <div className="ch"><TH as="h2" tone="lab" icon="lab"><span id="ov-lab-h">Labs</span></TH><Link className="btn sm" href="/results">All results</Link></div>
          <ul className="ov-list ov-labs">
            {labs.slice(0, 4).map((l) => (
              <li key={l.id}>
                <span className="grow"><Link className="b" href={`/results?l=${l.id}`}>{l.test}</Link>
                  <span className="ov-src">{l.resultAt ? `Resulted ${date(l.resultAt, { month: "short", day: "numeric" })}` : `Ordered ${date(l.orderedAt, { month: "short", day: "numeric" })}`}</span>
                  {!!l.lines?.length && <span className="ov-vals">{l.lines.slice(0, 4).map((x) => <span key={x.name} className={x.flag ? `fl ${x.flag === "H" ? "hi" : "lo"}` : ""}>{x.name} <b>{x.value}</b>{x.flag && <> {x.flag === "H" ? "↑" : "↓"}</>}</span>)}</span>}
                </span>
                <span className={`pill ${l.status === "resulted" ? (l.abnormal ? "bad" : "warn") : l.status === "reviewed" ? "ok" : ""}`}>{l.status === "resulted" ? (l.abnormal ? "Abnormal" : "To review") : l.status === "reviewed" ? "Reviewed" : "Pending"}</span>
              </li>
            ))}
            {!labs.length && <li className="muted small">No labs ordered</li>}
          </ul>
        </section>
      </div>

      <section className="card" id="ov-notes" aria-labelledby="ov-notes-h">
        <div className="ch"><TH as="h2" tone="note" icon="note"><span id="ov-notes-h">Visit notes</span></TH><span className="tiny muted">{notes.length}</span></div>
        {notes.length ? (
          <div className="ov-notes">
            {notes.slice(0, 6).map((n) => (
              <button key={n.id} className="ov-note" onClick={() => onOpenNote(n.id)}>
                <span className="ov-note-t"><Icon name="note" size={14} /> {n.visitType}</span>
                <span className="ov-src">{date(n.date, { month: "short", day: "numeric", year: "numeric" })} · {prov(n.providerId)}</span>
                <span className="ov-note-p">{n.sections.find((s) => /assess/i.test(s.title))?.body ?? n.sections[0]?.body}</span>
                <span className="row ov-note-f"><span className={`pill ${n.signed ? "ok" : "warn"}`}><Icon name={n.signed ? "check" : "clock"} size={12} /> {n.signed ? "Signed" : "Not signed"}</span>{n.aiDrafted && <span className="ai-chip">AI scribe</span>}</span>
              </button>
            ))}
          </div>
        ) : <p className="muted small">Notes from the AI scribe appear here after each visit.</p>}
      </section>
    </div>
  );
}
