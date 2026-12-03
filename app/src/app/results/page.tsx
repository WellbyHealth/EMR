"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { shortLink } from "@/lib/links";
import { ago, date, time, uid } from "@/lib/format";
import type { LabOrder } from "@/lib/types";
import { Drawer, EmptyState, PageHead } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Dispo = "normal" | "plan" | "call" | "visit";
const DAYS_OVERDUE = 7;

export default function Results() {
  const { data } = useStore();
  const ql = useQuery("l");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (ql) setOpen(ql); }, [ql]);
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
      <PageHead title="Lab results" sub="Every result gets read and acted on. Abnormal results are listed first, then the oldest." />
      <div className="card">
        <div className="ch"><h2>To review <span className="muted">{toReview.length}</span></h2></div>
        {toReview.length === 0 ? <EmptyState icon="check" title="No results waiting" hint="New results land here as soon as the lab sends them." />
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
      {open && labs.some((l) => l.id === open) && <ReviewDrawer lab={labs.find((l) => l.id === open)!} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function ReviewDrawer({ lab, onClose }: { lab: LabOrder; onClose: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const p = data.patients.find((x) => x.id === lab.patientId)!;
  const prov = data.providers.find((x) => x.id === lab.providerId) ?? data.providers[0];
  const contact = p.pet ? p.pet.owner.split(" ")[0] : p.firstName;
  const [dispo, setDispo] = useState<Dispo>(lab.abnormal ? "plan" : "normal");
  const [msg, setMsg] = useState(lab.abnormal
    ? `Hi ${contact}, ${prov.name} reviewed ${p.pet ? `${p.name}'s` : "your"} ${lab.test} results. ${lab.lines?.filter((l) => l.flag).map((l) => `${l.name} came back ${l.flag === "H" ? "high" : "low"} (${l.value})`).join("; ")}. `
    : `Hi ${contact}, ${p.pet ? `${p.name}'s` : "your"} ${lab.test} results are normal. No changes needed.`);
  const [comment, setComment] = useState("");
  const done = lab.status === "reviewed";
  const needsComment = lab.abnormal && dispo === "normal" && !comment.trim();
  const needsMsg = (dispo === "plan" || dispo === "normal") && !msg.trim();

  function sign() {
    const now = new Date().toISOString();
    const label = { normal: lab.abnormal ? `Not clinically significant: ${comment.trim()}. Patient notified.` : "Normal. Patient notified through the portal.", plan: "Abnormal. Plan sent to the patient.", call: "Nursing to call the patient to discuss.", visit: "Follow-up visit requested." }[dispo];
    update((d) => {
      const l = d.labs.find((x) => x.id === lab.id)!;
      Object.assign(l, { status: "reviewed", reviewedAt: now, reviewedBy: prov.name, disposition: label });
      const thread = (assignee: string, status: "open" | "done", subject: string) => {
        const t = { id: uid("th"), patientId: p.id, subject, unread: false, status, assignee, priority: "normal" as const, messages: [] as typeof d.threads[number]["messages"] };
        d.threads.unshift(t);
        return t;
      };
      if (dispo === "normal" || dispo === "plan") thread("Front desk", "done", `${lab.test} results`).messages.push({ id: uid("m"), dir: "out", channel: "portal", author: prov.name, body: msg.trim(), at: now });
      if (dispo === "call") thread("Nursing", "open", `Call about ${lab.test}`).messages.push({ id: uid("m"), dir: "internal", channel: "note", author: prov.name, body: `Please call ${contact} about the ${lab.test} result and document the call. ${comment.trim()}`.trim(), at: now });
      if (dispo === "visit") thread("Front desk", "open", "Book a follow-up visit").messages.push({ id: uid("m"), dir: "out", channel: "sms", author: "Front desk", body: `Hi ${contact}, ${prov.name} would like to see ${p.pet ? p.name : "you"} for a follow-up visit. Pick a time here: ${shortLink("book", p.id, specialty)}`, at: now });
      d.activity.unshift({ at: now, text: `${prov.name} reviewed ${p.name}'s ${lab.test}: ${label}`, module: "Results" });
    });
    toast(dispo === "call" ? "Reviewed. Nursing has a call task in the inbox." : dispo === "visit" ? "Reviewed. Booking link sent." : "Reviewed and sent to the portal.");
    onClose();
  }

  return (
    <Drawer title={lab.test} onClose={onClose} footer={!done && lab.status === "resulted" ? (
      <div className="row sb"><span className="tiny muted">{needsComment ? "Say why the abnormal result needs no action." : needsMsg ? "Write the message." : `Signs as ${prov.name}`}</span><button className="btn cta" disabled={needsComment || needsMsg} onClick={sign}>Mark reviewed</button></div>
    ) : undefined}>
      <div className="stack s16">
        <div className="small"><Link className="b ul" href={`/patients/${p.id}?tab=chart`}>{p.name}</Link> <span className="muted">· {p.pet ? `${p.pet.species}, ${p.age}y` : `${p.age}${p.sex}`} · ordered {date(lab.orderedAt)} by {prov.name}</span></div>
        {lab.status === "ordered" ? (
          <EmptyState icon="clock" title="Not back yet" hint={`Sent to the lab ${ago(lab.orderedAt)}. You'll see it under To review when it's back.`} />
        ) : (
          <table className="t lab-t">
            <thead><tr><th>Test</th><th>Result</th><th>Reference</th></tr></thead>
            <tbody>{lab.lines!.map((l) => <tr key={l.name} className={l.flag ? "flag" : ""}><td>{l.name}</td><td className="b">{l.value}{l.flag && <span className="pill bad" style={{ marginLeft: 6 }}>{l.flag === "H" ? "High" : "Low"}</span>}</td><td className="muted">{l.range}</td></tr>)}</tbody>
          </table>
        )}
        {lab.resultAt && <p className="tiny muted">Resulted {date(lab.resultAt)} at {time(lab.resultAt)}</p>}
        {done && <div className="note-ok small"><b>Reviewed by {lab.reviewedBy}</b>, {ago(lab.reviewedAt!)}. {lab.disposition}</div>}
        {!done && lab.status === "resulted" && (
          <fieldset className="stack">
            <legend><h4>What happens next</h4></legend>
            {([
              ["normal", lab.abnormal ? "No action needed, tell the patient" : "Normal, send to the patient's portal"],
              ["plan", "Send the patient a message with the plan"],
              ["call", "Have nursing call the patient"],
              ["visit", "Ask the patient to book a follow-up"],
            ] as [Dispo, string][]).map(([k, l]) => (
              <label key={k} className="row small"><input type="radio" name="dispo" checked={dispo === k} onChange={() => setDispo(k)} /> {l}</label>
            ))}
            {(dispo === "normal" || dispo === "plan") && <label className="field"><span>Portal message to {contact}</span><textarea className="in" rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} /></label>}
            {(lab.abnormal && dispo === "normal") || dispo === "call" ? <label className="field"><span>{dispo === "call" ? "Note for nursing" : "Why no action is needed"}</span><input className="in" value={comment} onChange={(e) => setComment(e.target.value)} /></label> : null}
          </fieldset>
        )}
      </div>
    </Drawer>
  );
}
