"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { missingDocs } from "@/lib/asc";
import { addEligibility, collectShare, fixFlag, openFlags, type EligFlagCode } from "@/lib/eligibility";
import { date, money, time } from "@/lib/format";
import { askFor, askPatient, contactFirst, contactName, deskKeys, deskRow, deskText, isFinished, isHere, takeShare, waited, type DeskCheck, type DeskRow, type DeskTone } from "@/lib/frontdesk";
import { recordPayment } from "@/lib/ledger";
import { shortLink } from "@/lib/links";
import { useStore } from "@/lib/store";
import type { Appointment, PracticeData } from "@/lib/types";
import { checkIn, checkedInText, copayAtCheckIn, undoCheckIn } from "@/lib/workflow";
import { Icon } from "./Icon";
import { Avatar, Drawer, EmptyState, Modal, StatusPill } from "./ui";

type View = "active" | "work" | "here" | "ready" | "finished" | "coverage" | "forms" | "card" | "money";
const ICON: Record<DeskTone, string | null> = { ok: "check", bad: "alert", warn: "alert", wait: "clock", na: null };
const SAID: Record<DeskTone, string> = { ok: "done", bad: "needs fixing", warn: "still needed", wait: "waiting", na: "" };
const has = (r: DeskRow, ...k: string[]) => r.open.some((x) => k.includes(x.key));

function Cell({ c }: { c: DeskCheck }) {
  return <span className={`fd-c ${c.tone}`} title={c.tone === "na" ? undefined : `${c.label}: ${c.text}, ${SAID[c.tone]}`}>{ICON[c.tone] && <Icon name={ICON[c.tone]!} size={14} />}{c.text}</span>;
}

/** Where the patient is right now: confirmed or not, how long they have been in the waiting room, in a room, or done. */
function Where({ a, now }: { a: Appointment; now: number }) {
  const w = waited(a, now);
  if (w !== null) return <span className={`pill ${w > 20 ? "warn" : "peri"}`}><Icon name="clock" size={12} /> Here {w} min</span>;
  if (a.status === "scheduled" && a.confirmedAt) return <span className="pill"><Icon name="check" size={12} /> Confirmed</span>;
  if (a.status === "scheduled") return <span className="pill warn"><Icon name="clock" size={12} /> Not confirmed</span>;
  return <StatusPill s={a.status} />;
}

/** The day as a worklist for the front desk: every visit, what is still missing before it, and the button that fixes it. */
export function FrontDesk({ appts, day, onRoom, onNextDay }: { appts: Appointment[]; day: Date; onRoom: (a: Appointment) => void; onNextDay: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const [view, setView] = useState<View>("active");
  const [sel, setSel] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(t); }, []);

  const rows = useMemo(() => [...appts].sort((a, b) => a.start.localeCompare(b.start)).map((a) => deskRow(data, a)), [appts, data]);
  const keys = deskKeys(data);
  const insured = data.kind === "insurance";
  const active = rows.filter((r) => !isFinished(r.a));
  const lists: Record<View, DeskRow[]> = {
    active,
    work: active.filter((r) => r.open.length),
    here: active.filter((r) => isHere(r.a)),
    ready: active.filter((r) => r.ready),
    finished: rows.filter((r) => isFinished(r.a)),
    coverage: active.filter((r) => has(r, "insurance", "auth")),
    forms: active.filter((r) => has(r, "forms")),
    card: active.filter((r) => has(r, "card")),
    money: active.filter((r) => r.share > 0 || r.p.balance > 0),
  };
  const shown = lists[view];
  // Someone with two visits today still has one balance.
  const owed = active.reduce((s, r) => s + r.share, 0) + [...new Map(active.map((r) => [r.p.id, r.p.balance])).values()].reduce((s, b) => s + b, 0);
  const toAsk = active.filter((r) => askFor(r).length);
  const cur = rows.find((r) => r.a.id === sel);

  function arrive(r: DeskRow) {
    const id = r.a.id, took = copayAtCheckIn(data, id);
    update((d) => { checkIn(d, id); });
    toast(checkedInText(r.p.name, took), { label: "Undo", run: () => update((d) => undoCheckIn(d, id)) });
  }
  function askAll() {
    const ids = toAsk.map((r) => r.a.id);
    update((d) => { ids.forEach((id) => askPatient(d, id, specialty)); });
    setAsking(false);
    toast(`${ids.length} message${ids.length === 1 ? "" : "s"} sent (simulated). Copies are in the Inbox.`);
  }
  const act = (r: DeskRow, cls = "") => {
    const sc = data.asc?.cases.find((c) => c.apptId === r.a.id);
    if (r.a.status === "scheduled") return <button className={`btn sm ${cls}`} onClick={(e) => { e.stopPropagation(); arrive(r); }} aria-label={`Check in ${r.p.name}`}>Check in</button>;
    if (sc && isHere(r.a)) return <Link className={`btn sm ${cls}`} href={`/surgery/${sc.id}`} onClick={(e) => e.stopPropagation()} aria-label={`Open the case for ${r.p.name}`}>Open case</Link>;
    if (r.a.status === "checked-in") return <button className={`btn sm ${cls}`} onClick={(e) => { e.stopPropagation(); setSel(null); onRoom(r.a); }} aria-label={`Room ${r.p.name}`}>Room</button>;
    return null;
  };

  const tile = (v: View, n: number | string, title: string, sub: string, hot = false) => (
    <button className={`wq-i ${hot ? "hot" : ""} ${view === v ? "on" : ""}`} aria-pressed={view === v} disabled={!lists[v].length} onClick={() => setView(view === v ? "active" : v)}>
      <span className="wq-n">{n}</span><span><span className="b">{title}</span><span className="tiny muted d-block">{sub}</span></span>
    </button>
  );
  const word = data.kind === "vet" ? "appointments" : "visits";

  return (
    <div className="fd">
      <div className="wq" role="group" tabIndex={0} aria-label="What the day still needs">
        {tile("ready", lists.ready.length, "Ready", `of ${active.length} still to be seen`)}
        {insured && tile("coverage", lists.coverage.length, "Coverage to fix", lists.coverage.length ? "Wrong plan, member ID or no auth" : "Every plan checks out", lists.coverage.length > 0)}
        {tile("forms", lists.forms.length, data.asc ? "Paperwork missing" : "Forms not done", lists.forms.length ? "Before they arrive" : "All in or on the way")}
        {tile("card", lists.card.length, "No card on file", lists.card.length ? "Ask before the visit" : "Everyone has one or was asked")}
        {tile("money", lists.money.length, `${money(owed)} to collect`, insured ? "Copays, estimates and balances" : "Open balances")}
      </div>

      <div className="row sb wrap fd-bar">
        <div className="seg" role="group" aria-label="Show visits">
          {([["active", "Still to see"], ["work", "Needs work"], ["here", "Here now"], ["finished", "Finished"]] as const).map(([k, l]) => (
            <button key={k} className={view === k ? "on" : ""} aria-pressed={view === k} onClick={() => setView(k)}>{l} <span className="muted">{lists[k].length}</span></button>
          ))}
        </div>
        <button className="btn cta" disabled={!toAsk.length} onClick={() => setAsking(true)}><Icon name="send" /> {toAsk.length ? `Text ${toAsk.length} for what's missing` : "Nobody left to text"}</button>
      </div>

      <div className="card pad0">
        {shown.length === 0 ? (
          <EmptyState art={rows.length ? "caught-up" : "calendar"} title={!rows.length ? `No ${word} on this day` : view === "active" ? "Everyone has been seen" : "Nothing here"}
            hint={!rows.length || view === "active" ? "Get ahead on the next day while it's quiet." : "Try another filter to see the rest of the day."}
            action={!rows.length || view === "active" ? <button className="btn sm" onClick={onNextDay}>Go to the next day</button> : <button className="btn sm" onClick={() => setView("active")}>Show still to see</button>} />
        ) : (
          <>
            <div className="tw fd-table" tabIndex={0} role="region" aria-label="Front desk worklist">
              <table className="t dense">
                <thead><tr><th>Time</th><th>Patient</th><th>Status</th>{keys.map((k) => <th key={k} className={`k-${k}`}>{rows[0].checks.find((c) => c.key === k)!.label}</th>)}<th className="fd-act"><span className="sr">Action</span></th></tr></thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.a.id} className="click" onClick={() => setSel(r.a.id)}>
                      <td className="nowrap fd-time">{time(r.a.start)}</td>
                      <td>
                        <span className="row fd-who"><Avatar name={r.p.name} patient={r.p} />
                          <span><button className="linkish b fd-name" onClick={(e) => { e.stopPropagation(); setSel(r.a.id); }}>{r.p.name}</button>
                            <span className="tiny muted d-block">{r.a.video && <><Icon name="video" size={12} /> </>}{r.a.type}</span>
                            {r.a.memo && <span className="tiny fd-memo"><Icon name="note" size={12} /> {r.a.memo}</span>}</span></span>
                      </td>
                      <td><Where a={r.a} now={now} /></td>
                      {r.checks.map((c) => <td key={c.key} className={`nowrap k-${c.key}`}><Cell c={c} /></td>)}
                      <td className="right nowrap fd-act">{act(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="fd-cards">
              {shown.map((r) => (
                <div key={r.a.id} className="fd-card">
                  <button className="fd-open" onClick={() => setSel(r.a.id)} aria-label={`${r.p.name}, ${time(r.a.start)}, ${r.open.length ? `${r.open.length} still needed` : r.ready ? "ready" : "waiting on the patient"}`}>
                    <Avatar name={r.p.name} patient={r.p} />
                    <span className="grow"><span className="b d-block">{r.p.name}</span><span className="small muted d-block">{time(r.a.start)} · {r.a.type}</span></span>
                  </button>
                  <div className="row wrap fd-tags">
                    <Where a={r.a} now={now} />
                    {r.open.map((c) => <span key={c.key} className={`pill ${c.tone}`}>{c.label}: {c.text.charAt(0).toLowerCase() + c.text.slice(1)}</span>)}
                    {r.ready && <span className="pill ok"><Icon name="check" size={12} /> Ready</span>}
                  </div>
                  {r.a.memo && <p className="small fd-memo"><Icon name="note" size={14} /> {r.a.memo}</p>}
                  {act(r)}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {cur && <DeskDrawer r={cur} now={now} onClose={() => setSel(null)} action={act(cur, "cta")} />}
      {asking && (
        <Modal title={`Send ${toAsk.length} message${toAsk.length === 1 ? "" : "s"}`} onClose={() => setAsking(false)}>
          <div className="stack s16">
            <p className="small muted">Each visit gets one message with a link and a list of what is still missing. People who opted out of texts get an email. Nothing clinical is included.</p>
            <div className="list small fd-asks">
              {toAsk.map((r) => <div key={r.a.id}><span className="b">{contactName(r.p)}</span> <span className="muted">{time(r.a.start)}</span><span className="d-block muted">{askFor(r).join(", ").replace(/^./, (x) => x.toUpperCase())}</span></div>)}
            </div>
            <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setAsking(false)}>Cancel</button><button className="btn cta" onClick={askAll}>Send {toAsk.length}</button></div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** One visit: every check with its current state and what the desk can do about it. */
function DeskDrawer({ r, now, onClose, action }: { r: DeskRow; now: number; onClose: () => void; action: React.ReactNode }) {
  const { data, specialty, update, toast } = useStore();
  const { a, p, elig: c } = r;
  const [memo, setMemo] = useState(a.memo ?? "");
  const [saved, setSaved] = useState(a.memo ?? "");
  const sc = data.asc?.cases.find((x) => x.apptId === a.id);
  const over = isFinished(a);
  const asks = askFor(r);
  const visit = (d: PracticeData) => d.appointments.find((x) => x.id === a.id)!;
  const patient = (d: PracticeData) => d.patients.find((x) => x.id === p.id)!;
  const now1 = () => new Date().toISOString();
  const text = (d: PracticeData, body: string) => deskText(d, patient(d), "Before your visit", `Hi ${contactFirst(p)}, ${body}`);
  const run = (fn: (d: PracticeData) => void, msg: string) => { update(fn); toast(msg); };
  const card = p.card ? `${p.card.brand} ··${p.card.last4}` : "";

  const saveMemo = () => { const m = memo.trim(); if (m === saved) return; setSaved(m); run((d) => { visit(d).memo = m || undefined; }, m ? "Note saved" : "Note removed"); };
  const payBalance = (method: "Card on file" | "Tap to pay") => run((d) => { recordPayment(d, { patientId: p.id, amount: p.balance, method, kind: "Balance" }); }, `${money(p.balance, true)} collected from ${contactName(p)} (simulated)`);
  const payShare = (method: "Card on file" | "Tap to pay") => run((d) => { takeShare(d, a.id, method); }, `${money(r.share)} collected from ${contactName(p)} (simulated)`);
  const fix = (code: EligFlagCode) => run((d) => { fixFlag(d, c!.id, code); }, "Fixed (simulated). The estimate is updated.");

  function body(k: DeskCheck): { note?: React.ReactNode; acts?: React.ReactNode } {
    if (k.key === "insurance") {
      const flags = c ? openFlags(c).filter((f) => f.code !== "auth" && f.code !== "estimate") : [];
      return {
        note: flags.length ? flags.map((f) => <span key={f.code} className="d-block"><b>{f.title}.</b> {f.detail}</span>) : c ? `${c.payer}, checked ${date(c.checkedAt)} at ${time(c.checkedAt)}` : k.tone === "wait" ? "Arrow checks coverage 7 days before the visit." : undefined,
        acts: <>{flags.map((f) => <button key={f.code} className="btn sm" onClick={() => fix(f.code)}>{f.fix}</button>)}
          {!c && k.tone === "wait" && new Date(a.start).getTime() - now < 7 * 86400000 && <button className="btn sm" onClick={() => run((d) => addEligibility(d), "Coverage checked (simulated)")}>Check now</button>}
          {c && <Link className="btn sm ghost" href={`/eligibility?e=${c.id}`}>See benefits</Link>}</>,
      };
    }
    if (k.key === "auth") {
      const f = c && openFlags(c).find((x) => x.code === "auth");
      return { note: f ? f.detail : c?.authNo ? `Number ${c.authNo}` : "This visit doesn't need one.", acts: f && <button className="btn sm" onClick={() => fix("auth")}>{f.fix}</button> };
    }
    if (k.key === "forms") {
      if (sc) {
        const left = missingDocs(sc);
        return { note: left.length ? left.map((x) => `${x.label}${x.status === "requested" ? " (requested)" : ""}`).join(", ") : "All paperwork is in the case.", acts: left.length > 0 && <Link className="btn sm" href={`/surgery/${sc.id}`}>Open case</Link> };
      }
      if (a.intake || over) return { note: a.intake ? `Finished ${date(a.intake.at)} at ${time(a.intake.at)}` : undefined };
      return {
        note: a.formsSentAt ? `Link sent ${date(a.formsSentAt)} at ${time(a.formsSentAt)}` : undefined,
        acts: <><button className="btn sm" onClick={() => run((d) => { visit(d).formsSentAt = now1(); text(d, `please finish your forms before your visit at ${d.practice}: ${shortLink("intake", a.id, specialty)}`); }, "Forms link sent (simulated)")}>{a.formsSentAt ? "Send link again" : "Send link"}</button>
          <button className="btn sm ghost" onClick={() => run((d) => { visit(d).intake = { at: now1(), reason: "", medsConfirmed: false, consent: true, insuranceCard: false }; }, "Marked as signed on paper")}>Signed on paper</button></>,
      };
    }
    if (k.key === "share") {
      if (!r.share) return {};
      const copay = !c || (c.copay > 0 && r.share === c.copay);
      return {
        note: has(r, "insurance") ? "Fix the coverage first. The amount may change." : copay ? "Copay for this visit" : "Estimated share from the payer's reply",
        acts: <>{card && <button className="btn sm" onClick={() => payShare("Card on file")}>Charge {card}</button>}
          <button className="btn sm" onClick={() => payShare("Tap to pay")}>Take payment</button>
          {c && <button className="btn sm ghost" onClick={() => run((d) => { collectShare(d, c.id, "text"); text(d, `your share for your visit at ${d.practice} is ${money(r.share)}. Pay here: ${shortLink("pay", p.id, specialty)}`); }, "Pay link sent (simulated)")}>{k.tone === "wait" ? "Send link again" : "Send pay link"}</button>}</>,
      };
    }
    if (k.key === "card") {
      if (p.card) return { note: `${p.card.brand} ending in ${p.card.last4}` };
      return {
        note: p.cardAskedAt ? `Asked ${date(p.cardAskedAt)} at ${time(p.cardAskedAt)}` : undefined,
        acts: <><button className="btn sm" onClick={() => run((d) => { patient(d).cardAskedAt = now1(); text(d, `please add a card to your account at ${d.practice}: ${shortLink("p", p.id, specialty)}`); }, "Link sent (simulated)")}>{p.cardAskedAt ? "Send link again" : "Send link"}</button>
          <button className="btn sm ghost" onClick={() => run((d) => { patient(d).card = { brand: "Visa", last4: "4242" }; }, "Test card ··4242 saved (simulated)")}>Save at the desk</button></>,
      };
    }
    if (k.key === "balance") {
      if (p.balance <= 0) return { note: "Nothing owed from earlier visits." };
      return {
        note: "From earlier visits",
        acts: <>{card && <button className="btn sm" onClick={() => payBalance("Card on file")}>Charge {card}</button>}
          <button className="btn sm" onClick={() => payBalance("Tap to pay")}>Take payment</button>
          <button className="btn sm ghost" onClick={() => run((d) => text(d, `you have a balance of ${money(p.balance, true)} at ${d.practice}. Pay here: ${shortLink("pay", p.id, specialty)}`), "Pay link sent (simulated)")}>Send pay link</button></>,
      };
    }
    return { acts: p.app !== "active" && <button className="btn sm" onClick={() => run((d) => { patient(d).app = "invited"; text(d, `use the ${d.practice} app to book, message us and see your records: ${shortLink("p", p.id, specialty)}`); }, "Invitation sent (simulated)")}>{p.app ? "Invite again" : "Invite"}</button> };
  }

  return (
    <Drawer title={p.name} onClose={() => { saveMemo(); onClose(); }}
      footer={<div className="row sb wrap"><Link className="btn" href={`/patients/${p.id}`}>Open chart</Link><span className="row">{asks.length > 0 && <button className="btn" onClick={() => run((d) => { askPatient(d, a.id, specialty); }, `Message sent to ${contactName(p)} (simulated)`)}><Icon name="send" /> Text for what&apos;s missing</button>}{action}</span></div>}>
      <div className="stack s16">
        <div>
          <p>{a.type}{a.video ? " by video" : ""}</p>
          <p className="small muted">{date(a.start, { weekday: "long", month: "short", day: "numeric" })} at {time(a.start)} with {data.providers.find((x) => x.id === a.providerId)?.name}{p.pet ? `. Owner ${p.pet.owner}` : ""}, {p.phone}</p>
          <div className="row wrap" style={{ marginTop: 8 }}><Where a={a} now={now} />
            {a.status === "scheduled" && !a.confirmedAt && <button className="btn sm" onClick={() => run((d) => { visit(d).confirmedAt = now1(); }, "Marked confirmed")}>Mark confirmed</button>}</div>
        </div>
        <div className="fd-checks">
          {r.checks.map((k) => {
            const b = body(k);
            return (
              <section key={k.key} className="fd-check" aria-label={k.label}>
                <div className="row sb"><h3>{k.label}</h3><Cell c={k} /></div>
                {b.note && <div className="small muted">{b.note}</div>}
                {b.acts && !(over && k.key !== "balance") && <div className="row wrap fd-acts">{b.acts}</div>}
              </section>
            );
          })}
        </div>
        <label className="field"><span>Front desk note</span>
          <textarea className="in" rows={2} value={memo} onChange={(e) => setMemo(e.target.value)} onBlur={saveMemo} placeholder="Anything the team should know when they arrive" /></label>
      </div>
    </Drawer>
  );
}
