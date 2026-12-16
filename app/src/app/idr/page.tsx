"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { date, money } from "@/lib/format";
import { parseCsv } from "@/lib/payouts";
import { readXlsx } from "@/lib/xlsx";
import {
  batchFile, batches, billedOf, buildIdr, businessDaysLeft, chaseAward, confirmEntity, DOCS, docsReady, fileIdr, importTracker, logResponse,
  missingDocs, negEnd, nextDeadline, paidOf, postAward, recommend, requestDoc, settle, stageOf, STAGES, STAGE_LABEL, STAGE_TONE, startNegotiation,
  submitOffer, timeline, TRACKER_TEMPLATE, type Dispute, type Stage,
} from "@/lib/idr";
import { Avatar, Drawer, EmptyState, Kpi, Modal, PageHead } from "@/components/ui";
import { PayerMark } from "@/components/PayerMark";
import { Icon } from "@/components/Icon";

const WORK: Stage[] = ["candidate", "file", "offers", "negotiation", "payment"];
const ORDER: Record<Stage, number> = { file: 0, offers: 1, candidate: 2, payment: 3, selection: 4, negotiation: 5, decision: 6, expired: 7, closed: 8 };

export default function Idr() {
  const { data, update, toast, setSpecialty } = useStore();
  const q = useQuery("d");
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<"open" | "all" | Stage>("open");
  const [imp, setImp] = useState(false);
  useEffect(() => { if (q) setSel(q); }, [q]);
  // Practices saved before this screen existed get their disputes built on first visit.
  useEffect(() => { if (data.payouts && !data.idr) update((d) => { d.idr = buildIdr(d); }); }, [data.payouts, data.idr, update]);

  const now = Date.now();
  const book = data.idr;
  const all = useMemo(() => book?.disputes ?? [], [book]);
  const st = (d: Dispute) => stageOf(d, now);
  const rows = useMemo(() => all
    .filter((d) => filter === "all" || (filter === "open" ? !["closed", "expired"].includes(stageOf(d)) : stageOf(d) === filter))
    .sort((a, b) => ORDER[stageOf(a)] - ORDER[stageOf(b)] || (nextDeadline(a)?.at ?? "z").localeCompare(nextDeadline(b)?.at ?? "z")), [all, filter]);

  if (!data.payouts || !book) {
    return (
      <div className="page stack s16">
        <PageHead title="IDR" />
        <div className="card">
          <EmptyState icon="flag" title="IDR is for out-of-network surgeons and surgical groups" hint="When a plan pays a fraction of the bill, Arrow runs the No Surprises Act process for every CPT line: open negotiation, the filing window, batching, offers and the award. Switch to the sample spine and orthopedic group to try it."
            action={<button className="btn ink" onClick={() => setSpecialty("spine-ortho")}>Switch to the sample surgical group</button>} />
        </div>
      </div>
    );
  }

  const count = (s: Stage) => all.filter((d) => st(d) === s);
  const cands = count("candidate");
  const underpaid = cands.reduce((s, d) => s + billedOf(d) - paidOf(d), 0);
  const active = all.filter((d) => !["candidate", "closed", "expired"].includes(st(d)));
  const soon = all.filter((d) => { const n = nextDeadline(d); return n && businessDaysLeft(n.at, now) <= 5 && ["candidate", "negotiation", "file", "offers"].includes(st(d)); });
  const yearAgo = now - 365 * 86400000;
  const decided = all.filter((d) => d.decidedAt && +new Date(d.decidedAt) > yearAgo && d.outcome !== "settled");
  const won = decided.filter((d) => d.outcome === "won");
  const collected = all.filter((d) => d.paidAt && +new Date(d.paidAt) > yearAgo).reduce((s, d) => s + (d.paidAmount ?? 0), 0);
  const missed = count("expired");
  const lines = all.filter((d) => !["closed", "expired"].includes(st(d))).reduce((s, d) => s + d.items.length, 0);
  const ready = batches(all, now);
  const d = all.find((x) => x.id === sel) ?? null;
  const surgeon = (id: string) => data.providers.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="page">
      <PageHead title="Out-of-network disputes (IDR)" sub="Every underpaid out-of-network claim, from the EOB to the award. Arrow tracks each CPT line against the No Surprises Act deadlines, builds the evidence package from the chart, batches what can go together and posts the award when it arrives.">
        <button className="btn" onClick={() => setImp(true)}>Import a tracker spreadsheet</button>
        <button className="btn" onClick={() => exportTracker(all)}>Export to spreadsheet</button>
        <button className="btn cta" disabled={!cands.length} onClick={() => { let n = 0; update((x) => { x.idr!.disputes.forEach((y) => { if (stageOf(y) === "candidate" && y.route === "federal") { startNegotiation(x, y.id); n++; } }); }); toast(`Open negotiation started on ${n} claim${n === 1 ? "" : "s"} (simulated)`); }}>
          Start negotiation on all ({cands.filter((x) => x.route === "federal").length})
        </button>
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi label="Underpaid, not yet disputed" value={money(underpaid)} delta={`${cands.length} claim${cands.length === 1 ? "" : "s"} inside the 30-day window`} tone={cands.length ? "warn" : undefined} icon="alert" />
        <Kpi label="In dispute" value={String(active.length)} delta={`${lines} CPT lines open, each its own case`} icon="flag" />
        <Kpi label="Deadlines in 5 business days" value={String(soon.length)} delta={missed.length ? `${missed.length} window${missed.length === 1 ? "" : "s"} already missed` : "Nothing missed"} tone={soon.length ? "bad" : undefined} icon="clock" />
        <Kpi label="Awards collected, 12 months" value={money(collected)} delta={decided.length ? `Practice's offer chosen in ${won.length} of ${decided.length} decisions` : "No decisions yet"} up={collected > 0} />
      </div>
      <div className="wq" aria-label="Work queue">
        <span className="wq-h">Do next</span>
        {WORK.map((k) => {
          const s = STAGES.find((x) => x.k === k)!;
          const n = count(k).length;
          return (
            <button key={k} className={`wq-i ${n && (k === "file" || k === "offers") ? "hot" : ""}`} disabled={!n} onClick={() => setFilter(k)}>
              <span className="wq-n">{n}</span>
              <span><span className="b">{s.label}</span><span className="tiny muted" style={{ display: "block" }}>{s.hint}</span></span>
            </button>
          );
        })}
      </div>
      {ready.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="row sb wrap" style={{ gap: 10 }}>
            <div><div className="b">Ready to file as a batch</div><div className="tiny muted">Same plan and the same code, filed together as one dispute with one set of fees. Up to 50 lines.</div></div>
          </div>
          <div className="list" style={{ marginTop: 10 }}>
            {ready.map((b) => (
              <div key={`${b.payer}${b.cpt}`} className="row sb wrap" style={{ gap: 10 }}>
                <span className="small"><PayerMark payer={b.payer} size={12} /> <span className="mono">{b.cpt}</span> · {b.disputes.length} claims, {b.lines} lines · {money(b.disputes.reduce((s, x) => s + billedOf(x), 0))} billed</span>
                <button className="btn sm cta" onClick={() => { let t = ""; update((x) => { t = batchFile(x, b.disputes.map((y) => y.id)); }); toast(`${t} (simulated)`); }}>File as one batch</button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="row sb wrap" style={{ marginBottom: 10 }}>
        <div className="seg wrapping" aria-label="Show disputes">
          {([["open", "Open"], ["candidate", "Underpaid"], ["negotiation", "Negotiating"], ["file", "File now"], ["offers", "Offer due"], ["decision", "Decision"], ["payment", "Award due"], ["closed", "Closed"], ["expired", "Missed"], ["all", "All"]] as const).map(([k, l]) => (
            <button key={k} className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <span className="tiny muted">Sample data. Filing is simulated; disputes are filed in the federal IDR portal.</span>
      </div>
      <div className="card pad0">
        <div className="tw">
          <table className="t dense resp">
            <thead><tr><th>Patient and case</th><th>Lines</th><th>Plan</th><th className="right">Billed</th><th className="right">Paid (QPA)</th><th>Stage</th><th>Next deadline</th></tr></thead>
            <tbody>
              {rows.map((x) => {
                const s = st(x);
                const n = nextDeadline(x, now);
                const left = n ? businessDaysLeft(n.at, now) : null;
                return (
                  <tr key={x.id} className="click" onClick={() => setSel(x.id)}>
                    <td><div className="b">{x.patientName}</div><div className="tiny muted">{x.procedure} · {date(x.dos, { month: "short", day: "numeric" })}{x.ref ? ` · ${x.ref}` : ""}</div></td>
                    <td className="mono small">{x.items.slice(0, 3).map((i) => i.cpt).join(", ")}{x.items.length > 3 ? ` +${x.items.length - 3}` : ""}</td>
                    <td><PayerMark payer={x.payer} size={12} /><div className="tiny muted">{x.funding === "self-funded" ? "Self-funded" : `Fully insured, ${x.state}`}{x.route === "state" ? " · state process" : ""}</div></td>
                    <td className="right">{money(billedOf(x))}</td>
                    <td className="right">{money(paidOf(x))}</td>
                    <td><span className={`pill ${STAGE_TONE[s]}`}>{s === "closed" ? (x.outcome === "won" ? "Won, paid" : x.outcome === "settled" ? "Settled" : "Plan's offer chosen") : STAGE_LABEL[s]}</span></td>
                    <td className="small">{n ? <><span className={left !== null && left <= 2 ? "down b" : ""}>{date(n.at, { month: "short", day: "numeric" })}{left !== null ? `, ${left === 0 ? "today" : left < 0 ? `${-left} late` : `${left} business day${left === 1 ? "" : "s"}`}` : ""}</span><div className="tiny muted">{n.what}</div></> : <span className="muted">{s === "expired" ? "Window closed" : "Done"}</span>}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7} className="empty">Nothing here right now.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>Deadlines count business days and skip federal holidays. Plans regulated by a state with its own surprise billing law, like fully insured New York plans, are flagged for that state&apos;s process instead.</p>
      {d && <DisputeDrawer d={d} surgeon={surgeon(d.surgeonId)} onClose={() => setSel(null)} />}
      {imp && <ImportModal onClose={() => setImp(false)} />}
    </div>
  );
}

function DisputeDrawer({ d, surgeon, onClose }: { d: Dispute; surgeon: string; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const s = stageOf(d);
  const rec = recommend(d, data.idr!.fees);
  const [offer, setOffer] = useState(String(Math.round(d.offer ?? rec.total)));
  const [counter, setCounter] = useState("");
  const act = (fn: (x: typeof data) => string) => { let t = ""; update((x) => { t = fn(x); }); if (t) toast(t); };
  const n = nextDeadline(d);
  const missing = missingDocs(d);
  const p = data.patients.find((x) => x.id === d.patientId);
  return (
    <Drawer title={d.ref ? `Dispute ${d.ref}` : d.negStartedAt ? "Out-of-network dispute" : "Underpaid claim"} onClose={onClose}>
      <div className="stack s16">
        <div className="row">{p ? <Avatar name={p.name} patient={p} /> : null}<div>{p ? <Link href={`/patients/${p.id}`} className="b">{d.patientName}</Link> : <span className="b">{d.patientName}</span>}<div className="tiny muted">{d.procedure} · {surgeon ? `${surgeon} · ` : ""}{d.facility} · {date(d.dos, { month: "short", day: "numeric", year: "numeric" })}</div></div><span className={`pill ${STAGE_TONE[s]}`} style={{ marginLeft: "auto", flex: "none" }}>{STAGE_LABEL[s]}</span></div>
        <div className="row wrap" style={{ gap: 8 }}>
          <Link className="btn sm" href={`/idr/package?d=${d.id}`}>{d.filedAt ? "Open the IDR package" : "Open the notice and package"}</Link>
        </div>

        {n && <div className="stack s8" style={{ padding: 14, borderRadius: 14, background: businessDaysLeft(n.at) <= 2 ? "var(--bad2)" : "var(--peri3)" }}>
          <div className="b small"><Icon name="clock" size={13} /> {n.what}: {date(n.at, { weekday: "short", month: "short", day: "numeric" })}</div>
          <div className="small">{lateText(businessDaysLeft(n.at))} {STAGES.find((x) => x.k === s)?.hint}.</div>
          <div className="row wrap" style={{ gap: 8 }}>
            {s === "candidate" && d.route === "federal" && <button className="btn sm cta" onClick={() => act((x) => startNegotiation(x, d.id))}>Send open negotiation notice</button>}
            {s === "candidate" && d.route === "state" && <span className="small">Fully insured {d.state} plan. File through {d.state}&apos;s surprise bill process, not federal IDR.</span>}
            {s === "negotiation" && !d.response && <>
              <label className="field" style={{ margin: 0 }}><span className="tiny">Plan&apos;s counteroffer</span><input inputMode="decimal" placeholder="$" value={counter} onChange={(e) => setCounter(e.target.value)} style={{ width: 120 }} /></label>
              <button className="btn sm" onClick={() => act((x) => logResponse(x, d.id, Number(counter.replace(/[$,]/g, "")) || undefined))}>{counter ? "Log counteroffer" : "Log no offer"}</button>
            </>}
            {s === "negotiation" && d.response?.amount && <button className="btn sm" onClick={() => act((x) => settle(x, d.id, d.response!.amount!))}>Accept {money(d.response.amount)} and close</button>}
            {s === "file" && <button className="btn sm cta" disabled={!docsReady(d)} onClick={() => act((x) => fileIdr(x, d.id))}>{docsReady(d) ? "File for IDR" : `Add ${missing.length} missing item${missing.length === 1 ? "" : "s"} below to file`}</button>}
            {s === "selection" && <button className="btn sm cta" onClick={() => act((x) => confirmEntity(x, d.id))}>Confirm IDR entity</button>}
            {s === "offers" && <>
              <label className="field" style={{ margin: 0 }}><span className="tiny">Offer</span><input inputMode="decimal" value={offer} onChange={(e) => setOffer(e.target.value)} style={{ width: 130 }} /></label>
              <button className="btn sm cta" onClick={() => act((x) => submitOffer(x, d.id, Number(offer.replace(/[$,]/g, "")) || rec.total))}>Submit offer and pay fees</button>
            </>}
            {s === "payment" && <>
              <button className="btn sm cta" onClick={() => act((x) => postAward(x, d.id))}>Post award payment</button>
              {businessDaysLeft(n.at) < 5 && <button className="btn sm" onClick={() => act((x) => chaseAward(x, d.id))}>Send late payment notice</button>}
            </>}
          </div>
        </div>}

        <div>
          <h4 style={{ marginBottom: 6 }}>Lines in this dispute</h4>
          <p className="tiny muted" style={{ margin: "0 0 6px" }}>Each CPT line is its own IDR case. The offer asks for the full charge, up to the area 80th percentile.</p>
          <div className="tw">
            <table className="t dense">
              <thead><tr><th>CPT</th><th className="right">Billed</th><th className="right">Paid</th><th className="right">80th pct</th><th className="right">Offer</th></tr></thead>
              <tbody>
                {rec.lines.map((l) => (
                  <tr key={l.lineId}>
                    <td><span className="mono">{l.cpt}{l.mod ? `-${l.mod}` : ""}</span><div className="tiny muted">{l.desc}</div></td>
                    <td className="right">{money(l.billed)}{l.low && <div className="tiny down">Below area median</div>}</td>
                    <td className="right">{money(l.paid)}</td>
                    <td className="right muted">{l.p80 ? money(l.p80) : "-"}</td>
                    <td className="right b">{money(l.offer)}</td>
                  </tr>
                ))}
                <tr><td className="b">Total</td><td className="right b">{money(billedOf(d))}</td><td className="right b">{money(paidOf(d))}</td><td /><td className="right b">{money(rec.total)}</td></tr>
              </tbody>
            </table>
          </div>
          {rec.low.length > 0 && <p className="tiny" style={{ marginTop: 6 }}>{rec.low.length} code{rec.low.length === 1 ? " is" : "s are"} charged under the area median, which caps what you can ask for. <Link href="/optimize?t=charges">Review charges</Link></p>}
        </div>

        <div className="list small">
          <div className="row sb"><span className="muted">Plan</span><span>{d.plan}</span></div>
          <div className="row sb"><span className="muted">Where it goes</span><span>{d.route === "federal" ? "Federal IDR" : `${d.state} state process`}</span></div>
          {d.response && <div className="row sb"><span className="muted">Plan&apos;s response</span><span>{d.response.text}, {date(d.response.at)}</span></div>}
          {d.payerOffer ? <div className="row sb"><span className="muted">Plan&apos;s IDR offer</span><span>{money(d.payerOffer)}</span></div> : null}
          {d.award ? <div className="row sb"><span className="muted">{d.outcome === "settled" ? "Settled at" : "Award"}</span><span className="b">{money(d.award)}</span></div> : null}
          {d.filedAt && <div className="row sb"><span className="muted">Fees</span><span>{money(d.fees.admin)} administrative, {money(d.fees.entity)} entity{d.outcome === "won" ? " (entity fee refunded)" : ""}</span></div>}
        </div>

        <div>
          <h4 style={{ marginBottom: 6 }}>Evidence package</h4>
          <div className="list small">
            {DOCS.map((x) => {
              const need = x.k === "notice" || x.k === "response" ? !!d.negStartedAt : true;
              if (!need) return null;
              return (
                <div key={x.k} className="row sb" style={{ gap: 10, alignItems: "flex-start" }}>
                  <span>{d.docs[x.k] ? <Icon name="check" size={13} /> : <Icon name="alert" size={13} />} <span className={d.docs[x.k] ? "" : "b"}>{x.label}</span><span className="tiny muted" style={{ display: "block" }}>{x.hint}</span></span>
                  {!d.docs[x.k] && x.k !== "response" && x.k !== "notice" && <button className="btn sm" onClick={() => act((y) => requestDoc(y, d.id, x.k))}>{x.k === "circumstances" ? "Draft from op note" : x.k === "opnote" ? "Ask surgeon to sign" : "Attach"}</button>}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h4 style={{ marginBottom: 6 }}>Timeline</h4>
          <ol className="list small" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {timeline(d).filter((t) => t.done || t.due).map((t, i) => (
              <li key={i} className="row sb" style={{ alignItems: "flex-start" }}><span className={t.done ? "" : "muted"}>{t.done ? <Icon name="check" size={12} /> : <Icon name="clock" size={12} />} {t.label}</span><span className="tiny muted nowrap">{t.at ? date(t.at, { month: "short", day: "numeric", year: "numeric" }) : t.due ? `due ${date(t.due, { month: "short", day: "numeric" })}` : ""}</span></li>
            ))}
          </ol>
        </div>
        <div>
          <h4 style={{ marginBottom: 6 }}>Activity</h4>
          <div className="list small">{[...d.log].sort((a, b) => b.at.localeCompare(a.at)).map((h, i) => <div key={i} className="row sb" style={{ alignItems: "flex-start" }}><span>{h.text}</span><span className="tiny muted nowrap">{date(h.at)}</span></div>)}</div>
        </div>
      </div>
    </Drawer>
  );
}

/** One row per CPT line, the way billing teams keep their IDR trackers. */
function exportTracker(all: Dispute[]) {
  const iso = (x?: string) => (x ? x.slice(0, 10) : "");
  const head = ["Patient", "DOS", "Payer", "Plan", "Funding", "Route", "CPT", "Modifier", "Billed", "Paid (QPA)", "EOB date", "Negotiation notice sent", "Negotiation ends", "Plan response", "Filed", "IDR ref", "Entity", "Offer", "Outcome", "Award", "Award paid", "Stage", "Next deadline", "Next step"];
  const rows = [head];
  for (const d of all) {
    const n = nextDeadline(d);
    for (const i of d.items) rows.push([d.patientName, iso(d.dos), d.payer, d.plan, d.funding, d.route, i.cpt, i.mod ?? "", String(i.billed), String(i.paid), iso(d.eobAt), iso(d.negStartedAt), iso(negEnd(d)), d.response?.text ?? "", iso(d.filedAt), d.ref ?? "", d.entity ?? "", d.offer ? String(Math.round(d.offer)) : "", d.outcome ?? "", d.award ? String(Math.round(d.award)) : "", iso(d.paidAt), STAGE_LABEL[stageOf(d)], iso(n?.at), n?.what ?? ""]);
  }
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `idr-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click(); URL.revokeObjectURL(a.href);
}

const lateText = (left: number) => (left === 0 ? "Due today." : left < 0 ? `${-left} business day${left === -1 ? "" : "s"} past due.` : `${left} business day${left === 1 ? "" : "s"} left.`);

function ImportModal({ onClose }: { onClose: () => void }) {
  const { update, toast } = useStore();
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  async function pick(f: File) {
    try {
      const rows = /\.xlsx$/i.test(f.name) ? await readXlsx(await f.arrayBuffer()) : parseCsv(await f.text());
      if (rows.length < 2) { setErr("That file has no rows under the header."); return; }
      let n = 0;
      update((x) => { n = importTracker(x, rows, f.name); });
      toast(`${n} claim line${n === 1 ? "" : "s"} imported. Deadlines recalculated from the EOB dates.`);
      onClose();
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't read that file."); }
  }
  return (
    <Modal title="Import a tracker spreadsheet" onClose={onClose}>
      <div className="stack s12">
        <p className="small">Bring in the claims you track in Excel today, one row per CPT line. Arrow reads the EOB and negotiation dates and works out every deadline from them.</p>
        <p className="tiny muted">Columns it looks for: patient, date of service, payer, CPT, billed, paid or QPA, EOB date, date the negotiation notice went out, and the IDR reference if there is one.</p>
        <input ref={ref} type="file" accept=".csv,.xlsx,.txt" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); }} />
        {err && <p className="small down">{err}</p>}
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn cta" onClick={() => ref.current?.click()}>Choose a CSV or Excel file</button>
          <a className="btn" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TRACKER_TEMPLATE)}`} download="idr-tracker-template.csv">Download the template</a>
        </div>
      </div>
    </Modal>
  );
}
