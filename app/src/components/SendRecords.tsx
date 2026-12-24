"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { logAudit } from "@/lib/extras";
import { date } from "@/lib/format";
import { LINK_DAYS, PART_LABEL, RECORD_PARTS, newShare, partCount, phoneEnd, recordContents, recordsEmail, recordsPath, sendRecords, shareState, validEmail, type RecordPart, type RecordShare } from "@/lib/records";
import type { Patient } from "@/lib/types";
import { Drawer } from "@/components/ui";
import { Icon } from "@/components/Icon";

const day = (n: number) => date(new Date(n).toISOString(), { month: "short", day: "numeric" });

/** Email a patient the copy of their records they asked for. Everything on the chart is picked already, so it is one press. */
export function SendRecords({ p, onClose }: { p: Patient; onClose: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const c = recordContents(data, p, specialty);
  const has = RECORD_PARTS.filter((k) => partCount(c, k, p) > 0);
  const [parts, setParts] = useState<RecordPart[]>(has);
  const [to, setTo] = useState(p.email);
  const [via, setVia] = useState<RecordShare["via"]>("link");
  const [accepted, setAccepted] = useState(false);
  const contact = p.pet?.owner ?? p.name;
  const first = contact.split(" ")[0];
  const by = data.providers[0].name;
  const past = (data.recordShares ?? []).filter((x) => x.patientId === p.id);
  const ready = parts.length > 0 && validEmail(to) && (via === "link" ? !!phoneEnd(p.phone) : accepted);
  const leftOut = [c.privateNotes && `${c.privateNotes} private psychotherapy note${c.privateNotes === 1 ? "" : "s"}`, c.unsignedNotes && `${c.unsignedNotes} unsigned note${c.unsignedNotes === 1 ? "" : "s"}`].filter(Boolean).join(" and ");
  const bodyFor = (link: string) => recordsEmail({ first, practice: data.practice, via, phone: p.phone, link });

  function send() {
    if (!ready) return;
    const share = newShare({ patientId: p.id, parts, to, via, by });
    const path = recordsPath(share.id, specialty);
    update((d) => sendRecords(d, share, bodyFor(`${window.location.origin}${path}`)));
    toast(`Records emailed to ${contact} (simulated)`, via === "link" ? { label: "Open as patient", run: () => window.open(path, "_blank") } : undefined);
    onClose();
  }
  function stop(id: string) {
    update((d) => {
      const x = d.recordShares?.find((y) => y.id === id);
      if (!x) return;
      x.stoppedAt = Date.now();
      logAudit(d, "Turned off records link", `${p.name}, ${x.to}`, by);
    });
    toast("Link turned off");
  }

  return (
    <Drawer title={`Send records to ${contact}`} onClose={onClose} footer={<button className="btn cta" onClick={send} disabled={!ready}><Icon name="send" /> Send records</button>}>
      <div className="stack s16">
        <label className="field"><span>Email</span><input className="in" type="email" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={!validEmail(to)} /></label>
        {validEmail(to) && to.trim().toLowerCase() !== p.email.toLowerCase() && <div className="note-warn small">This isn&apos;t the email on the chart. Read it back to {first} before you send.</div>}

        <fieldset className="sr-set">
          <legend>What to include</legend>
          {has.map((k) => (
            <label key={k} className="sr-row">
              <input type="checkbox" checked={parts.includes(k)} onChange={() => setParts((x) => RECORD_PARTS.filter((y) => (y === k ? !x.includes(k) : x.includes(y))))} />
              <span className="grow">{PART_LABEL[k]}</span>
              {k !== "summary" && <span className="muted small">{partCount(c, k, p)}</span>}
            </label>
          ))}
          {!has.length && <p className="small muted">There is nothing on this chart to send yet.</p>}
          {leftOut && <p className="tiny muted">Left out: {leftOut}.</p>}
        </fieldset>

        <fieldset className="sr-set">
          <legend>How to send it</legend>
          <label className="sr-row">
            <input type="radio" name="sr-via" checked={via === "link"} onChange={() => setVia("link")} />
            <span className="grow">Secure link<span className="tiny muted">{phoneEnd(p.phone) ? `${first} enters a code texted to the phone ending in ${phoneEnd(p.phone)}. The link works for ${LINK_DAYS} days.` : "Add a phone number to the chart first, so we can text a code."}</span></span>
          </label>
          <label className="sr-row">
            <input type="radio" name="sr-via" checked={via === "attachment"} onChange={() => setVia("attachment")} />
            <span className="grow">PDF attached to an ordinary email<span className="tiny muted">Only when {first} asks for it this way.</span></span>
          </label>
          {via === "attachment" && (
            <label className="note-warn small sr-risk">
              <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
              <span>I told {first} that someone else could read an ordinary email, and {first} still wants it sent this way.</span>
            </label>
          )}
        </fieldset>

        <div className="sr-set">
          <h3>The email {first} gets</h3>
          <p className="sr-mail small">{bodyFor("[secure link]")}</p>
          <p className="tiny muted">Sample data. The email and the text are simulated, so nothing leaves this demo.</p>
        </div>

        {past.length > 0 && (
          <div className="sr-set">
            <h3>Sent before</h3>
            <ul className="sr-past">
              {past.map((x) => {
                const s = shareState(x);
                return (
                  <li key={x.id}>
                    <span className="grow small">{day(x.sentAt)} to {x.to}
                      <span className="tiny muted">{x.via === "attachment" ? "PDF on an ordinary email" : `${x.openedAt ? `Opened ${day(x.openedAt)}` : "Not opened yet"} · ${s === "open" ? `link works until ${day(x.expiresAt)}` : s === "expired" ? "link expired" : "link turned off"}`}</span>
                    </span>
                    {x.via === "link" && s === "open" && <button className="btn sm" onClick={() => stop(x.id)}>Turn off link</button>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Drawer>
  );
}
