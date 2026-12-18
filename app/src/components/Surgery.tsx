"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { isActive, missingDocs } from "@/lib/asc";
import { TH } from "./Tone";
import { STAGE_LABEL, STAGE_STYLE } from "@/lib/asc";
import type { CaseDoc, SurgCase } from "@/lib/types";
import { Icon } from "./Icon";

export function StagePill({ c }: { c: SurgCase }) {
  const s = STAGE_STYLE[c.stage];
  return <span className={`pill ${s.cls}`}><Icon name={s.icon} size={12} /> {STAGE_LABEL[c.stage]}</span>;
}

export function DocChip({ d }: { d: CaseDoc }) {
  const [cls, icon, word] = d.status === "done" ? ["ok", "check", "In"] : d.status === "requested" ? ["warn", "clock", "Requested"] : ["bad", "alert", "Missing"];
  return <span className={`pill ${cls}`} title={d.note}><Icon name={icon} size={12} /> {d.status === "done" ? <>{d.label}<span className="sr-only">, received</span></> : `${d.label}, ${word.toLowerCase()}`}</span>;
}


/** The surgery day at a glance on Today, for surgery centers. */
export function SurgeryToday() {
  const { data } = useStore();
  const asc = data.asc!;
  const today = new Date().toDateString();
  const todays = asc.cases.filter((c) => new Date(c.start).toDateString() === today);
  const stage = (s: SurgCase["stage"]) => todays.filter((c) => c.stage === s).length;
  const tomorrow = asc.cases.filter((c) => { const d = new Date(c.start); const t = new Date(); t.setDate(t.getDate() + 1); return d.toDateString() === t.toDateString(); });
  const notReady = tomorrow.filter((c) => missingDocs(c).length).length;
  const toSign = asc.cases.filter((c) => (c.stage === "pacu" || c.stage === "discharged") && !c.opNote?.signedAt).length;
  const cells: [string, number, string, string][] = [
    ["Still to come", stage("booked"), "clock", ""], ["In pre-op", stage("pre-op"), "user", "peri"], ["In surgery", stage("in-or"), "pulse", "warn"],
    ["Recovery", stage("pacu"), "heart", "lab"], ["Gone home", stage("discharged"), "check", "ok"],
  ];
  return (
    <div className="card">
      <div className="ch"><TH tone="info" icon="joint" as="h2">Surgery day</TH><Link href="/surgery" className="btn sm">Case board</Link></div>
      <div className="row wrap" style={{ gap: 8 }}>
        {cells.map(([l, n, ic, cls]) => <span key={l} className={`pill ${cls}`}><Icon name={ic} size={12} /> {l}: <b>{n}</b></span>)}
      </div>
      <div className="row wrap small" style={{ gap: 16, marginTop: 10 }}>
        <Link href="/surgery?tab=prep" className="ul">{notReady ? `${notReady} of tomorrow's ${tomorrow.length} cases are missing paperwork` : tomorrow.length ? `All ${tomorrow.length} of tomorrow's charts are ready` : "No cases booked tomorrow"}</Link>
        {toSign > 0 && <span>{toSign} op note{toSign > 1 ? "s" : ""} waiting for a signature before billing</span>}
        <span className="muted">{(() => { const n = todays.filter((c) => isActive(c.stage)).length; return `${n} ${n === 1 ? "patient" : "patients"} in the building`; })()}</span>
      </div>
    </div>
  );
}
