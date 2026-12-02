"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { recordPayment } from "@/lib/ledger";
import { SPECIALTIES } from "@/lib/specialties";
import { ago, date, money, time, uid } from "@/lib/format";
import { Avatar, AiChip, ChannelPill } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Tab = "timeline" | "chart" | "billing" | "orders";

export default function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, specialty, update, toast, ask } = useStore();
  const cfg = SPECIALTIES[specialty];
  const [tab, setTab] = useState<Tab>("timeline");
  const [openNote, setOpenNote] = useState<string | null>(null);
  const p = data.patients.find((x) => x.id === id);
  if (!p) return <div className="page"><div className="empty">Not found. <Link href="/patients" className="b">Back to list</Link></div></div>;

  const prov = (pid: string) => data.providers.find((x) => x.id === pid)?.name ?? "";
  const appts = data.appointments.filter((a) => a.patientId === p.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = appts.filter((a) => new Date(a.start).getTime() > Date.now() && a.status === "scheduled").reverse();
  const threads = data.threads.filter((t) => t.patientId === p.id);
  const claims = data.claims.filter((c) => c.patientId === p.id);
  const pays = data.payments.filter((x) => x.patientId === p.id);
  const rxs = data.prescriptions.filter((x) => x.patientId === p.id);
  const orders = data.orders.filter((x) => x.patientId === p.id);
  const contactName = p.pet ? p.pet.owner : p.name;

  type Ev = { at: string; icon: string; color: string; title: string; sub: string; href?: string; ai?: boolean };
  const events: Ev[] = [
    ...appts.filter((a) => new Date(a.start).getTime() <= Date.now()).map((a) => ({ at: a.start, icon: "VI", color: "var(--peri3)", title: `${a.type} with ${prov(a.providerId)}`, sub: `${a.status === "no-show" ? "No-show" : "Visit completed"} · booked via ${a.source}` })),
    ...p.notes.map((n) => ({ at: n.date, icon: "NT", color: "var(--mint2)", title: `Visit note ${n.signed ? "signed" : "draft"}`, sub: n.sections[2]?.body.slice(0, 90) ?? "", ai: n.aiDrafted })),
    ...threads.flatMap((t) => t.messages.map((m) => ({ at: m.at, icon: m.channel.slice(0, 2).toUpperCase(), color: m.dir === "internal" ? "var(--warn2)" : "var(--blush)", title: `${m.dir === "in" ? "From" : m.dir === "out" ? "To" : "Note by"} ${m.dir === "in" ? m.author : m.dir === "out" ? contactName : m.author}: ${m.channel}`, sub: m.body.slice(0, 110), href: `/inbox?t=${t.id}`, ai: m.ai }))),
    ...claims.flatMap((c) => c.history.map((h) => ({ at: h.at, icon: "CL", color: "var(--sand)", title: `Claim ${c.id} · ${c.payer}`, sub: h.text, href: `/rcm?c=${c.id}` }))),
    ...pays.map((x) => ({ at: x.at, icon: "$", color: "var(--ok2)", title: `Payment ${money(x.amount, true)}`, sub: `${x.kind} · ${x.method}` })),
    ...rxs.map((x) => ({ at: x.at, icon: "RX", color: "var(--peri3)", title: `Prescription ${x.status}: ${x.drug}`, sub: `${x.sig} · ${x.pharmacy}` })),
    ...orders.map((o) => ({ at: o.at, icon: "OR", color: "var(--mint2)", title: `Dispensary order ${o.id} ${o.status}`, sub: o.items.map((it) => data.products.find((pr) => pr.id === it.productId)?.name).join(", ") })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  function textToPay() {
    update((d) => {
      const th = d.threads.find((t) => t.patientId === p!.id && t.status === "open") ?? (() => {
        const t = { id: uid("th"), patientId: p!.id, subject: "Balance due", messages: [], unread: false, status: "open" as const, assignee: "Billing", priority: "normal" as const };
        d.threads.unshift(t);
        return t;
      })();
      th.messages.push({ id: uid("m"), dir: "out", channel: "sms", author: "Billing", body: `Hi ${p!.firstName}, you have a balance of ${money(p!.balance, true)} at ${d.practice}. Pay securely here: ${shortLink("pay", p!.id, specialty)}`, at: new Date().toISOString() });
    });
    toast(`Text-to-pay link sent to ${contactName} (simulated)`);
  }
  function collect() {
    update((d) => {
      const x = d.patients.find((y) => y.id === p!.id)!;
      d.activity.unshift({ at: new Date().toISOString(), text: `Collected ${money(x.balance, true)} from ${x.name} (card on file)`, module: "Payments" });
      recordPayment(d, { patientId: x.id, amount: x.balance, method: "Card on file", kind: "Balance" });
    });
    toast("Charged card on file (simulated)");
  }

  return (
    <div className="page stack s16">
      <div className="card">
        <div className="row wrap sb">
          <div className="row">
            <Avatar name={p.name} size="lg" />
            <div>
              <h1 style={{ fontSize: 26 }}>{p.name}</h1>
              <div className="muted small">
                {p.pet ? `${p.pet.species} · ${p.pet.breed} · ${p.age}y · ${p.pet.weightLb} lb · Owner ${p.pet.owner}` : `${p.age}${p.sex} · ${p.phone} · ${p.email}`}
              </div>
              <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
                <span className="pill">{p.membership ?? p.payer}</span>
                {p.memberId && <span className="pill">ID {p.memberId}</span>}
                {p.tags.map((t) => <span key={t} className="pill peri">{t}</span>)}
                {p.allergies.map((a) => <span key={a} className="pill bad">Allergy: {a}</span>)}
                {!p.consentMarketing && <span className="pill warn">No marketing consent</span>}
              </div>
            </div>
          </div>
          <div className="row wrap">
            <Link className="btn" href={`/inbox?p=${p.id}`}><Icon name="send" /> Message</Link>
            <Link className="btn" href={`/schedule?book=${p.id}`}><Icon name="plus" /> Book</Link>
            {upcoming[0] && <Link className="btn cta" href={`/visit/${upcoming[0].id}`}><Icon name="mic" /> Start visit</Link>}
            <button className="btn" onClick={async () => { const url = shortLink("p", p.id, specialty); try { await navigator.clipboard.writeText(url); toast("Patient app link copied"); } catch { toast(url); } }}><Icon name="phoneapp" /> Copy app link</button>
            <button className="btn peri" onClick={() => ask(`Summarize everything about ${p.name}: clinical, messages, billing, and what we should do next.`)}>✦ Summarize</button>
          </div>
        </div>
      </div>

      <div className="grid g4">
        <div className="card kpi"><span className="l">Next visit</span><span className="v" style={{ fontSize: 20 }}>{upcoming[0] ? `${date(upcoming[0].start, { weekday: "short", month: "short", day: "numeric" })}, ${time(upcoming[0].start)}` : "Not booked"}</span><span className="d muted">{upcoming[0]?.type ?? "Recall due"}</span></div>
        <div className="card kpi"><span className="l">Last visit</span><span className="v" style={{ fontSize: 20 }}>{p.lastVisit ? ago(p.lastVisit) : "New"}</span><span className="d muted">{p.notes[0]?.visitType ?? ""}</span></div>
        <div className="card kpi"><span className="l">Balance</span><span className="v" style={{ fontSize: 20 }}>{money(p.balance, true)}</span>
          {p.balance > 0 ? <span className="row"><button className="btn sm" onClick={textToPay}>Text-to-pay</button><button className="btn sm ink" onClick={collect}>Charge card</button></span> : <span className="d muted">Card on file ··4242</span>}
        </div>
        <div className="card kpi"><span className="l">Lifetime value</span><span className="v" style={{ fontSize: 20 }}>{money(p.ltv)}</span><span className="d muted">{appts.filter((a) => a.status === "done").length} visits</span></div>
      </div>

      <div className="tabs">
        {(["timeline", "chart", "billing", "orders"] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t === "timeline" ? "Timeline" : t === "chart" ? "Chart & notes" : t === "billing" ? (cfg.kind === "insurance" ? "Claims & payments" : "Payments") : "Rx & orders"}
          </button>
        ))}
      </div>

      {tab === "timeline" && (
        <div className="card">
          <div className="ch"><h2>Everything, in one timeline</h2><span className="muted small">{events.length} events</span></div>
          <div className="timeline">
            {upcoming.slice(0, 2).map((a) => (
              <div key={a.id}>
                <span className="tico" style={{ background: "var(--ink)", color: "var(--paper)" }}>UP</span>
                <div><div className="b small">Upcoming: {a.type} with {prov(a.providerId)}</div><div className="tiny muted">{date(a.start, { weekday: "long", month: "short", day: "numeric" })} at {time(a.start)} · booked via {a.source}</div>{a.intake && <div className="tiny">Intake: {a.intake.reason || "no reason given"}</div>}</div>
                <span className="row">{a.intake && <span className="pill teal">Intake ✓</span>}<span className="pill">{a.status}</span></span>
              </div>
            ))}
            {events.map((e, i) => (
              <div key={i}>
                <span className="tico" style={{ background: e.color }}>{e.icon}</span>
                <div>
                  <div className="b small">{e.href ? <Link href={e.href}>{e.title}</Link> : e.title} {e.ai && <AiChip />}</div>
                  <div className="tiny muted">{e.sub}</div>
                </div>
                <span className="tiny muted nowrap">{ago(e.at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "chart" && (
        <div className="split">
          <div className="card">
            <h2>Visit notes</h2>
            {p.notes.length === 0 && <div className="empty">No notes yet.</div>}
            <div className="list">
              {p.notes.map((n) => (
                <div key={n.id}>
                  <button className="row sb" style={{ width: "100%", background: "none", border: 0, padding: 0, textAlign: "left" }} onClick={() => setOpenNote(openNote === n.id ? null : n.id)}>
                    <div>
                      <div className="b">{n.visitType} · {date(n.date, { month: "short", day: "numeric", year: "numeric" })}</div>
                      <div className="tiny muted">{prov(n.providerId)} · {n.codes.join(", ")}</div>
                    </div>
                    <span className="row">{n.aiDrafted && <AiChip label="AI scribe" />}<span className={`pill ${n.signed ? "ok" : "warn"}`}>{n.signed ? "Signed" : "Draft"}</span></span>
                  </button>
                  {openNote === n.id && (
                    <div style={{ marginTop: 10 }}>
                      {n.sections.map((s) => <div key={s.title} className="note-sec"><h4>{s.title}</h4><p className="small" style={{ whiteSpace: "pre-wrap" }}>{s.body}</p></div>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="stack s16">
            <div className="card">
              <h2>{p.pet ? "Problems" : "Problem list"}</h2>
              <div className="list">{p.problems.map((d) => <div key={d.code} className="row sb"><span>{d.label}</span><span className="pill">{d.code}</span></div>)}</div>
            </div>
            <div className="card">
              <h2>Medications</h2>
              <div className="list">{p.meds.length ? p.meds.map((m) => <div key={m}>{m}</div>) : <div className="muted">None recorded</div>}</div>
            </div>
            <div className="card">
              <h2>Latest vitals</h2>
              <div className="grid g3">{p.vitals.map((v) => <div key={v.label} className="kpi"><span className="l">{v.label}</span><span className="b">{v.value}</span></div>)}</div>
            </div>
          </div>
        </div>
      )}

      {tab === "billing" && (
        <div className="stack s16">
          {claims.length > 0 && (
            <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Claims">
              <div className="ch" style={{ padding: "16px 18px 0" }}><h2>Claims</h2></div>
              <table className="t">
                <thead><tr><th>Claim</th><th>DOS</th><th>Payer</th><th>Codes</th><th>Status</th><th className="right">Billed</th><th className="right">Paid</th></tr></thead>
                <tbody>{claims.map((c) => (
                  <tr key={c.id}><td><Link className="b" href={`/rcm?c=${c.id}`}>{c.id}</Link></td><td>{date(c.dos)}</td><td>{c.payer}</td><td className="small">{c.codes.join(", ")}</td>
                    <td><span className={`pill ${c.status === "paid" ? "ok" : c.status === "denied" ? "bad" : "peri"}`}>{c.status}</span></td><td className="right">{money(c.billed)}</td><td className="right">{money(c.paid)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Payments">
            <div className="ch" style={{ padding: "16px 18px 0" }}><h2>Payments</h2></div>
            <table className="t">
              <thead><tr><th>Date</th><th>For</th><th>Method</th><th className="right">Amount</th></tr></thead>
              <tbody>
                {pays.sort((a, b) => b.at.localeCompare(a.at)).map((x) => <tr key={x.id}><td>{date(x.at)}</td><td>{x.kind}</td><td>{x.method}</td><td className="right">{money(x.amount, true)}</td></tr>)}
                {pays.length === 0 && <tr><td colSpan={4} className="empty">No payments yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="grid g2">
          <div className="card">
            <div className="ch"><h2>Prescriptions</h2><Link className="btn sm" href={`/pharmacy?new=${p.id}`}>New Rx</Link></div>
            <div className="list">
              {rxs.map((r) => <div key={r.id} className="row sb"><div><div className="b">{r.drug}</div><div className="tiny muted">{r.sig} · Qty {r.qty} · {r.refills} refills · {r.pharmacy}</div></div><span className={`pill ${r.status === "draft" ? "warn" : "ok"}`}>{r.status}</span></div>)}
              {rxs.length === 0 && <div className="muted">No prescriptions.</div>}
            </div>
          </div>
          <div className="card">
            <div className="ch"><h2>Dispensary orders</h2><Link className="btn sm" href={`/pharmacy?tab=store&p=${p.id}`}>Recommend</Link></div>
            <div className="list">
              {orders.map((o) => <div key={o.id} className="row sb"><div><div className="b">{o.id} · {money(o.total)}</div><div className="tiny muted">{o.items.map((it) => data.products.find((x) => x.id === it.productId)?.name).join(", ")}{o.autoship ? " · Autoship" : ""}</div></div><span className="pill">{o.status}</span></div>)}
              {orders.length === 0 && <div className="muted">No orders.</div>}
            </div>
          </div>
        </div>
      )}

      {threads.length > 0 && tab === "timeline" && (
        <div className="card">
          <h2>Open conversations</h2>
          <div className="list">{threads.filter((t) => t.status === "open").map((t) => <Link key={t.id} href={`/inbox?t=${t.id}`} className="row sb"><span className="row"><ChannelPill ch={t.messages[t.messages.length - 1].channel} /> {t.subject}</span><span className="tiny muted">{ago(t.messages[t.messages.length - 1].at)}</span></Link>)}</div>
        </div>
      )}
    </div>
  );
}
