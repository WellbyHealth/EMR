"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { logAudit } from "@/lib/extras";
import { date, time } from "@/lib/format";
import { Avatar, ClinicianAvatar } from "@/components/ui";
import { Icon } from "@/components/Icon";

/**
 * A video visit. Uses this device's camera and microphone; the other side is shown as waiting until they join.
 * Live two-way video needs a video provider connected in Integrations.
 */
export default function VideoVisit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const as = useQuery("as");
  const patientView = as === "patient";
  const { data, update } = useStore();
  const a = data.appointments.find((x) => x.id === id);
  const p = data.patients.find((x) => x.id === a?.patientId);
  const prov = data.providers.find((x) => x.id === a?.providerId);
  const vid = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const [camErr, setCamErr] = useState(false);
  const [joined, setJoined] = useState(false);
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    let off = false;
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true }).then((s) => {
      if (off) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s;
      if (vid.current) vid.current.srcObject = s;
    }).catch(() => setCamErr(true));
    return () => { off = true; stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);
  useEffect(() => { stream.current?.getVideoTracks().forEach((t) => (t.enabled = cam)); }, [cam]);
  useEffect(() => { stream.current?.getAudioTracks().forEach((t) => (t.enabled = mic)); }, [mic]);
  // The other side joins a few seconds after the room opens (sample data).
  useEffect(() => { const t = setTimeout(() => setJoined(true), 4000); return () => clearTimeout(t); }, []);
  useEffect(() => { if (!joined) return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [joined]);
  useEffect(() => {
    if (!a || patientView || a.status === "in-room" || a.status === "done" || data.asc) return;
    update((d) => { const x = d.appointments.find((y) => y.id === a.id); if (x) x.status = "in-room"; logAudit(d, "Started video visit", p?.name ?? ""); });
  }, [a, patientView, p?.name, update, data.asc]);

  if (!a || !p) return <div className="si"><div className="si-card"><h1>Visit not found</h1><Link href="/schedule" className="btn">Back to the schedule</Link></div></div>;
  const other = patientView ? prov?.name ?? "Your clinician" : p.name;
  // A surgery never happens over video: at a surgery center the call is the talk before the operation.
  const what = data.asc ? "Pre-op video call" : a.type;
  const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const initials = other.replace(/^Dr\.?\s+/, "").split(" ").map((w) => w[0]).slice(0, 2).join("");
  function end() {
    stream.current?.getTracks().forEach((t) => t.stop());
    if (patientView) { router.push(`/portal?p=${p!.id}`); return; }
    update((d) => logAudit(d, "Ended video visit", `${p!.name}, ${Math.max(1, Math.round(secs / 60))} min`));
    router.push(`/visit/${a!.id}`);
  }

  return (
    <div className={`vv ${patientView ? "" : "in"}`} style={patientView ? { gridTemplateColumns: "1fr" } : undefined}>
      <div className="vv-stage">
        <div className="vv-remote" aria-live="polite">
          <div>
            <div className="vv-face" aria-hidden="true">{patientView ? (prov ? <ClinicianAvatar name={prov.name} /> : initials) : <Avatar name={p.name} patient={p} />}</div>
            <div className="vv-wait">{joined ? other : `Waiting for ${other} to join`}</div>
          </div>
        </div>
        <div className="vv-top">
          <span className="vv-chip">{joined ? `${mm} · ` : ""}{data.asc ? what : `${what} · ${time(a.start)}`}</span>
          <span className="vv-chip"><Icon name="lock" size={12} /> Encrypted</span>
        </div>
        <div className="vv-self">
          <video ref={vid} autoPlay playsInline muted aria-label="Your camera" style={{ display: cam && !camErr ? "block" : "none" }} />
          {(!cam || camErr) && <div className="vv-off"><span className="vv-me" aria-hidden="true">{patientView || !prov ? <Avatar name={p.name} patient={p} /> : <ClinicianAvatar name={prov.name} />}</span><span>{!cam ? "Camera off" : "Camera not available"}</span></div>}
        </div>
        <div className="vv-bar" role="toolbar" aria-label="Call controls">
          <button className={mic ? "" : "off"} onClick={() => setMic(!mic)} aria-pressed={!mic} aria-label={mic ? "Mute" : "Unmute"}><Icon name={mic ? "mic" : "micOff"} /></button>
          <button className={cam ? "" : "off"} onClick={() => setCam(!cam)} aria-pressed={!cam} aria-label={cam ? "Turn camera off" : "Turn camera on"}><Icon name={cam ? "video" : "videoOff"} /></button>
          <button className="end" onClick={end} aria-label="End visit"><Icon name="phone" /></button>
        </div>
      </div>
      {!patientView && (
        <aside className="vv-side stack s16" aria-label="Visit details">
          <div>
            <h3>{p.name}</h3>
            <div className="tiny muted">{p.age} · {p.sex === "F" ? "Female" : p.sex === "M" ? "Male" : p.sex} · {data.asc ? `${a.type} on ${date(a.start, { weekday: "short", month: "short", day: "numeric" })}` : a.type} with {prov?.name}</div>
          </div>
          {a.intake && <div><h3>Reason for visit</h3><p className="small">{a.intake.reason}</p></div>}
          {p.problems?.length ? <div><h3>Problems</h3><ul className="small" style={{ paddingLeft: 18 }}>{p.problems.slice(0, 5).map((x) => <li key={x.code}>{x.label}</li>)}</ul></div> : null}
          {p.meds?.length ? <div><h3>Medicines</h3><ul className="small" style={{ paddingLeft: 18 }}>{p.meds.slice(0, 6).map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
          <div className="stack s8">
            <Link className="btn cta" href={`/visit/${a.id}`} target="_blank"><Icon name="mic" /> Open the scribe</Link>
            <p className="tiny muted">The scribe listens to the call and drafts the note for you to edit and sign.</p>
            <Link className="btn sm ghost" href={`/patients/${p.id}`}>Open chart</Link>
          </div>
        </aside>
      )}
    </div>
  );
}
