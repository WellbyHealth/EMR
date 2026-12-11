"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { logAudit } from "@/lib/extras";
import { ago, date, uid } from "@/lib/format";
import type { ImagingOrder } from "@/lib/types";
import { Drawer, EmptyState } from "./ui";

const STUDIES = ["Chest X-ray, 2 views", "X-ray, lumbar spine", "X-ray, knee 3 views", "Ultrasound, abdomen complete", "Ultrasound, thyroid", "Ultrasound, pelvis", "CT head without contrast", "CT abdomen and pelvis with contrast", "MRI lumbar spine without contrast", "MRI knee without contrast", "DEXA bone density", "Screening mammogram, bilateral", "Echocardiogram"];
const FACILITIES = ["Valley Imaging Center", "Mercy Radiology", "Women's Imaging of Maple", "Lakeside MRI"];

// One representative key image per kind of study (FLORA-made sample images, normal anatomy; never a real patient's).
const KEY_IMAGES: [RegExp, string][] = [
  [/biometry|iolmaster/i, "biometry"], [/radiographs?, thorax/i, "vet-thorax"], [/^abdominal ultrasound/i, "vet-us-abdomen"],
  [/chest x-ray/i, "chest-xray"], [/dexa/i, "dexa"], [/mammogram/i, "mammogram"], [/ct chest/i, "ct-chest"], [/ct head/i, "ct-head"], [/ct abdomen/i, "ct-abdomen"],
  [/mri lumbar/i, "mri-lumbar"], [/mri knee/i, "mri-knee"], [/x-ray, lumbar/i, "xray-lumbar"], [/x-ray, knee/i, "xray-knee"],
  [/ultrasound, abdomen/i, "us-abdomen"], [/ultrasound, thyroid/i, "us-thyroid"], [/ultrasound, soft tissue neck/i, "us-neck"], [/ultrasound, soft tissue face/i, "us-face"],
  [/ultrasound, pelvis/i, "us-pelvis"], [/echocardiogram/i, "echo"],
];
export const keyImage = (study: string) => { const m = KEY_IMAGES.find(([re]) => re.test(study)); return m ? `/imaging/${m[1]}.webp` : null; };

/** Imaging orders: send the order, track it until the report comes back, then read it and decide the follow-up. */
export function Imaging() {
  const { data, update, toast } = useStore();
  const qi = useQuery("i");
  const qnew = useQuery("new");
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<{ patientId: string; study: string; reason: string; facility: string } | null>(null);
  const [follow, setFollow] = useState("");
  useEffect(() => { if (qi) setOpen(qi); }, [qi]);
  useEffect(() => { if (qnew) setForm({ patientId: qnew, study: STUDIES[0], reason: "", facility: FACILITIES[0] }); }, [qnew]);
  const list = data.imaging ?? [];
  const pt = (id: string) => data.patients.find((p) => p.id === id);
  const prov = (id: string) => data.providers.find((p) => p.id === id)?.name ?? "";
  const toRead = list.filter((x) => x.status === "resulted");
  const waiting = list.filter((x) => x.status === "ordered" || x.status === "scheduled");
  const done = list.filter((x) => x.status === "reviewed");
  const cur = list.find((x) => x.id === open);

  function send() {
    if (!form) return;
    const p = pt(form.patientId)!;
    update((d) => {
      d.imaging = d.imaging ?? [];
      d.imaging.unshift({ id: uid("IMG-"), patientId: p.id, providerId: d.providers[0].id, study: form.study, reason: form.reason.trim() || "See note", facility: form.facility, orderedAt: new Date().toISOString(), status: "ordered" });
      logAudit(d, "Ordered imaging", `${p.name}, ${form.study}`);
    });
    toast(`${form.study} sent to ${form.facility}. They'll call ${p.firstName} to schedule.`);
    setForm(null);
  }
  function review(x: ImagingOrder) {
    const by = data.providers[0].name;
    update((d) => {
      const o = d.imaging!.find((y) => y.id === x.id)!;
      o.status = "reviewed"; o.reviewedAt = new Date().toISOString(); o.reviewedBy = by; o.followUp = follow.trim() || "No action needed";
      logAudit(d, "Reviewed imaging report", `${pt(x.patientId)?.name}, ${x.study}`, by);
    });
    toast("Report reviewed and filed to the chart");
    setFollow("");
    setOpen(null);
  }

  const row = (x: ImagingOrder, right: React.ReactNode, sub: string) => (
    <button key={x.id} className={`res-row ${x.abnormal && x.status === "resulted" ? "abn" : ""}`} onClick={() => setOpen(x.id)}>
      {x.report && keyImage(x.study) && <span className="res-thumb" aria-hidden="true"><img src={keyImage(x.study)!} alt="" loading="lazy" decoding="async" /></span>}
      <div className="grow">
        <div className="b">{x.study} {x.abnormal && x.status !== "ordered" && <span className="pill bad">Abnormal</span>}</div>
        <div className="tiny muted">{pt(x.patientId)?.name} · {x.facility} · ordered by {prov(x.providerId)} · {sub}</div>
      </div>
      {right}
    </button>
  );

  return (
    <div className="stack s16">
      {form ? (
        <div className="card stack">
          <h2>Order imaging for {pt(form.patientId)?.name}</h2>
          <div className="grid g2">
            <label className="stack tiny">Study<select className="in" value={form.study} onChange={(e) => setForm({ ...form, study: e.target.value })}>{STUDIES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="stack tiny">Imaging center<select className="in" value={form.facility} onChange={(e) => setForm({ ...form, facility: e.target.value })}>{FACILITIES.map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <label className="stack tiny">Reason for the study<input className="in" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="For example: low back pain 6 weeks, no red flags" /></label>
          <p className="tiny muted">The order goes to the imaging center by fax with the problem list and insurance. If the payer needs prior auth, it's added to the billing board.</p>
          <div className="row"><button className="btn cta sm" onClick={send}>Send order</button><button className="btn sm ghost" onClick={() => setForm(null)}>Cancel</button></div>
        </div>
      ) : (
        <div className="row"><label className="row small" style={{ gap: 10 }}><span className="b nowrap">Order imaging for</span> <select className="in" style={{ width: "auto" }} defaultValue="" onChange={(e) => e.target.value && setForm({ patientId: e.target.value, study: STUDIES[0], reason: "", facility: FACILITIES[0] })} aria-label="Order imaging for patient"><option value="">Choose a patient</option>{data.patients.slice(0, 60).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div>
      )}
      <div className="card">
        <div className="ch"><h2>Reports to read <span className="muted">{toRead.length}</span></h2></div>
        {toRead.length === 0 ? <EmptyState icon="check" art="lab" title="No reports waiting" hint="Reports from the imaging center land here." />
          : <div className="list">{toRead.map((x) => row(x, <span className="btn sm ink" aria-hidden="true">Read</span>, `report ${ago(x.resultAt!)}`))}</div>}
      </div>
      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Waiting on the imaging center <span className="muted">{waiting.length}</span></h2></div>
          {waiting.length === 0 ? <p className="small muted">Nothing outstanding.</p>
            : <div className="list">{waiting.map((x) => row(x, <span className="tiny muted nowrap">{x.status === "scheduled" && x.scheduledFor ? `Booked ${date(x.scheduledFor)}` : "Not booked yet"}</span>, `sent ${date(x.orderedAt)}`))}</div>}
        </div>
        <div className="card">
          <div className="ch"><h2>Reviewed</h2></div>
          {done.length === 0 ? <p className="small muted">Nothing reviewed yet.</p>
            : <div className="list">{done.map((x) => row(x, <span className="pill ok">Done</span>, `${x.reviewedBy}, ${ago(x.reviewedAt!)}`))}</div>}
        </div>
      </div>
      {cur && (
        <Drawer title={cur.study} onClose={() => setOpen(null)} footer={cur.status === "resulted" ? <button className="btn cta" onClick={() => review(cur)}>Mark reviewed</button> : undefined}>
          <div className="stack">
            <div className="small"><Link href={`/patients/${cur.patientId}?tab=care`} className="b">{pt(cur.patientId)?.name}</Link> · {cur.facility}</div>
            <div className="tiny muted">Reason: {cur.reason} · ordered {date(cur.orderedAt)} by {prov(cur.providerId)}</div>
            {cur.report ? (
              <>
                {keyImage(cur.study) && <figure className="img-key"><img src={keyImage(cur.study)!} alt={`Key image: ${cur.study}`} decoding="async" /><figcaption>Key image · sample</figcaption></figure>}
                <div className="note-sec"><h4>Findings</h4><p className="small">{cur.report}</p></div>
                <div className="note-sec"><h4>Impression</h4><p className="small b">{cur.impression}</p></div>
              </>
            ) : <p className="small muted">{cur.status === "scheduled" && cur.scheduledFor ? `Scheduled for ${date(cur.scheduledFor)}. The report comes back here.` : "Not scheduled yet. The imaging center calls the patient to book."}</p>}
            {cur.status === "resulted" && <label className="stack tiny">Follow-up<textarea className="in" rows={2} value={follow} onChange={(e) => setFollow(e.target.value)} placeholder="For example: Start alendronate, recheck DEXA in 2 years. Message the patient." /></label>}
            {cur.status === "reviewed" && <div className="note-sec"><h4>Follow-up · {cur.reviewedBy}</h4><p className="small">{cur.followUp}</p></div>}
          </div>
        </Drawer>
      )}
    </div>
  );
}
