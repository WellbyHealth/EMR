"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { money, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Campaign, Channel, Patient, PracticeData } from "@/lib/types";
import { BarList } from "@/components/charts";
import { Avatar, Drawer, Kpi, LiveTag, PageHead, channelLabel, label } from "@/components/ui";

interface Segment { key: string; name: string; goal: string; members: (d: PracticeData) => Patient[] }

const SEGMENTS: Segment[] = [
  { key: "lapsed", name: "Lapsed: no visit in 6+ months", goal: "Win back", members: (d) => d.patients.filter((p) => p.status === "lapsed") },
  { key: "no-next", name: "Active, nothing booked", goal: "Book next visit", members: (d) => d.patients.filter((p) => p.status === "active" && !d.appointments.some((a) => a.patientId === p.id && new Date(a.start).getTime() > Date.now() && a.status === "scheduled")) },
  { key: "new", name: "New, first visit not yet done", goal: "Welcome and prepare", members: (d) => d.patients.filter((p) => p.status === "new") },
  { key: "vip", name: "Top lifetime value", goal: "Thank and retain", members: (d) => [...d.patients].sort((a, b) => b.ltv - a.ltv).slice(0, 8) },
  { key: "members", name: "Members", goal: "Use member benefits", members: (d) => d.patients.filter((p) => p.membership) },
  { key: "balance", name: "Has open balance", goal: "Collect balances", members: (d) => d.patients.filter((p) => p.balance > 0) },
];

export default function Crm() {
  const { data, update, toast } = useStore();
  const [open, setOpen] = useState<Campaign | "new" | null>(null);
  const lapsed = data.patients.filter((p) => p.status === "lapsed");
  const avgVisit = data.visitTypes.reduce((s, v) => s + v.price, 0) / data.visitTypes.length;
  const sent = data.campaigns.filter((c) => c.stats);
  const booked = sent.reduce((s, c) => s + (c.stats?.booked ?? 0), 0);
  const rev = sent.reduce((s, c) => s + (c.stats?.revenue ?? 0), 0);

  return (
    <div className="page stack s16">
      <PageHead title="Growth and marketing" sub="Find patients who should come back, reach them on the right channel, and see what it earned. Consent and opt-outs are enforced automatically.">
        <button className="btn cta" onClick={() => setOpen("new")}>New campaign</button>
      </PageHead>
      <div className="grid g4">
        <Kpi label="Lapsed patients" value={String(lapsed.length)} delta={`~${money(lapsed.length * avgVisit)} in visits to win back`} />
        <Kpi label="Booked from campaigns" value={String(booked)} delta="Last 30 days" up />
        <Kpi label="Campaign revenue" value={money(rev)} delta="Attributed to booked visits" up />
        <Kpi label="Marketing consent" value={`${Math.round((data.patients.filter((p) => p.consentMarketing).length / data.patients.length) * 100)}%`} delta="Others are excluded automatically" />
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Campaign funnel</h2><span className="tiny muted">All sent campaigns</span></div>
          {(() => {
            const t = sent.reduce((a, c) => ({ aud: a.aud + c.audience, del: a.del + (c.stats?.delivered ?? 0), op: a.op + (c.stats?.opened ?? 0), bk: a.bk + (c.stats?.booked ?? 0) }), { aud: 0, del: 0, op: 0, bk: 0 });
            const pct = (n: number) => (t.aud ? `${Math.round((n / t.aud) * 100)}% of audience` : "");
            return <BarList fmt={(v) => v.toLocaleString("en-US")} max={Math.max(1, t.aud)} rows={[
              { label: "Reached", value: t.aud, color: "var(--ariya-pastel-blue)" },
              { label: "Delivered", value: t.del, note: pct(t.del), color: "var(--ariya-pastel-blue)" },
              { label: "Opened", value: t.op, note: pct(t.op), color: "var(--ariya-pastel-lavender)" },
              { label: "Booked a visit", value: t.bk, note: pct(t.bk), color: "var(--ariya-blue)" },
            ]} />;
          })()}
        </div>
        <div className="card">
          <div className="ch"><h2>Where bookings come from</h2><span className="tiny muted">Past and next 14 days</span></div>
          <BarList share fmt={(v) => String(v)} rows={(() => {
            const m: Record<string, number> = {};
            data.appointments.filter((a) => Math.abs(new Date(a.start).getTime() - Date.now()) < 14 * 86400000 && a.status !== "cancelled").forEach((a) => (m[a.source] = (m[a.source] ?? 0) + 1));
            return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v, color: k.startsWith("Arrow") || k.startsWith("Partner") ? "var(--ariya-blue)" : "var(--ariya-pastel-blue)" }));
          })()} />
          <p className="tiny muted" style={{ marginTop: 10 }}>Dark bars are bookings made by AI agents.</p>
        </div>
      </div>

      <div className="split">
        <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Campaigns">
          <div className="ch" style={{ padding: "16px 18px 4px" }}><h2>Campaigns</h2></div>
          <table className="t resp">
            <thead><tr><th>Campaign</th><th>Channels</th><th>Audience</th><th>Status</th><th className="right">Booked</th><th className="right">Revenue</th></tr></thead>
            <tbody>
              {data.campaigns.map((c) => (
                <tr key={c.id} className="click" onClick={() => setOpen(c)}>
                  <td><div className="b">{c.name}</div><div className="tiny muted">{c.goal}</div></td>
                  <td>{c.channels.map(channelLabel).join(" + ")}</td>
                  <td>{c.audience}</td>
                  <td><span className={`pill ${c.status === "sent" ? "ok" : c.status === "scheduled" ? "peri" : ""}`}>{label(c.status)}</span></td>
                  <td className="right">{c.stats?.booked ?? "-"}</td>
                  <td className="right">{c.stats ? money(c.stats.revenue) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>Smart segments</h2>
          <p className="muted small" style={{ marginBottom: 8 }}>Built from the chart, schedule, and payments. Always up to date.</p>
          <div className="list">
            {SEGMENTS.filter((s) => s.key !== "members" || data.patients.some((p) => p.membership)).map((s) => {
              const n = s.members(data).length;
              return (
                <div key={s.key} className="row sb">
                  <div><div className="b small">{s.name}</div><div className="tiny muted">{n} {data.kind === "vet" ? "pets" : "people"}</div></div>
                  <button className="btn sm" disabled={!n} onClick={() => setOpen({ id: "", name: s.name, goal: s.goal, segment: s.key, audience: n, channels: ["sms", "email"], status: "draft", message: "" })}>Reach out</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {open && <CampaignDrawer init={open === "new" ? null : open} onClose={() => setOpen(null)} onSave={(c) => {
        update((d) => {
          const i = d.campaigns.findIndex((x) => x.id === c.id);
          if (i >= 0) d.campaigns[i] = c; else d.campaigns.unshift(c);
          if (c.status === "sent") d.activity.unshift({ at: new Date().toISOString(), text: `Campaign "${c.name}" sent to ${c.audience}`, module: "CRM" });
        });
        toast(c.status === "sent" ? `Sent to ${c.audience} (simulated, nothing left the app)` : "Campaign saved");
        setOpen(null);
      }} />}
    </div>
  );
}

function CampaignDrawer({ init, onClose, onSave }: { init: Campaign | null; onClose: () => void; onSave: (c: Campaign) => void }) {
  const { data, specialty } = useStore();
  const segKey = init && SEGMENTS.find((s) => s.key === init.segment) ? init.segment : "lapsed";
  const [seg, setSeg] = useState(segKey);
  const segment = SEGMENTS.find((s) => s.key === seg)!;
  const [name, setName] = useState(init?.name ?? segment.name);
  const [goal, setGoal] = useState(init?.goal ?? segment.goal);
  const [channels, setChannels] = useState<Channel[]>(init?.channels ?? ["sms", "email"]);
  const [message, setMessage] = useState(init?.message ?? "");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const isSaved = !!init?.id;
  const readOnly = init?.status === "sent";

  const members = useMemo(() => (readOnly ? [] : segment.members(data)), [readOnly, segment, data]);
  const consented = members.filter((p) => p.consentMarketing);
  const audience = readOnly ? init?.audience ?? 0 : consented.length;

  async function write() {
    setBusy(true);
    const res = await callAi({ mode: "campaign", practice: data.practice, segment: segment.name, goal, kind: data.kind });
    setLive(res.live);
    setMessage(res.text ?? "");
    setBusy(false);
  }
  const sample = consented[0] ?? members[0];
  const preview = message.replace(/\{first\}/g, sample ? (sample.pet ? sample.pet.owner.split(" ")[0] : sample.firstName) : "Alex").replace(/\{pet\}/g, sample?.pet ? sample.name.split(" ")[0] : "your pet").replace(/\{link\}/g, shortLink("book", sample?.id ?? "p1", specialty));
  const checks = [
    { ok: /stop/i.test(message), t: "Includes opt-out (Reply STOP)" },
    { ok: message.length > 0 && message.length <= 320, t: "Fits in 2 SMS segments" },
    { ok: !/diabet|cancer|hiv|pregnan|depress|anxiety|std|psych/i.test(message), t: "No sensitive health details" },
    { ok: true, t: `${members.length - consented.length} without consent excluded` },
  ];

  const save = (status: Campaign["status"]) => onSave({
    id: init?.id || uid("cmp"), name, goal, segment: seg, audience, channels, message, status,
    stats: status === "sent" ? { delivered: audience, opened: Math.round(audience * 0.68), booked: Math.max(1, Math.round(audience * 0.17)), revenue: Math.round(Math.max(1, Math.round(audience * 0.17)) * data.visitTypes[0].price) } : init?.stats,
  });

  return (
    <Drawer title={isSaved ? name : "New campaign"} onClose={onClose} footer={!readOnly && (
      <div className="row sb"><button className="btn" onClick={() => save("draft")}>Save draft</button><div className="row"><button className="btn" onClick={() => save("scheduled")} disabled={!message}>Schedule</button><button className="btn cta" onClick={() => save("sent")} disabled={!message || !audience}>Send now</button></div></div>
    )}>
      <div className="stack s16">
        {readOnly && init?.stats && (
          <div className="grid g2">
            <Kpi label="Delivered" value={String(init.stats.delivered)} /><Kpi label="Opened" value={String(init.stats.opened)} />
            <Kpi label="Booked" value={String(init.stats.booked)} up /><Kpi label="Revenue" value={money(init.stats.revenue)} up />
          </div>
        )}
        <label className="field"><span>Name</span><input className="in" value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} /></label>
        <label className="field"><span>Audience</span>
          <select className="in" value={seg} onChange={(e) => { setSeg(e.target.value); const s = SEGMENTS.find((x) => x.key === e.target.value)!; if (!isSaved) { setName(s.name); setGoal(s.goal); } }} disabled={readOnly}>
            {SEGMENTS.map((s) => <option key={s.key} value={s.key}>{s.name} ({s.members(data).length})</option>)}
          </select>
        </label>
        <label className="field"><span>Goal</span><input className="in" value={goal} onChange={(e) => setGoal(e.target.value)} disabled={readOnly} /></label>
        <div className="field"><span>Channels</span>
          <div className="row">{(["sms", "whatsapp", "email", "portal"] as Channel[]).map((c) => <label key={c} className="row small"><input type="checkbox" disabled={readOnly} checked={channels.includes(c)} onChange={() => setChannels((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} /> {channelLabel(c)}</label>)}</div>
        </div>
        <div className="field">
          <span className="row sb">Message <span className="row"><LiveTag live={live} />{!readOnly && <button className="btn sm peri" onClick={write} disabled={busy}>{busy ? <span className="dots">Writing</span> : "Write with AI"}</button>}</span></span>
          <textarea className="in" value={message} onChange={(e) => setMessage(e.target.value)} disabled={readOnly} placeholder="Hi {first}, …  Use {first}, {pet}, and {link}." />
        </div>
        {message && (
          <>
            <div><h4 style={{ marginBottom: 6 }}>Preview</h4><div className="bubble" style={{ background: "var(--peri3)" }}>{preview}</div></div>
            <div><h4 style={{ marginBottom: 6 }}>Compliance checks</h4>{checks.map((c) => <div key={c.t} className="small row"><span className={c.ok ? "up" : "down"}>{c.ok ? "✓" : "✕"}</span> {c.t}</div>)}</div>
          </>
        )}
        {members.length > 0 && (
          <div><h4 style={{ marginBottom: 6 }}>Recipients ({audience})</h4>
            <div className="list">{consented.slice(0, 8).map((p) => <Link key={p.id} href={`/patients/${p.id}`} className="row small"><Avatar name={p.name} patient={p} /> {p.name}</Link>)}</div>
            {consented.length > 8 && <div className="tiny muted">+{consented.length - 8} more</div>}
          </div>
        )}
      </div>
    </Drawer>
  );
}
