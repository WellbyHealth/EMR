"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { date, money } from "@/lib/format";
import { buildIdr, fixGap, setCharge, type CodingGap, type GapKind } from "@/lib/idr";
import { EmptyState, Kpi, PageHead } from "@/components/ui";
import { PayerMark } from "@/components/PayerMark";
import { Icon } from "@/components/Icon";

const KIND: Record<GapKind, { label: string; tone: string }> = {
  missed: { label: "Documented, not billed", tone: "warn" },
  "next-level": { label: "Higher code supported", tone: "warn" },
  documentation: { label: "Note won't support the claim", tone: "bad" },
  auth: { label: "Auth doesn't match", tone: "bad" },
  global: { label: "Global period", tone: "peri" },
};

export default function Optimize() {
  const { data, update, toast, setSpecialty } = useStore();
  const t = useQuery("t");
  const [tab, setTab] = useState<"gaps" | "charges">("gaps");
  useEffect(() => { if (t === "charges") setTab("charges"); }, [t]);
  useEffect(() => { if (data.payouts && !data.idr) update((d) => { d.idr = buildIdr(d); }); }, [data.payouts, data.idr, update]);
  const book = data.idr;
  if (!data.payouts || !book) {
    return (
      <div className="page stack s16">
        <PageHead title="Coding and charges" />
        <div className="card">
          <EmptyState icon="claim" title="Coding review is set up for surgical groups first" hint="Arrow reads each signed op note against what was billed and the patient's plan, and checks your charges against the area. Switch to the sample spine and orthopedic group to try it."
            action={<button className="btn ink" onClick={() => setSpecialty("spine-ortho")}>Switch to the sample surgical group</button>} />
        </div>
      </div>
    );
  }
  const gaps = book.gaps;
  const open = gaps.filter((g) => g.status === "open");
  const value = open.reduce((s, g) => s + (g.add?.charge ?? 0), 0);
  const recovered = gaps.filter((g) => g.status === "fixed").reduce((s, g) => s + (g.add?.charge ?? 0), 0);
  const low = book.fees.filter((f) => f.charge < f.p50);
  const old = book.fees.filter((f) => Date.now() - +new Date(f.updatedAt) > 3 * 365 * 86400000);
  const surgeon = (id: string) => data.providers.find((p) => p.id === id)?.name ?? "";
  const act = (fn: () => string) => toast(fn());

  return (
    <div className="page">
      <PageHead title="Coding and charges" sub="Get paid for the work that was done. Arrow reads each signed op note against what was billed and the patient's plan, finds codes the note supports but the claim left out, and flags notes that won't hold up, while the surgeon can still add an addendum." />
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi label="Open coding findings" value={String(open.length)} delta={open.length ? `${money(value)} in charges the notes support` : "All worked"} tone={open.length ? "warn" : undefined} icon="claim" />
        <Kpi label="Added to claims" value={money(recovered)} delta={`${gaps.filter((g) => g.status === "fixed").length} fixed, ${gaps.filter((g) => g.status === "addendum").length} waiting on an addendum`} up={recovered > 0 ? true : undefined} />
        <Kpi label="Codes charged under the area median" value={String(low.length)} delta={`of ${book.fees.length} codes on the fee schedule`} tone={low.length ? "bad" : undefined} icon="dollar" />
        <Kpi label="Charges not reviewed in 3+ years" value={String(old.length)} delta="Low charges cap what you can recover in IDR" icon="clock" />
      </div>
      <div className="row sb wrap" style={{ marginBottom: 10 }}>
        <div className="seg" aria-label="Show">
          <button className={tab === "gaps" ? "on" : ""} aria-pressed={tab === "gaps"} onClick={() => setTab("gaps")}>Op note review ({open.length})</button>
          <button className={tab === "charges" ? "on" : ""} aria-pressed={tab === "charges"} onClick={() => setTab("charges")}>Charge review ({low.length})</button>
        </div>
        <span className="tiny muted">Sample data. Area charge benchmarks are illustrative until a benchmark source is connected.</span>
      </div>

      {tab === "gaps" && <div className="stack s12">
        {gaps.map((g) => <Gap key={g.id} g={g} surgeon={surgeon(g.surgeonId)} onAct={(how) => { let m = ""; update((d) => { m = fixGap(d, g.id, how); }); act(() => m); }} />)}
        {gaps.length === 0 && <div className="card"><EmptyState icon="check" title="Every recent op note matches its claim" /></div>}
      </div>}

      {tab === "charges" && <div className="card pad0">
        <div className="row sb wrap" style={{ padding: "14px 16px", gap: 10 }}>
          <span className="small">Payers pay a share of what you charge, and an IDR offer can&apos;t sensibly ask for more than the charge. Codes priced under the area median leave money behind on every claim.</span>
          <button className="btn sm cta" disabled={!low.length} onClick={() => { let n = 0; update((d) => { n = setCharge(d, low.map((f) => f.cpt), "p50"); }); toast(`${n} charge${n === 1 ? "" : "s"} raised to the area median. New claims use them.`); }}>Raise {low.length} to the area median</button>
        </div>
        <div className="tw">
          <table className="t dense resp">
            <thead><tr><th>Code</th><th className="right">Your charge</th><th className="right">Area median</th><th className="right">80th percentile</th><th>Last reviewed</th><th /></tr></thead>
            <tbody>
              {book.fees.map((f) => (
                <tr key={f.cpt}>
                  <td><span className="mono">{f.cpt}</span><div className="tiny muted">{f.desc}</div></td>
                  <td className="right b">{money(f.charge)}{f.charge < f.p50 && <div className="tiny down">{Math.round((1 - f.charge / f.p50) * 100)}% under median</div>}</td>
                  <td className="right">{money(f.p50)}</td>
                  <td className="right muted">{money(f.p80)}</td>
                  <td className="small">{date(f.updatedAt, { month: "short", year: "numeric" })}{f.updatedBy ? ` by ${f.updatedBy}` : ""}</td>
                  <td className="right">{f.charge < f.p80 && <button className="btn sm" onClick={() => { update((d) => { setCharge(d, [f.cpt], "p80"); }); toast(`${f.cpt} set to ${money(f.p80)}`); }}>Set to 80th</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>}
    </div>
  );
}

function Gap({ g, surgeon, onAct }: { g: CodingGap; surgeon: string; onAct: (how: "addendum" | "fixed" | "dismissed") => void }) {
  const k = KIND[g.kind];
  const needsNote = g.kind === "documentation" || g.kind === "auth";
  return (
    <div className="card stack s8 cr-gap" style={g.status !== "open" ? { opacity: 0.7 } : undefined}>
      <div className="row sb wrap" style={{ gap: 10, alignItems: "flex-start" }}>
        <div>
          <div className="row wrap" style={{ gap: 8 }}><span className={`pill ${k.tone}`}>{k.label}</span></div>
          <div className="b" style={{ marginTop: 6 }}>{g.title}</div>
          <div className="tiny muted">{g.patientName} · {g.procedure} · {surgeon} · {date(g.dos, { month: "short", day: "numeric" })} · <PayerMark payer={g.payer} size={11} /> · billed <span className="mono">{g.billed.join(", ")}</span></div>
        </div>
        {g.add && <div className="right"><div className="b">{money(g.add.charge)}</div><div className="tiny muted mono">{g.replace ? `${g.replace} replaces local graft` : g.add.cpt}</div></div>}
      </div>
      <p className="small" style={{ margin: 0 }}>{g.detail}</p>
      <blockquote className="small" style={{ margin: 0, padding: "8px 12px", borderLeft: "3px solid var(--line)", background: "var(--sand)", borderRadius: 8 }}>{g.evidence}</blockquote>
      {g.status === "open" ? (
        <div className="row wrap cr-acts" style={{ gap: 8 }}>
          {(needsNote || g.kind === "missed") && <button className={`btn sm ${needsNote ? "cta" : ""}`} onClick={() => onAct("addendum")}>{g.kind === "auth" ? "Request auth update and addendum" : "Ask surgeon for an addendum"}</button>}
          {g.add && <button className="btn sm cta" onClick={() => onAct("fixed")}>{g.replace ? `Change to ${g.replace}` : `Add ${g.add.cpt} to the claim`}</button>}
          {g.kind === "documentation" && <button className="btn sm" onClick={() => onAct("fixed")}>Remove the line before sending</button>}
          <button className="btn sm ghost" onClick={() => onAct("dismissed")}>Dismiss</button>
        </div>
      ) : <span className="small"><Icon name="check" size={13} /> {g.status === "addendum" ? "Addendum requested" : g.status === "fixed" ? "Claim updated" : "Dismissed"}{g.at ? ` ${date(g.at)}` : ""}{g.by ? ` by ${g.by}` : ""}</span>}
    </div>
  );
}
