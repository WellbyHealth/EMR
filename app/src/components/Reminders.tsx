"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { uid } from "@/lib/format";
import type { ReminderStep } from "@/lib/types";
import { CHANNEL_ICON, channelLabel } from "./ui";
import { Icon } from "./Icon";
import { PracticeLogo } from "./PracticeLogo";

const DEFAULTS: ReminderStep[] = [
  { id: "r1", name: "Booking confirmation", when: "booked", channel: "sms", on: true, body: "Hi {first}, you're booked at {practice} on {date} at {time}. Reply R to reschedule." },
  { id: "r2", name: "Intake forms", when: 72, channel: "portal", on: true, body: "Hi {first}, please finish your check-in forms before your visit on {date}. It takes about 5 minutes." },
  { id: "r3", name: "Reminder", when: 48, channel: "email", on: true, body: "Hi {first}, a reminder of your visit at {practice} on {date} at {time}. Need to change it? {link}" },
  { id: "r4", name: "Day-before reminder", when: 24, channel: "sms", on: true, body: "Hi {first}, see you tomorrow at {time}. Reply C to confirm or R to reschedule." },
  { id: "r5", name: "On the way", when: 2, channel: "whatsapp", on: false, body: "Hi {first}, we're ready for you at {time}. Running late? Just reply and we'll hold your spot." },
];
const WHEN: (ReminderStep["when"])[] = ["booked", 168, 72, 48, 24, 4, 2, 1];
const whenLabel = (w: ReminderStep["when"]) => (w === "booked" ? "Right after booking" : w >= 24 ? `${w / 24} day${w === 24 ? "" : "s"} before` : `${w} hour${w === 1 ? "" : "s"} before`);
const CH: ReminderStep["channel"][] = ["sms", "whatsapp", "email", "portal"];

/** Appointment reminder sequence: what goes out, when, and on which channel, with a phone preview. Scheduling content only. */
export function Reminders() {
  const { data, update, toast } = useStore();
  const steps = data.reminders ?? DEFAULTS;
  const [sel, setSel] = useState(steps[0]?.id ?? "");
  const cur = steps.find((s) => s.id === sel) ?? steps[0];
  const p = data.patients[4] ?? data.patients[0];
  const first = p.pet ? p.pet.owner.split(" ")[0] : p.firstName;
  const fill = (b: string) => b.replaceAll("{first}", first).replaceAll("{practice}", data.practice).replaceAll("{date}", "Thu, Dec 10").replaceAll("{time}", "10:30 AM").replaceAll("{link}", `${typeof window !== "undefined" ? window.location.host : "link"}/b/…`);
  const save = (next: ReminderStep[]) => update((d) => { d.reminders = next; });
  const set = (id: string, patch: Partial<ReminderStep>) => save(steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const ordered = [...steps].sort((a, b) => (a.when === "booked" ? -1 : b.when === "booked" ? 1 : b.when - a.when));
  const clinical = /result|lab|medic|dose|diagnos|symptom|prescri/i;

  return (
    <div className="rem-grid">
      <div className="card">
        <div className="ch"><h2>Appointment reminders</h2><button className="btn sm" onClick={() => { const id = uid("r"); save([...steps, { id, name: "New reminder", when: 24, channel: "sms", on: true, body: "Hi {first}, a reminder of your visit on {date} at {time}." }]); setSel(id); }}><Icon name="plus" size={15} /> Add step</button></div>
        <p className="small muted" style={{ marginBottom: 12 }}>Every booked visit gets this sequence. Keep texts, WhatsApp and email about the appointment itself; anything clinical goes through the portal.</p>
        <ol className="rem-steps">
          {ordered.map((s, i) => (
            <li key={s.id} className={`${s.id === cur?.id ? "on" : ""} ${s.on ? "" : "off"}`}>
              <span className="rem-n" aria-hidden="true">{i + 1}</span>
              <button className="rem-main" onClick={() => setSel(s.id)} aria-current={s.id === cur?.id ? "true" : undefined}>
                <span className="b small d-block">{s.name}</span>
                <span className="tiny muted"><Icon name={CHANNEL_ICON[s.channel]} size={12} /> {channelLabel(s.channel)} · {whenLabel(s.when)}</span>
              </button>
              <label className="switch"><input type="checkbox" checked={s.on} onChange={() => set(s.id, { on: !s.on })} aria-label={`${s.on ? "Turn off" : "Turn on"} ${s.name}`} /><span /></label>
            </li>
          ))}
        </ol>
        {cur && (
          <div className="rem-edit stack">
            <div className="grid g3">
              <label className="field"><span>Name</span><input className="in" value={cur.name} onChange={(e) => set(cur.id, { name: e.target.value })} /></label>
              <label className="field"><span>When</span><select className="in" value={String(cur.when)} onChange={(e) => set(cur.id, { when: e.target.value === "booked" ? "booked" : Number(e.target.value) })}>{WHEN.map((w) => <option key={String(w)} value={String(w)}>{whenLabel(w)}</option>)}</select></label>
              <label className="field"><span>Channel</span><select className="in" value={cur.channel} onChange={(e) => set(cur.id, { channel: e.target.value as ReminderStep["channel"] })}>{CH.map((c) => <option key={c} value={c}>{channelLabel(c)}</option>)}</select></label>
            </div>
            <label className="field"><span>Message</span><textarea className="in" rows={3} value={cur.body} onChange={(e) => set(cur.id, { body: e.target.value })} /></label>
            <div className="row sb wrap"><span className="tiny muted">Fields: {"{first} {practice} {date} {time} {link}"}</span>
              <button className="btn sm ghost" onClick={() => { save(steps.filter((s) => s.id !== cur.id)); setSel(steps.find((s) => s.id !== cur.id)?.id ?? ""); toast("Step removed"); }}>Remove step</button></div>
            {cur.channel !== "portal" && clinical.test(cur.body) && <div className="note-warn small">This reads as clinical. Texts, WhatsApp and email should only be about scheduling. Move it to the portal or reword it.</div>}
          </div>
        )}
      </div>
      <div className="card rem-phone-card">
        <h2>Preview</h2>
        <p className="tiny muted" style={{ marginBottom: 10 }}>What {first} sees for a visit on Thu, Dec 10 at 10:30 AM</p>
        <div className="phone-prev" aria-label="Phone preview">
          <div className="pp-top"><PracticeLogo name={data.practice} size={36} /><span className="b small">{data.practice}</span><span className="tiny muted">{cur ? channelLabel(cur.channel) : ""}</span></div>
          <div className="pp-msgs">
            {ordered.filter((s) => s.on && s.channel === cur?.channel).map((s) => (
              <div key={s.id} className={`pp-bubble ${s.id === cur?.id ? "hl" : ""}`}><span className="tiny muted d-block">{whenLabel(s.when)}</span>{fill(s.body)}</div>
            ))}
            {cur && !cur.on && <div className="tiny muted" style={{ textAlign: "center" }}>This step is off</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
