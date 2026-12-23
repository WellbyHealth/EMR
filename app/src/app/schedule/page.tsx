"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { siteProviders } from "@/lib/extras";
import { shortLink } from "@/lib/links";
import { useQuery } from "@/lib/useQuery";
import { openSlots, mins, onBlock, sameDay, type Slot } from "@/lib/slots";
import { ago, date, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Appointment, BookingSource } from "@/lib/types";
import { Avatar, ClinicianAvatar, Drawer, LiveTag, Modal, PageHead, StatusPill } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { RoomingDrawer } from "@/components/RoomingDrawer";
import { Reminders } from "@/components/Reminders";
import { checkIn, checkedInText, copayAtCheckIn, undoCheckIn } from "@/lib/workflow";
import { FrontDesk } from "@/components/FrontDesk";
import { CallConsole } from "@/components/CallConsole";
import { LiveAnna } from "@/components/LiveAnna";

const START = 8 * 60, END = 17 * 60, PX = 1.6;
// Lengths scale by --cal-scale, which is larger on touch screens (apple-hig.css)
const px = (n: number) => `calc(${n}px * var(--cal-scale, 1))`;

export default function Schedule() {
  const { data, update, toast, site } = useStore();
  const provs = siteProviders(data, site);
  const here = new Set(provs.map((p) => p.id));
  const siteName = site === "all" ? "" : data.locations?.find((l) => l.id === site)?.name ?? "";
  const bookFor = useQuery("book");
  const [tab, setTab] = useState<"calendar" | "desk" | "agents" | "reminders">("calendar");
  const qTab = useQuery("tab");
  useEffect(() => { if (qTab === "desk" || qTab === "reminders" || qTab === "agents") setTab(qTab); }, [qTab]);
  const [day, setDay] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
  const [sel, setSel] = useState<Appointment | null>(null);
  const [roomingFor, setRoomingFor] = useState<Appointment | null>(null);
  const [book, setBook] = useState<{ patientId: string; slot?: Slot } | null>(null);

  useEffect(() => { if (bookFor) setBook({ patientId: bookFor }); }, [bookFor]);

  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const appts = data.appointments.filter((a) => sameDay(a.start, day) && a.status !== "cancelled" && here.has(a.providerId));
  const allSlots = useMemo(() => openSlots(data, day, 1, 30), [data, day]);
  const slots = allSlots.filter((s) => here.has(s.providerId));
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  const isTodayView = sameDay(new Date().toISOString(), day);
  const shift = (n: number) => setDay((d) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; });

  const sources = useMemo(() => {
    const m: Record<string, number> = {};
    data.appointments.filter((a) => Math.abs(new Date(a.start).getTime() - Date.now()) < 14 * 86400000).forEach((a) => (m[a.source] = (m[a.source] ?? 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [data.appointments]);
  const totalSrc = sources.reduce((s, [, v]) => s + v, 0);

  function setStatus(a: Appointment, status: Appointment["status"]) {
    update((d) => { d.appointments.find((x) => x.id === a.id)!.status = status; });
    setSel({ ...a, status });
  }

  return (
    <div className="page">
      <PageHead title="Schedule" sub="Your staff, your AI voice and chat agents, and outside AI assistants all book into the same calendar.">
        <div className="seg"><button className={tab === "calendar" ? "on" : ""} onClick={() => setTab("calendar")}>Calendar</button><button className={tab === "desk" ? "on" : ""} onClick={() => setTab("desk")}>Front desk</button><button className={tab === "agents" ? "on" : ""} onClick={() => setTab("agents")}>Booking agents</button><button className={tab === "reminders" ? "on" : ""} onClick={() => setTab("reminders")}>Reminders</button></div>
        <button className="btn cta" onClick={() => setBook({ patientId: "" })}><Icon name="plus" /> Book visit</button>
      </PageHead>

      {(tab === "calendar" || tab === "desk") && (
        <>
          <div className="row sb wrap" style={{ marginBottom: 12 }}>
            <div className="row">
              <button className="btn sm" onClick={() => shift(-1)} aria-label="Previous day">←</button>
              <button className="btn sm" onClick={() => { const d = new Date(); d.setHours(0, 0, 0, 0); setDay(d); }}>Today</button>
              <button className="btn sm" onClick={() => shift(1)} aria-label="Next day">→</button>
              <label className="date-jump">
                <h2>{day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h2>
                <Icon name="chevron" size={16} />
                <input type="date" aria-label="Jump to date" value={`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`}
                  onChange={(e) => { if (!e.target.value) return; const [y, m, dd] = e.target.value.split("-").map(Number); setDay(new Date(y, m - 1, dd)); }} />
              </label>
            </div>
            {tab === "calendar" && <div className="row wrap small muted cal-legend">
              <span>{siteName && <>{siteName} · </>}{appts.length} booked · {slots.length} open 30-min slots</span>
              <span className="lg-i"><i style={{ background: "var(--cream)" }} />Upcoming</span>
              <span className="lg-i"><i style={{ background: "var(--paper)", boxShadow: "inset 0 0 0 1px var(--line2)" }} />Done</span>
              <span className="lg-i"><i style={{ background: "var(--bad2)" }} />No-show</span>
            </div>}
          </div>
          {tab === "desk" && <FrontDesk appts={appts} day={day} onRoom={setRoomingFor} onNextDay={() => shift(1)} />}
          {tab === "calendar" && <div className="cal" tabIndex={0} role="region" aria-label="Day schedule by provider" style={{ ["--cols" as string]: provs.length }}>
            <div className="hd" style={{ borderLeft: 0 }} />
            {provs.map((p) => <div key={p.id} className="hd hd-prov"><ClinicianAvatar name={p.name} color={p.color} /><span><span className="d-block">{p.name}</span><span className="tiny muted d-block" style={{ fontWeight: 400 }}>{p.role}</span></span></div>)}
            <div className="hrs" style={{ height: px((END - START) * PX) }}>
              {Array.from({ length: (END - START) / 60 }, (_, i) => <div key={i} className="hl" style={{ top: px(i * 60 * PX), borderTop: 0, paddingLeft: 8 }}>{((8 + i - 1) % 12) + 1}{8 + i < 12 ? "a" : "p"}</div>)}
            </div>
            {provs.map((p) => (
              <div key={p.id} className="lane" style={{ height: px((END - START) * PX) }}>
                {Array.from({ length: (END - START) / 60 }, (_, i) => <div key={i} className="hl" style={{ top: px(i * 60 * PX) }} />)}
                {slots.filter((s) => s.providerId === p.id).map((s) => (
                  <button key={s.id} className="open" style={{ top: px((mins(s.start) - START) * PX + 2), height: px(s.minutes * PX - 4) }} onClick={() => setBook({ patientId: "", slot: s })} aria-label={`Book ${time(s.start)} with ${p.name}`}>+ Open {time(s.start)}</button>
                ))}
                {appts.filter((a) => a.providerId === p.id).map((a) => (
                  <button key={a.id} className={`slot ${a.minutes < 30 ? "compact" : ""}`} aria-label={`${pt(a.patientId).name}, ${time(a.start)}, ${a.type}${a.status === "done" ? ", done" : a.status === "no-show" ? ", no-show" : ""}`} style={{ top: px((mins(a.start) - START) * PX + 1), height: px(a.minutes * PX - 2), borderColor: p.color, background: a.status === "done" ? "var(--paper)" : a.status === "no-show" ? "var(--bad2)" : "var(--cream)", textAlign: "left", border: 0, borderLeft: `3px solid ${p.color}` }} onClick={() => setSel(a)}>
                    <div className="b">{a.status === "done" && <span aria-label="Done">✓ </span>}{pt(a.patientId).name}</div>
                    <div className="muted">{a.video && <Icon name="video" size={12} />} {time(a.start)} · {a.type}{a.source !== "Front desk" ? ` · ${a.source.includes("Partner") ? "Partner AI" : a.source.startsWith("Arrow") ? "" + a.source.replace("Arrow ", "") : a.source}` : ""}</div>
                  </button>
                ))}
                {!onBlock(data, p.id, day.getDay()) && !appts.some((a) => a.providerId === p.id) && <div className="lane-off tiny muted">{data.asc ? "Not in the OR today" : "Not in clinic today"}</div>}
                {isTodayView && nowM > START && nowM < END && <div className="now" style={{ top: px((nowM - START) * PX) }} />}
              </div>
            ))}
          </div>}
        </>
      )}

      {tab === "reminders" && <Reminders />}
      {tab === "agents" && <Agents slots={openSlots(data, new Date(), 7, 30)} sources={sources} total={totalSrc} />}

      {sel && (
        <Drawer title={`${pt(sel.patientId).name}`} onClose={() => setSel(null)}>
          <div className="stack s16">
            <div className="list small">
              <div className="row sb"><span className="muted">When</span><span>{date(sel.start, { weekday: "long", month: "short", day: "numeric" })}, {time(sel.start)} ({sel.minutes} min)</span></div>
              <div className="row sb"><span className="muted">Visit</span><span>{sel.type}{sel.video ? " (video)" : ""}</span></div>
              <div className="row sb"><span className="muted">Provider</span>{(() => { const pr = data.providers.find((x) => x.id === sel.providerId); return pr ? <span className="row" style={{ gap: 8 }}><ClinicianAvatar name={pr.name} color={pr.color} size="sm" />{pr.name}</span> : null; })()}</div>
              <div className="row sb"><span className="muted">Room</span><span>{sel.room}</span></div>
              <div className="row sb"><span className="muted">Booked via</span><span>{sel.source}</span></div>
              <div className="row sb"><span className="muted">Status</span><StatusPill s={sel.status} /></div>
              {(() => {
                const ik = data.appointments.find((x) => x.id === sel.id)?.intake;
                if (!ik) return sel.status === "scheduled" ? <div className="row sb"><span className="muted">Intake</span><span className="pill warn">Not started</span></div> : null;
                return (
                  <>
                    <div className="row sb"><span className="muted">Intake</span><span className="pill teal">Done {ago(ik.at)}</span></div>
                    <div className="row sb top"><span className="muted">Reason</span><span style={{ textAlign: "right" }}>{ik.reason || "Not given"}</span></div>
                    <div className="row sb"><span className="muted">Checklist</span><span>{[ik.medsConfirmed && "meds", ik.consent && "consent", ik.insuranceCard && "card"].filter(Boolean).join(", ") || "none"}</span></div>
                  </>
                );
              })()}
            </div>
            <div className="row wrap">
              {sel.status === "scheduled" && <button className="btn" onClick={() => { const id = sel.id; const due = copayAtCheckIn(data, id); update((d) => { checkIn(d, id); }); setSel({ ...sel, status: "checked-in" }); toast(checkedInText(pt(sel.patientId).name, due), { label: "Undo", run: () => { update((d) => undoCheckIn(d, id)); setSel((s) => (s && s.id === id ? { ...s, status: "scheduled" } : s)); } }); }}>Check in</button>}
              {sel.status === "checked-in" && <button className="btn" onClick={() => { setRoomingFor(sel); setSel(null); }}>Room patient</button>}
              {(sel.status === "in-room" || sel.status === "checked-in" || sel.status === "scheduled") && (sel.video ? <Link className="btn cta" href={`/video/${sel.id}`}><Icon name="video" /> Start video visit</Link> : <Link className="btn cta" href={`/visit/${sel.id}`}><Icon name="mic" /> Start visit</Link>)}
              {sel.status === "scheduled" && <button className="btn" onClick={() => { setStatus(sel, "no-show"); toast("Marked no-show. Arrow will text a reschedule link."); }}>No-show</button>}
              {sel.status === "scheduled" && <button className="btn" onClick={() => { const id = sel.id; update((d) => { d.appointments.find((x) => x.id === id)!.status = "cancelled"; }); setSel(null); toast("Cancelled. Waitlist offered the slot to 3 patients (simulated).", { label: "Undo", run: () => update((d) => { d.appointments.find((x) => x.id === id)!.status = "scheduled"; }) }); }}>Cancel visit</button>}
              <Link className="btn" href={`/patients/${sel.patientId}`}>Open chart</Link>
            </div>
          </div>
        </Drawer>
      )}

      {roomingFor && <RoomingDrawer appt={roomingFor} onClose={() => setRoomingFor(null)}/>}
      {book && <BookModal init={book} onClose={() => setBook(null)} onBooked={(a) => { setBook(null); setDay(() => { const d = new Date(a.start); d.setHours(0, 0, 0, 0); return d; }); setTab("calendar"); }} />}
    </div>
  );
}

function BookModal({ init, onClose, onBooked }: { init: { patientId: string; slot?: Slot }; onClose: () => void; onBooked: (a: Appointment) => void }) {
  const { data, specialty, update, toast } = useStore();
  const [patientId, setPatientId] = useState(init.patientId);
  const [q, setQ] = useState("");
  const [type, setType] = useState(data.visitTypes[0].name);
  const vt = data.visitTypes.find((v) => v.name === type)!;
  const slots = useMemo(() => openSlots(data, new Date(), 10, vt.minutes, init.slot?.providerId), [data, vt.minutes, init.slot?.providerId]);
  const [slotId, setSlotId] = useState<string>(init.slot?.id ?? "");
  const slot = slots.find((s) => s.id === slotId) ?? (init.slot && init.slot.minutes >= vt.minutes ? init.slot : undefined) ?? slots[0];
  const who = data.patients.find((p) => p.id === patientId);
  const word = data.kind === "vet" ? "pet or owner" : "patient";
  const matches = q.trim() ? data.patients.filter((p) => `${p.name} ${p.pet?.owner ?? ""} ${p.phone}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];
  // Times grouped by day, a few days at a time, so picking one is a tap instead of a long dropdown.
  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of slots) { const k = date(s.start, { weekday: "short", month: "short", day: "numeric" }); if (!m.has(k)) m.set(k, []); m.get(k)!.push(s); }
    return [...m.entries()].slice(0, 5);
  }, [slots]);
  const [dayIdx, setDayIdx] = useState(0);
  const prov = (id: string) => data.providers.find((p) => p.id === id)?.name.replace("Dr. ", "Dr ") ?? "";

  function save() {
    if (!slot || !who) return;
    const a: Appointment = { id: uid("ap"), patientId, providerId: slot.providerId, start: slot.start, minutes: vt.minutes, type, status: "scheduled", source: "Front desk", room: "Room 1" };
    update((d) => {
      d.appointments.push(a);
      const pt = d.patients.find((p) => p.id === patientId)!;
      d.activity.unshift({ at: new Date().toISOString(), text: `Booked ${pt.name} for ${type}; confirmation texted`, module: "Scheduling" });
      const body = `Hi ${pt.pet ? pt.pet.owner.split(" ")[0] : pt.firstName}, you're booked at ${d.practice} for ${type.toLowerCase()} on ${date(a.start, { weekday: "short", month: "short", day: "numeric" })} at ${time(a.start)}. Check in ahead here: ${shortLink("intake", a.id, specialty)}`;
      const msg = { id: uid("m"), dir: "out" as const, channel: "sms" as const, author: "Arrow", body, at: new Date().toISOString(), ai: true };
      const th = d.threads.find((t) => t.patientId === patientId && t.status === "open");
      if (th) th.messages.push(msg);
      else d.threads.unshift({ id: uid("th"), patientId, subject: "Appointment confirmation", messages: [msg], unread: false, status: "done", assignee: "Front desk", priority: "normal" });
    });
    toast("Booked. Confirmation with a check-in link texted (simulated).", { label: "Undo", run: () => update((d) => { const x = d.appointments.find((y) => y.id === a.id); if (x) x.status = "cancelled"; }) });
    onBooked(a);
  }

  return (
    <Modal title="Book a visit" onClose={onClose}>
      <div className="stack s16">
        <div className="field"><span>{data.kind === "vet" ? "Pet" : "Patient"}</span>
          {who ? (
            <div className="row sb picked">
              <span className="row"><Avatar name={who.name} patient={who} /><span><span className="b">{who.name}</span><span className="tiny muted" style={{ display: "block" }}>{who.pet ? `Owner ${who.pet.owner}` : `${who.age} ${who.sex}`} · {who.phone}</span></span></span>
              <button className="btn sm ghost" onClick={() => { setPatientId(""); setQ(""); }}>Change</button>
            </div>
          ) : (
            <div className="pick">
              <input className="in" autoFocus type="search" placeholder={`Search by ${word} name or phone`} aria-label={`Find a ${word}`} value={q} onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) { e.preventDefault(); setPatientId(matches[0].id); } }} />
              {matches.length > 0 && (
                <div className="pick-list" role="listbox" aria-label="Matches">
                  {matches.map((p) => <button key={p.id} role="option" aria-selected="false" onClick={() => setPatientId(p.id)}><Avatar name={p.name} patient={p} /><span><span className="b">{p.name}</span><span className="tiny muted" style={{ display: "block" }}>{p.pet ? `Owner ${p.pet.owner}` : `${p.age} ${p.sex}`} · {p.phone}</span></span></button>)}
                </div>
              )}
              {q.trim() && matches.length === 0 && <p className="tiny muted" style={{ marginTop: 6 }}>No match. Check the spelling or search by phone number.</p>}
            </div>
          )}
        </div>
        <label className="field"><span>Visit type</span>
          <select className="in" value={type} onChange={(e) => setType(e.target.value)}>{data.visitTypes.map((v) => <option key={v.name} value={v.name}>{v.name} · {v.minutes} min</option>)}</select>
        </label>
        <div className="field"><span>Time</span>
          {byDay.length === 0 ? <p className="small muted">No open times in the next 10 days for this visit length.</p> : (
            <>
              <div className="seg day-seg" aria-label="Day">
                {byDay.map(([d], i) => <button key={d} className={i === dayIdx ? "on" : ""} aria-pressed={i === dayIdx} onClick={() => setDayIdx(i)}>{d}</button>)}
              </div>
              <div className="slot-grid" role="radiogroup" aria-label="Open times">
                {byDay[Math.min(dayIdx, byDay.length - 1)][1].slice(0, 12).map((s) => (
                  <button key={s.id} role="radio" aria-checked={slot?.id === s.id} className={slot?.id === s.id ? "on" : ""} onClick={() => setSlotId(s.id)}>
                    {time(s.start)}<small>{prov(s.providerId)}</small>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="row sb wrap">
          <span className="muted small">{who && slot ? `${who.name.split(" ")[0]}, ${date(slot.start, { weekday: "short", month: "short", day: "numeric" })} at ${time(slot.start)}. ` : ""}Sends a confirmation, intake forms and a card-on-file request.</span>
          <button className="btn cta" onClick={save} disabled={!slot || !who}>Book</button>
        </div>
      </div>
    </Modal>
  );
}

type ChatMsg = { role: "user" | "assistant"; content: string };

function Agents({ slots, sources, total }: { slots: Slot[]; sources: [string, number][]; total: number }) {
  const { data, update, toast } = useStore();
  const guest = data.patients[7];
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ role: "assistant", content: `Hi! I'm the booking assistant for ${data.practice}. What would you like to come in for?` }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const [apiLog, setApiLog] = useState<string>("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, busy]);

  const offer = slots.slice(0, 12).map((s) => ({ id: s.id, label: s.label }));

  function doBook(slotId: string, source: BookingSource, who = guest.id) {
    const s = slots.find((x) => x.id === slotId);
    if (!s) return null;
    const a: Appointment = { id: uid("ap"), patientId: who, providerId: s.providerId, start: s.start, minutes: 30, type: data.visitTypes[0].name, status: "scheduled", source, room: "Room 1" };
    update((d) => {
      d.appointments.push(a);
      d.activity.unshift({ at: new Date().toISOString(), text: `${source} booked ${d.patients.find((p) => p.id === who)!.name} for ${s.label}`, module: "Scheduling" });
    });
    return s;
  }

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next: ChatMsg[] = [...msgs, { role: "user", content: text.trim() }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    const res = await callAi({ mode: "book", practice: data.practice, patient: guest.pet ? guest.pet.owner : guest.name, messages: next.filter((m, i) => !(i === 0 && m.role === "assistant")), slots: offer, services: data.visitTypes.map((v) => v.name) });
    setLive(res.live);
    const j = (res.json ?? { reply: res.text ?? "Sorry, something went wrong.", bookSlotId: null }) as { reply: string; bookSlotId: string | null };
    setMsgs([...next, { role: "assistant", content: j.reply }]);
    if (j.bookSlotId) {
      const s = doBook(j.bookSlotId, "Arrow chat agent");
      if (s) toast(`Chat agent booked ${s.label}`);
    }
    setBusy(false);
  }

  function partner() {
    const s = slots[3] ?? slots[0];
    if (!s) return;
    const who = data.patients[11];
    const req = { patient: { name: who.pet?.owner ?? who.name, phone: who.phone }, service: data.visitTypes[0].name, start: s.start, provider_id: s.providerId };
    doBook(s.id, "Partner AI assistant", who.id);
    setApiLog(`→ GET /v1/availability?service=${encodeURIComponent(data.visitTypes[0].name)}&days=7\n← 200 { "slots": [${slots.slice(0, 3).map((x) => `"${x.start}"`).join(", ")}, …] }\n\n→ POST /v1/bookings\n  Authorization: Bearer ariya_partner_••••\n  ${JSON.stringify(req)}\n← 201 { "id": "bk_${Date.now().toString(36)}", "status": "confirmed" }`);
    toast(`Partner AI assistant booked ${who.name}`);
  }

  return (
    <>
    <LiveAnna />
    <CallConsole />
    <div className="split">
      <div className="card">
        <div className="ch"><h2>Try the chat booking agent</h2><LiveTag live={live} /></div>
        <p className="muted small" style={{ marginBottom: 12 }}>This is what a {data.kind === "vet" ? "pet owner" : "patient"} sees on your website or by text. It reads your real availability and books straight into the calendar. You&apos;re chatting as {guest.pet ? guest.pet.owner : guest.name}.</p>
        <div className="chat" style={{ background: "var(--paper)", borderRadius: 14, padding: 14, minHeight: 300, maxHeight: 440, overflow: "auto", border: "1px solid var(--line)" }}>
          {msgs.map((m, i) => <div key={i} className={`bubble ${m.role === "user" ? "me" : ""}`}>{m.content}</div>)}
          {busy && <div className="bubble muted dots">Checking the schedule</div>}
          <div ref={endRef} />
        </div>
        <div className="sugg" style={{ margin: "10px 0" }}>
          {[`I'd like to book: ${data.visitTypes[0].name.toLowerCase()}`, "Anything tomorrow afternoon?", "The first one works, book it"].map((s) => <button key={s} onClick={() => void send(s)}>{s}</button>)}
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <input className="in" placeholder="Type as the patient…" value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn ink" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" /></button>
        </form>
      </div>
      <div className="stack s16">
        <div className="card">
          <h2>Where bookings come from</h2>
          <p className="muted small" style={{ marginBottom: 10 }}>Last and next 14 days</p>
          <div className="stack">
            {sources.map(([k, v]) => (
              <div key={k}>
                <div className="row sb small"><span>{k}</span><span className="b">{v}</span></div>
                <div className="bar"><i style={{ width: `${(v / total) * 100}%`, background: k.startsWith("Arrow") ? "var(--violet)" : k.includes("Partner") ? "var(--plum)" : "var(--peri)" }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>Open booking API</h2>
          <p className="muted small" style={{ margin: "6px 0 12px" }}>Outside AI assistants (ChatGPT, Gemini, Siri, insurer apps) can find times and book through Arrow&apos;s booking API, with your rules for visit types, deposits, and new-patient intake.</p>
          <button className="btn" onClick={partner}>Simulate a partner assistant booking</button>
          {apiLog && <pre style={{ marginTop: 12, background: "var(--night)", color: "var(--on-night)", padding: 12, borderRadius: 12, fontSize: 12, overflow: "auto", whiteSpace: "pre-wrap" }}>{apiLog}</pre>}
        </div>
        <div className="card">
          <h2>Voice agent</h2>
          <p className="muted small" style={{ margin: "6px 0 10px" }}>Answers every call 24/7 in the caller&apos;s language (more than 90), books and reschedules, takes refill requests, and routes urgent symptoms to nursing. Mid-call it can text a secure link to book, pay or check in. Calls and transcripts land in the Inbox.</p>
          <div className="list small">
            <div className="row sb"><span>Calls answered this week</span><span className="b">148</span></div>
            <div className="row sb"><span>Booked or rescheduled</span><span className="b">61</span></div>
            <div className="row sb"><span>Routed to staff</span><span className="b">19</span></div>
            <div className="row sb"><span>Links texted mid-call</span><span className="b">{27 + (data.calls?.length ?? 0)}</span></div>
          </div>
          <a className="btn sm" style={{ marginTop: 12 }} href="#live-call">Watch Anna text a link on a call</a>
        </div>
      </div>
    </div>
    </>
  );
}
