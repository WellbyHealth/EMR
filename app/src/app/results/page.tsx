"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { ago, date } from "@/lib/format";
import type { LabOrder } from "@/lib/types";
import { EmptyState, PageHead } from "@/components/ui";
import { ReviewDrawer } from "@/components/ReviewDrawer";
import { Imaging } from "@/components/Imaging";

const DAYS_OVERDUE = 7;

export default function Results() {
  const { data } = useStore();
  const ql = useQuery("l");
  const qt = useQuery("tab");
  const [tab, setTab] = useState<"labs" | "imaging">("labs");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (ql) setOpen(ql); }, [ql]);
  useEffect(() => { if (qt === "imaging") setTab("imaging"); }, [qt]);
  const labs = data.labs ?? [];
  const pt = (id: string) => data.patients.find((p) => p.id === id);
  const prov = (id: string) => data.providers.find((p) => p.id === id)?.name ?? "";
  const toReview = labs.filter((l) => l.status === "resulted").sort((a, b) => Number(!!b.abnormal) - Number(!!a.abnormal) || (a.resultAt ?? "").localeCompare(b.resultAt ?? ""));
  const pending = labs.filter((l) => l.status === "ordered").sort((a, b) => a.orderedAt.localeCompare(b.orderedAt));
  const reviewed = labs.filter((l) => l.status === "reviewed").sort((a, b) => (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? ""));
  const daysOut = (l: LabOrder) => Math.floor((Date.now() - new Date(l.orderedAt).getTime()) / 86400000);

  const row = (l: LabOrder, right: React.ReactNode, sub: string) => {
    const p = pt(l.patientId);
    return (
      <button key={l.id} className={`res-row ${l.abnormal && l.status === "resulted" ? "abn" : ""}`} onClick={() => setOpen(l.id)}>
        <div className="grow">
          <div className="b">{l.test} {l.abnormal && l.status !== "ordered" && <span className="pill bad">Abnormal</span>}</div>
          <div className="tiny muted">{p?.name} · ordered by {prov(l.providerId)} · {sub}</div>
        </div>
        {right}
      </button>
    );
  };

  return (
    <div className="page stack s16">
      <PageHead title="Results" sub="Every lab and imaging report gets read and acted on. Abnormal results are listed first, then the oldest." />
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "labs"} className={tab === "labs" ? "on" : ""} onClick={() => setTab("labs")}>Labs <span className="muted">{toReview.length}</span></button>
        <button role="tab" aria-selected={tab === "imaging"} className={tab === "imaging" ? "on" : ""} onClick={() => setTab("imaging")}>Imaging <span className="muted">{(data.imaging ?? []).filter((x) => x.status === "resulted").length}</span></button>
      </div>
      {tab === "imaging" ? <Imaging /> : <>
      <div className="card">
        <div className="ch"><h2>To review <span className="muted">{toReview.length}</span></h2></div>
        {toReview.length === 0 ? <EmptyState icon="check" art="lab" title="No results waiting" hint="New results land here as soon as the lab sends them." />
          : <div className="list">{toReview.map((l) => row(l, <span className="btn sm ink" aria-hidden="true">Review</span>, `back ${ago(l.resultAt!)}`))}</div>}
      </div>
      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Waiting on the lab <span className="muted">{pending.length}</span></h2></div>
          {pending.length === 0 ? <p className="small muted">Nothing outstanding.</p>
            : <div className="list">{pending.map((l) => row(l, daysOut(l) >= DAYS_OVERDUE ? <span className="pill warn">{daysOut(l)} days out</span> : <span className="tiny muted nowrap">{daysOut(l) ? `${daysOut(l)}d out` : "Sent today"}</span>, `sent ${date(l.orderedAt)}`))}</div>}
        </div>
        <div className="card">
          <div className="ch"><h2>Reviewed</h2></div>
          {reviewed.length === 0 ? <p className="small muted">Nothing reviewed yet.</p>
            : <div className="list">{reviewed.slice(0, 8).map((l) => row(l, <span className="pill ok">Done</span>, `${l.reviewedBy}, ${ago(l.reviewedAt!)}`))}</div>}
        </div>
      </div>
      </>}
      {open && labs.some((l) => l.id === open) && <ReviewDrawer lab={labs.find((l) => l.id === open)!} onClose={() => setOpen(null)} />}
    </div>
  );
}

