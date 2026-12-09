"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { ago, uid } from "@/lib/format";
import type { JournalEntry, Patient } from "@/lib/types";

const KINDS: { k: JournalEntry["kind"]; label: string; ask: string; unit?: string; min?: number; max?: number }[] = [
  { k: "sleep", label: "Sleep", ask: "How many hours did you sleep?", unit: "hours", min: 0, max: 14 },
  { k: "symptom", label: "Symptom", ask: "How bad is it, 0 to 10?", unit: "of 10", min: 0, max: 10 },
  { k: "mood", label: "Mood", ask: "How are you feeling, 1 to 5?", unit: "of 5", min: 1, max: 5 },
  { k: "food", label: "Food", ask: "What did you eat?" },
  { k: "activity", label: "Activity", ask: "How many minutes were you active?", unit: "minutes", min: 0, max: 300 },
];

/** Patient app: their shared care plan, and a journal they log into that the care team sees on the chart. */
export function PortalCare({ patient }: { patient: Patient }) {
  const { data, update, toast } = useStore();
  const plan = (data.carePlans ?? []).find((c) => c.patientId === patient.id && c.shared);
  const mine = (data.journals ?? []).filter((j) => j.patientId === patient.id).sort((a, b) => b.at.localeCompare(a.at));
  const [sheet, setSheet] = useState(false);
  const [kind, setKind] = useState<JournalEntry["kind"]>("sleep");
  const [val, setVal] = useState(7);
  const [text, setText] = useState("");
  const k = KINDS.find((x) => x.k === kind)!;

  function save() {
    update((d) => {
      d.journals = d.journals ?? [];
      d.journals.push({ id: uid("jr"), patientId: patient.id, at: new Date().toISOString(), kind, text: text.trim() || (k.unit ? `${val} ${k.unit}` : ""), ...(k.unit ? { value: val } : {}) });
    });
    toast("Saved to your journal. Your care team can see it.");
    setSheet(false); setText("");
  }
  function toggle(id: string) {
    update((d) => { const a = d.carePlans!.find((c) => c.id === plan!.id)!.actions.find((x) => x.id === id)!; a.done = !a.done; });
  }

  return (
    <>
      {plan && (
        <div className="pcard">
          <div className="b">{plan.title}</div>
          <div className="tiny muted" style={{ marginBottom: 8 }}>From your care team · updated {ago(plan.updatedAt)}</div>
          {plan.goals.map((g) => (
            <div key={g.id} className="row small" style={{ padding: "6px 0", gap: 10, alignItems: "flex-start" }}>
              <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, flex: "none", background: g.status === "needs attention" ? "var(--warn)" : "var(--ok)" }} />
              <div><div>{g.text}</div><div className="tiny muted">{g.target}{g.status === "met" ? " · met" : g.status === "needs attention" ? " · needs attention" : ""}</div></div>
            </div>
          ))}
          <div className="hr" />
          <div className="tiny muted">Your steps</div>
          {plan.actions.filter((a) => a.owner === "Patient").map((a) => (
            <label key={a.id} className="row small" style={{ minHeight: 44, gap: 10 }}><input type="checkbox" checked={a.done} onChange={() => toggle(a.id)} /> <span style={a.done ? { textDecoration: "line-through", opacity: .72 } : undefined}>{a.text}</span></label>
          ))}
        </div>
      )}
      <div className="pcard">
        <div className="row sb"><div className="b">Journal</div><button className="btn cta sm" onClick={() => setSheet(true)}>Add entry</button></div>
        {mine.length === 0 ? <p className="small muted" style={{ marginTop: 6 }}>Log sleep, symptoms, mood or meals. Your care team sees it before your next visit.</p> : (
          <div className="stack s8" style={{ marginTop: 8 }}>
            {mine.slice(0, 3).map((j) => <div key={j.id} className="row sb small"><span><span className="b">{KINDS.find((x) => x.k === j.kind)?.label}</span> · {j.text}</span><span className="tiny muted nowrap">{ago(j.at)}</span></div>)}
          </div>
        )}
      </div>
      {sheet && (
        <>
          <div className="scrim" onClick={() => setSheet(false)} />
          <div className="psheet" role="dialog" aria-modal="true" aria-label="Add a journal entry">
            <div className="b" style={{ fontSize: 17 }}>Add to your journal</div>
            <div className="seg" style={{ margin: "12px 0" }}>
              {KINDS.map((x) => <button key={x.k} className={kind === x.k ? "on" : ""} aria-pressed={kind === x.k} onClick={() => { setKind(x.k); setVal(x.k === "sleep" ? 7 : x.k === "mood" ? 3 : x.k === "activity" ? 30 : 2); }}>{x.label}</button>)}
            </div>
            <div className="small" style={{ marginBottom: 8 }}>{k.ask}</div>
            {k.unit ? (
              <div className="row" style={{ gap: 12 }}><input type="range" min={k.min} max={k.max} value={val} onChange={(e) => setVal(Number(e.target.value))} style={{ flex: 1 }} aria-label={k.ask} /><span className="b nowrap">{val} {k.unit}</span></div>
            ) : null}
            <textarea className="in" rows={2} style={{ marginTop: 10, width: "100%" }} value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === "food" ? "Oatmeal and berries, coffee" : "Add a note (optional)"} aria-label="Note" />
            <div className="row" style={{ marginTop: 12 }}><button className="btn cta" style={{ flex: 1, minHeight: 44 }} onClick={save} disabled={kind === "food" && !text.trim()}>Save</button><button className="btn" style={{ minHeight: 44 }} onClick={() => setSheet(false)}>Cancel</button></div>
          </div>
        </>
      )}
    </>
  );
}
