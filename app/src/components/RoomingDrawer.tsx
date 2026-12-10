"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { room, vitalFields } from "@/lib/workflow";
import type { Appointment } from "@/lib/types";
import { Drawer } from "./ui";
import { ensureChart } from "@/lib/chart";

/** The MA's rooming step: room, reason for visit, vitals, and the med and allergy check, before the provider walks in. */
const UNIT: Record<string, string> = { BP: "mmHg", HR: "bpm", Temp: "°F", SpO2: "%", Weight: "lb", RR: "/min" };

export function RoomingDrawer({ appt, onClose, onDone }: { appt: Appointment; onClose: () => void; onDone?: () => void }) {
  const { data, update, toast } = useStore();
  const p = data.patients.find((x) => x.id === appt.patientId)!;
  const fields = vitalFields(data.kind);
  const rooms = Array.from(new Set(data.appointments.map((a) => a.room).filter(Boolean))) as string[];
  const [roomName, setRoomName] = useState(appt.room ?? rooms[0]);
  const [cc, setCc] = useState(appt.intake?.reason ?? "");
  const [vitals, setVitals] = useState<Record<string, string>>({});
  const [meds, setMeds] = useState(false);
  const [allergies, setAllergies] = useState(false);
  const last = (l: string) => p.vitals.find((v) => v.label === l)?.value;
  const ma = data.kind === "vet" ? "Tech" : "MA";
  const ready = cc.trim() && meds && allergies;

  function save() {
    update((d) => room(d, appt.id, {
      at: new Date().toISOString(), by: `${ma} (front team)`, chiefComplaint: cc.trim(),
      vitals: fields.map((l) => ({ label: l, value: vitals[l] ?? "" })).filter((v) => v.value.trim()),
      medsReviewed: meds, allergiesReviewed: allergies,
    }, roomName));
    // The MA's med review counts as a reconciliation on the chart.
    if (meds) update((d) => { const c = ensureChart(d, p.id); c.medRec = { at: new Date().toISOString(), by: `${ma} at rooming`, items: c.medRec.items.map((x) => (x.status === "unconfirmed" ? { ...x, status: "taking" } : x)) }; });
    toast(`${p.name} roomed in ${roomName}`);
    onDone?.();
    onClose();
  }

  return (
    <Drawer title={`Room ${p.name}`} onClose={onClose} footer={
      <div className="row sb"><span className="tiny muted">{ready ? "Ready for the provider." : "Reason, meds and allergies are required."}</span><button className="btn cta" disabled={!ready} onClick={save}>Room patient</button></div>
    }>
      <div className="stack s16">
        <label className="field"><span>Room</span><select className="in" value={roomName} onChange={(e) => setRoomName(e.target.value)}>{rooms.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label className="field"><span>Reason for visit, in the {data.kind === "vet" ? "owner's" : "patient's"} words</span><input className="in" value={cc} onChange={(e) => setCc(e.target.value)} placeholder={appt.type} /></label>
        <div>
          <h4 style={{ marginBottom: 6 }}>Vitals</h4>
          <div className="grid g3 vitals-in">
            {fields.map((l) => (
              <label key={l} className="field"><span>{l}{UNIT[l] && <span className="muted"> {UNIT[l]}</span>}</span><input className="in" inputMode={l === "BP" ? "text" : "decimal"} value={vitals[l] ?? ""} placeholder={last(l) ? `Last ${last(l)}` : ""} onChange={(e) => setVitals((v) => ({ ...v, [l]: e.target.value }))} /></label>
            ))}
          </div>
        </div>
        <div className="stack">
          <h4>Medication reconciliation</h4>
          <ul className="small plain-list">{p.meds.filter((m) => m !== "None").length ? p.meds.filter((m) => m !== "None").map((m) => <li key={m}>{m}</li>) : <li className="muted">No medications on file</li>}</ul>
          <label className="row small"><input type="checkbox" checked={meds} onChange={() => setMeds(!meds)} /> Reviewed with the {data.kind === "vet" ? "owner" : "patient"}, list is current</label>
        </div>
        <div className="stack">
          <h4>Allergies</h4>
          <div className={`small ${p.allergies.length ? "down b" : ""}`}>{p.allergies.length ? p.allergies.join(", ") : "No known allergies"}</div>
          <label className="row small"><input type="checkbox" checked={allergies} onChange={() => setAllergies(!allergies)} /> Confirmed with the {data.kind === "vet" ? "owner" : "patient"}</label>
        </div>
      </div>
    </Drawer>
  );
}
