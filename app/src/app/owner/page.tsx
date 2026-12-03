"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { expensesLast, processingFee } from "@/lib/metrics";
import { money } from "@/lib/format";
import { Kpi, PageHead } from "@/components/ui";

const DAY = 86400000;
// Chart colors come from the ARIYA logo: the tile blue and the sky, lavender and pink of its gradient, each in a deep and a light step.
const PALETTE = ["#3E5BD8", "#9DB8FF", "#8B6FE0", "#C9B6F5", "#D0558F", "#FFB8D2", "#1C2340", "#B9BECD"];

export default function Owner() {
  const { data, ask } = useStore();
  const [range, setRange] = useState<14 | 30>(30);
  const m = useMemo(() => {
    const now = Date.now();
    const inRange = (iso: string) => now - new Date(iso).getTime() < range * DAY && new Date(iso).getTime() <= now;
    const pays = data.payments.filter((p) => inRange(p.at));
    const revenue = pays.reduce((s, p) => s + p.amount, 0);
    const spend = data.spend.filter((x) => inRange(x.at));
    // Bills count when they fall due inside the range. Paid vendor bills without a due date in range are spread evenly.
    const billsPaid = data.bills.filter((b) => b.status !== "needs approval" && inRange(b.due));
    const expenses = expensesLast(data, range, now);
    const cash = data.accounts.reduce((s, a) => s + a.balance, 0);

    // weekly (or half-weekly for 14d) cash in vs out
    const nb = range === 30 ? 5 : 4;
    const span = (range * DAY) / nb;
    const buckets = Array.from({ length: nb }, (_, i) => {
      const start = now - range * DAY + i * span, end = start + span;
      const inn = pays.filter((p) => { const t = new Date(p.at).getTime(); return t >= start && t < end; }).reduce((s, p) => s + p.amount, 0);
      const within = (iso: string) => { const t = new Date(iso).getTime(); return t >= start && t < end; };
      const out = spend.filter((x) => within(x.at)).reduce((s, x) => s + x.amount, 0) + billsPaid.filter((b) => within(b.due)).reduce((s, b) => s + b.amount, 0);
      return { label: new Date(start).toLocaleDateString("en-US", { month: "short", day: "numeric" }), inn, out };
    });

    // forecast: next 30 days of booked visits + memberships − bills due
    const price = (type: string) => data.visitTypes.find((v) => v.name === type)?.price ?? 150;
    const booked = data.appointments.filter((a) => { const t = new Date(a.start).getTime(); return t > now && t < now + 30 * DAY && a.status === "scheduled"; });
    const expectedVisits = booked.reduce((s, a) => s + price(a.type) * (data.kind === "insurance" ? 0.72 : 0.97), 0);
    const mrr = data.patients.filter((p) => p.membership).reduce((s, p) => s + Number((p.membership!.match(/\$(\d+)/) || [0, 0])[1]), 0);
    const billsDue = data.bills.filter((b) => b.status !== "paid" && new Date(b.due).getTime() < now + 30 * DAY).reduce((s, b) => s + b.amount, 0);
    const runRateSpend = spend.reduce((s, x) => s + x.amount, 0) * (30 / range);

    // payer / payment mix
    const mix: Record<string, number> = {};
    if (data.kind === "insurance") {
      pays.forEach((p) => {
        const key = p.method === "Insurance (ERA)" ? (data.claims.find((c) => p.kind.endsWith(c.id))?.payer ?? "Other payers") : "Patient pay";
        mix[key] = (mix[key] ?? 0) + p.amount;
      });
    } else pays.forEach((p) => (mix[p.method === "Membership" ? "Memberships" : p.kind === "Dispensary order" ? "Dispensary" : p.method] = (mix[p.method === "Membership" ? "Memberships" : p.kind === "Dispensary order" ? "Dispensary" : p.method] ?? 0) + p.amount));
    const mixRows = Object.entries(mix).sort((a, b) => b[1] - a[1]);
    const mixTotal = mixRows.reduce((s, [, v]) => s + v, 0) || 1;
    let acc = 0;
    const donut = `conic-gradient(${mixRows.map(([, v], i) => { const a0 = (acc / mixTotal) * 360; acc += v; return `${PALETTE[i % PALETTE.length]} ${a0}deg ${(acc / mixTotal) * 360}deg`; }).join(", ")})`;

    // revenue lines
    const lines: Record<string, number> = { "Visits and copays": 0, Insurance: 0, Memberships: 0, Dispensary: 0 };
    pays.forEach((p) => {
      if (p.method === "Insurance (ERA)") lines.Insurance += p.amount;
      else if (p.method === "Membership") lines.Memberships += p.amount;
      else if (p.kind === "Dispensary order") lines.Dispensary += p.amount;
      else lines["Visits and copays"] += p.amount;
    });

    // collections
    const claims = data.claims;
    const paidClaims = claims.filter((c) => c.status === "paid");
    const collRate = paidClaims.length ? paidClaims.reduce((s, c) => s + c.paid + c.patientResp, 0) / Math.max(1, paidClaims.reduce((s, c) => s + c.allowed, 0)) : 1;
    const daysAR = paidClaims.length ? paidClaims.reduce((s, c) => s + (new Date(c.history[c.history.length - 1].at).getTime() - new Date(c.dos).getTime()) / DAY, 0) / paidClaims.length : 0;
    const openClaims = claims.filter((c) => c.status !== "paid");
    const aging = [["0–15 days", 0, 15], ["16–30 days", 16, 30], ["31+ days", 31, 999]].map(([l, a, b]) => ({ l: l as string, v: openClaims.filter((c) => { const d = (now - new Date(c.dos).getTime()) / DAY; return d >= (a as number) && d <= (b as number) + 0.99; }).reduce((s, c) => s + c.billed, 0) }));
    const patientAR = data.patients.reduce((s, p) => s + p.balance, 0);

    // providers
    const prov = data.providers.map((p) => {
      const done = data.appointments.filter((a) => a.providerId === p.id && a.status === "done" && inRange(a.start));
      const rev = done.reduce((s, a) => s + price(a.type), 0);
      return { ...p, visits: done.length, rev, per: done.length ? rev / done.length : 0 };
    });
    const provMax = Math.max(1, ...prov.map((p) => p.rev));

    const fee = processingFee(pays);
    const aiNotes = data.patients.reduce((s, p) => s + p.notes.filter((n) => n.aiDrafted).length, 0);
    const aiBooked = data.appointments.filter((a) => (a.source.startsWith("ARIYA") || a.source === "Partner AI assistant") && inRange(a.start)).length;
    return { revenue, expenses, cash, buckets, expectedVisits, mrr, billsDue, runRateSpend, booked: booked.length, mixRows, mixTotal, donut, lines, collRate, daysAR, aging, patientAR, prov, provMax, fee, aiNotes, aiBooked };
  }, [data, range]);

  const bmax = Math.max(1, ...m.buckets.flatMap((b) => [b.inn, b.out]));
  const projected = m.cash + m.expectedVisits + m.mrr - m.billsDue - m.runRateSpend;
  const lmax = Math.max(1, ...Object.values(m.lines));

  return (
    <div className="page stack s16">
      <PageHead title="Owner view" sub="Cash, collections, and payer mix across every part of the practice, in one place.">
        <div className="seg">
          <button className={range === 14 ? "on" : ""} onClick={() => setRange(14)}>14 days</button>
          <button className={range === 30 ? "on" : ""} onClick={() => setRange(30)}>30 days</button>
        </div>
        <button className="btn peri" onClick={() => ask(`I'm the owner. In 5 bullets, how is the business doing over the last ${range} days: revenue, collections, payer mix, cash, and the one thing I should change?`)}>✦ Explain my numbers</button>
      </PageHead>

      <div className="grid g4">
        <Kpi label={`Revenue, ${range} days`} value={money(m.revenue)} delta={`${money(m.revenue / range)} per day`} up />
        <Kpi label={`Expenses, ${range} days`} value={money(m.expenses)} delta="Payroll, bills, and card spend" />
        <Kpi label="Net" value={money(m.revenue - m.expenses)} delta={`${Math.round(((m.revenue - m.expenses) / Math.max(1, m.revenue)) * 100)}% margin`} up={m.revenue > m.expenses} />
        <Kpi label="Cash on hand" value={money(m.cash)} delta={`Projected ${money(projected)} in 30 days`} up={projected > m.cash} />
      </div>

      <div className="split">
        <div className="card">
          <div className="ch"><h2>Cash flow</h2><span className="row tiny"><i className="lg" style={{ background: "var(--peri)" }} />In <i className="lg" style={{ background: "var(--sand)", marginLeft: 8 }} />Out</span></div>
          <div className="cf">
            {m.buckets.map((b) => (
              <div key={b.label} className="cfc" title={`${b.label}: in ${money(b.inn)}, out ${money(b.out)}`}>
                <div className="cfb">
                  <i style={{ height: `${(b.inn / bmax) * 100}%`, background: "var(--peri)" }} />
                  <i style={{ height: `${(b.out / bmax) * 100}%`, background: "var(--sand)" }} />
                </div>
                <span className="tiny muted">{b.label}</span>
              </div>
            ))}
          </div>
          <div className="hr" />
          <h4 style={{ marginBottom: 8 }}>Next 30 days</h4>
          <div className="list small">
            <div className="row sb"><span className="muted">{m.booked} booked visits, expected collections</span><span className="up b">+{money(m.expectedVisits)}</span></div>
            {m.mrr > 0 && <div className="row sb"><span className="muted">Membership renewals</span><span className="up b">+{money(m.mrr)}</span></div>}
            <div className="row sb"><span className="muted">Bills due</span><span className="down b">−{money(m.billsDue)}</span></div>
            <div className="row sb"><span className="muted">Card spend at current pace</span><span className="down b">−{money(m.runRateSpend)}</span></div>
            <div className="row sb"><span className="b">Projected cash</span><span className="b">{money(projected)}</span></div>
          </div>
        </div>

        <div className="card">
          <div className="ch"><h2>{data.kind === "insurance" ? "Payer mix" : "How patients pay"}</h2><span className="tiny muted">{money(m.mixTotal)} collected</span></div>
          <div className="mix">
            <div className="donut" style={{ background: m.donut }}><span>{m.mixRows.length}<small>sources</small></span></div>
            <div className="list small grow">
              {m.mixRows.map(([k, v], i) => (
                <div key={k} className="row sb"><span className="row"><i className="lg" style={{ background: PALETTE[i % PALETTE.length] }} />{k}</span><span>{Math.round((v / m.mixTotal) * 100)}% · {money(v)}</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid g3">
        <div className="card">
          <h2>Collections</h2>
          <div className="list small">
            {data.kind === "insurance" && <div className="row sb"><span className="muted">Collection rate (of allowed)</span><span className="b">{Math.round(m.collRate * 100)}%</span></div>}
            {data.kind === "insurance" && <div className="row sb"><span className="muted">Days to payment</span><span className="b">{m.daysAR.toFixed(1)} days</span></div>}
            <div className="row sb"><span className="muted">Patient balances owed</span><Link href="/rcm" className="b">{money(m.patientAR)}</Link></div>
            {data.kind === "insurance" && m.aging.map((a) => <div key={a.l} className="row sb"><span className="muted">Open claims, {a.l}</span><span>{money(a.v)}</span></div>)}
          </div>
        </div>
        <div className="card">
          <h2>Revenue by line</h2>
          <div className="stack">
            {Object.entries(m.lines).filter(([, v]) => v > 0).map(([k, v]) => (
              <div key={k}>
                <div className="row sb small"><span>{k}</span><span className="b">{money(v)}</span></div>
                <div className="bar"><i style={{ width: `${(v / lmax) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>What ARIYA costs and saves</h2>
          <div className="list small">
            <div className="row sb"><span className="muted">Payment fees ({range} days)</span><span className="b">{money(m.fee)}</span></div>
            <div className="row sb"><span className="muted">Visits booked by AI agents</span><span className="b">{m.aiBooked}</span></div>
            <div className="row sb"><span className="muted">Notes drafted by AI scribe</span><span className="b">{m.aiNotes} (~{Math.round((m.aiNotes * 11) / 60)} hrs)</span></div>
            <div className="row sb"><span className="muted">Separate tools replaced</span><span className="b">EMR, RCM, CRM, phones, eRx, AP</span></div>
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>Fees are 2.9% + 30¢ on patient card payments, with no separate processor or software subscriptions.</p>
        </div>
      </div>

      <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Providers">
        <div className="ch" style={{ padding: "16px 18px 4px" }}><h2>Providers, {range} days</h2></div>
        <table className="t resp">
          <thead><tr><th>Provider</th><th className="right">Visits</th><th className="right">Revenue</th><th className="right">Per visit</th><th style={{ width: "34%" }} /></tr></thead>
          <tbody>
            {m.prov.map((p) => (
              <tr key={p.id}>
                <td><div className="b">{p.name}</div><div className="tiny muted">{p.role}</div></td>
                <td className="right">{p.visits}</td>
                <td className="right">{money(p.rev)}</td>
                <td className="right">{money(p.per)}</td>
                <td><div className="bar"><i style={{ width: `${(p.rev / m.provMax) * 100}%`, background: p.color }} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
