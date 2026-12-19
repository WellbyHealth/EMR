"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { apptLocation } from "@/lib/extras";
import { expensesLast, processingFee } from "@/lib/metrics";
import { finProvider, payrollConnection, pnl } from "@/lib/finconnect";
import { CostMix, PnLCard } from "@/components/FinConnect";
import { OwnerPayouts } from "@/components/Payouts";
import { money } from "@/lib/format";
import { ClinicianAvatar, Kpi, PageHead } from "@/components/ui";
import { BarList, Columns, LineChart, StackBar, Waterfall } from "@/components/charts";

const DAY = 86400000;

export default function Owner() {
  const { data, ask, site, setSite } = useStore();
  const [range, setRange] = useState<14 | 30>(30);
  const [q, setQ] = useState<"profit" | "cash" | "sources" | "owed" | "sites" | "arrow">("profit");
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

    // daily collections, smoothed over 7 days, against the period average
    const daily = Array.from({ length: range }, (_, i) => {
      const start = now - (range - i) * DAY, end = start + DAY;
      return { t: start, v: pays.filter((p) => { const t = new Date(p.at).getTime(); return t >= start && t < end; }).reduce((s, p) => s + p.amount, 0) };
    });
    const trend = daily.map((d, i) => { const w = daily.slice(Math.max(0, i - 6), i + 1); return { label: new Date(d.t).toLocaleDateString("en-US", { month: "short", day: "numeric" }), v: w.reduce((s, x) => s + x.v, 0) / w.length }; });
    const avgDay = daily.reduce((s, d) => s + d.v, 0) / Math.max(1, daily.length);

    // forecast: next 30 days of booked visits + memberships − bills due
    const price = (type: string) => data.visitTypes.find((v) => v.name === type)?.price ?? 150;
    const booked = data.appointments.filter((a) => { const t = new Date(a.start).getTime(); return t > now && t < now + 30 * DAY && a.status === "scheduled"; });
    const expectedVisits = booked.reduce((s, a) => s + price(a.type) * (data.kind === "insurance" ? 0.72 : 0.97), 0);
    const mrr = data.patients.filter((p) => p.membership).reduce((s, p) => s + Number((p.membership!.match(/\$(\d+)/) || [0, 0])[1]), 0);
    const dueSoon = data.bills.filter((b) => b.status !== "paid" && new Date(b.due).getTime() < now + 30 * DAY);
    const payrollDue = dueSoon.filter((b) => b.category === "Payroll").reduce((s, b) => s + b.amount, 0);
    const billsDue = dueSoon.reduce((s, b) => s + b.amount, 0) - payrollDue;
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

    // locations: the same numbers per site, side by side
    const locs = (data.locations ?? []).map((l) => {
      const at = data.appointments.filter((a) => apptLocation(data, a.providerId) === l.id);
      const done = at.filter((a) => a.status === "done" && inRange(a.start));
      const noShow = at.filter((a) => a.status === "no-show" && inRange(a.start)).length;
      const next7 = at.filter((a) => { const t = new Date(a.start).getTime(); return a.status === "scheduled" && t > now && t < now + 7 * DAY; }).length;
      const rev = done.reduce((s, a) => s + price(a.type), 0);
      return { ...l, clinicians: data.providers.filter((p) => p.locationId === l.id).length, visits: done.length, rev, noShowRate: done.length + noShow ? noShow / (done.length + noShow) : 0, next7 };
    });
    const locMax = Math.max(1, ...locs.map((l) => l.rev));

    const fee = processingFee(pays);
    const aiNotes = data.patients.reduce((s, p) => s + p.notes.filter((n) => n.aiDrafted).length, 0);
    const aiBooked = data.appointments.filter((a) => (a.source.startsWith("Arrow") || a.source === "Partner AI assistant") && inRange(a.start)).length;
    return { revenue, expenses, cash, buckets, trend, avgDay, expectedVisits, mrr, billsDue, payrollDue, runRateSpend, booked: booked.length, mixRows, mixTotal, lines, collRate, daysAR, aging, patientAR, prov, provMax, fee, aiNotes, aiBooked, locs, locMax };
  }, [data, range]);

  const projected = m.cash + m.expectedVisits + m.mrr - m.billsDue - m.payrollDue - m.runRateSpend;
  const net = m.revenue - m.expenses;
  const pl = pnl(data, range);
  const payProv = payrollConnection(data) ? finProvider(payrollConnection(data)!.provider).name : "";
  const margin = Math.round((net / Math.max(1, m.revenue)) * 100);
  // One question at a time keeps the page short; the tabs carry the rest.
  const QS = [["profit", "Profit"], ["cash", "Cash"], ["sources", "Where money comes from"], ["owed", "Who owes us"], ["sites", m.locs.length > 1 ? "Locations and providers" : "Providers"], ["arrow", "Arrow"]] as const;

  return (
    <div className="page stack s16">
      <PageHead title="Owner view" sub="How the practice is doing, one question at a time.">
        <div className="seg" aria-label="Period">
          <button className={range === 14 ? "on" : ""} aria-pressed={range === 14} onClick={() => setRange(14)}>14 days</button>
          <button className={range === 30 ? "on" : ""} aria-pressed={range === 30} onClick={() => setRange(30)}>30 days</button>
        </div>
        <button className="btn peri" onClick={() => ask(`I'm the owner. In 5 bullets, how is the business doing over the last ${range} days: revenue, collections, payer mix, cash, and the one thing I should change?`)}>Explain my numbers</button>
      </PageHead>

      <div className="seg" role="tablist" aria-label="Question">
        {QS.map(([k, l]) => <button key={k} role="tab" className={q === k ? "on" : ""} aria-selected={q === k} onClick={() => setQ(k)}>{l}</button>)}
      </div>

      {q === "profit" && <>
      <h2 className="q-h">Are we profitable?<small>Last {range} days.</small></h2>
      <div className="grid g3">
        <Kpi label="Revenue" value={money(m.revenue)} delta={`${money(m.revenue / range)} per day`} up />
        <Kpi label="Net" value={money(net)} delta={`${margin}% margin`} up={net > 0} />
        <Kpi label="Cash on hand" value={money(m.cash)} delta={`${data.accounts.length} accounts${data.accounts.some((a) => a.source === "plaid") ? ", live from Plaid" : ""}`} />
      </div>
      <div className="card">
        <div className="ch"><h2>Collections per day</h2><span className="tiny muted">7-day average, last {range} days</span></div>
        <LineChart label={`Collections per day, 7-day average, last ${range} days`} name="Collected per day" compare={{ name: `${range}-day average`, values: m.trend.map(() => m.avgDay) }} data={m.trend} fmt={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : money(v))} height={240} />
      </div>
      <div className="card">
        <div className="ch"><h2>Money in and out</h2><span className="tiny muted">Net {money(net)} · {range === 30 ? "6-day" : "3.5-day"} periods</span></div>
        <Columns label="Cash in and out by period" series={[{ name: "In", color: "var(--ariya-blue)" }, { name: "Out", color: "var(--ariya-pastel-peach)" }]} data={m.buckets.map((b) => ({ label: b.label, values: [b.inn, b.out] }))} height={190} />
        <div className="cols-x net-row">{m.buckets.map((b) => <span key={b.label} className={b.inn - b.out >= 0 ? "up" : "down"}>{b.inn - b.out >= 0 ? "+" : "−"}{Math.abs(b.inn - b.out) >= 10000 ? `$${(Math.abs(b.inn - b.out) / 1000).toFixed(1)}k` : money(Math.abs(b.inn - b.out))}</span>)}</div>
      </div>

      <div className="grid g2">
        <PnLCard days={range} />
        <div className="card">
          <div className="ch"><h2>Where the money goes</h2><Link href="/finance" className="btn sm">Finance</Link></div>
          <CostMix days={range} />
        </div>
      </div>
      </>}
      {q === "cash" && <>
      {data.payouts && <><h2 className="q-h">What do we owe our surgeons?<small>From what was collected on their cases, under their contracts.</small></h2><OwnerPayouts /></>}

      <h2 className="q-h">Will we have cash next month?<small>Today&apos;s cash, plus what is booked, minus what is due.</small></h2>
      <div className="card">
        <Waterfall start={{ label: "Cash today", value: m.cash }} endLabel="In 30 days" steps={[
          { label: `${m.booked} booked visits`, value: m.expectedVisits },
          ...(m.mrr > 0 ? [{ label: "Membership renewals", value: m.mrr }] : []),
          ...(m.payrollDue > 0 ? [{ label: `Payroll${payProv ? ` (${payProv})` : ""}`, value: -m.payrollDue }] : []),
          { label: "Bills due", value: -m.billsDue },
          { label: "Card spend at current pace", value: -m.runRateSpend },
        ]} />
      </div>
      </>}
      {q === "sources" && <>
      <h2 className="q-h">Where does the money come from?</h2>
      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>{data.kind === "insurance" ? "Payer mix" : "How patients pay"}</h2><span className="tiny muted">{money(m.mixTotal)} collected</span></div>
          <BarList share rows={(() => {
            // Small sources fold into one row, so the chart shows what matters.
            const big = m.mixRows.filter(([, v]) => v / m.mixTotal >= 0.02).slice(0, 5);
            const rest = m.mixRows.filter((r) => !big.includes(r));
            const restSum = rest.reduce((s2, [, v]) => s2 + v, 0);
            return [...big.map(([k, v]) => ({ label: k, value: v })), ...(restSum > 0 ? [{ label: `${rest.length} more`, note: rest.map(([k]) => k).slice(0, 3).join(", ") + (rest.length > 3 ? "…" : ""), value: restSum }] : [])];
          })()} />
        </div>
        <div className="card">
          <div className="ch"><h2>Revenue by line</h2></div>
          <BarList share rows={Object.entries(m.lines).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v }))} />
        </div>
      </div>
      </>}
      {q === "owed" && <>
      <h2 className="q-h">Who still owes us?</h2>
      <div className="grid g2">
        {data.kind === "insurance" && (
          <div className="card">
            <div className="ch"><h2>Open claims by age</h2><Link href="/rcm" className="btn sm">Billing</Link></div>
            <StackBar label="Open claims by age" parts={m.aging.map((a, i) => ({ label: a.l, value: a.v, color: ["var(--ariya-blue)", "var(--ariya-pastel-butter)", "var(--ariya-pastel-peach)"][i] }))} />
            <div className="list small" style={{ marginTop: 12 }}>
              <div className="row sb"><span className="muted">Collection rate (of allowed)</span><span className="b">{Math.round(m.collRate * 100)}%</span></div>
              <div className="row sb"><span className="muted">Days to payment</span><span className="b">{m.daysAR.toFixed(1)} days</span></div>
            </div>
          </div>
        )}
        <div className="card">
          <div className="ch"><h2>Patient balances</h2><Link href="/rcm" className="btn sm">Collect</Link></div>
          <div className="kpi"><span className="v">{money(m.patientAR)}</span><span className="l">owed by {data.patients.filter((p) => p.balance > 0).length} {data.kind === "vet" ? "clients" : "patients"}</span></div>
          <div style={{ marginTop: 12 }}>
            <BarList rows={data.patients.filter((p) => p.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 4).map((p) => ({ label: p.pet ? p.pet.owner : p.name, value: p.balance, color: "var(--ariya-pastel-peach)" }))} />
          </div>
        </div>
      </div>
      </>}
      {q === "sites" && <>
      {m.locs.length > 1 && (
        <>
          <h2 className="q-h">How is each location doing?<small>Every site on one record. Last {range} days.</small></h2>
          <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Locations">
            <table className="t resp">
              <thead><tr><th>Location</th><th className="right">Clinicians</th><th className="right">Visits</th><th className="right">Revenue</th><th className="right">No-show rate</th><th className="right">Booked, next 7 days</th><th style={{ width: "22%" }}><span className="sr">Share</span></th></tr></thead>
              <tbody>
                {m.locs.map((l) => (
                  <tr key={l.id} aria-current={site === l.id ? "true" : undefined}>
                    <td><button className="link-btn b" onClick={() => setSite(site === l.id ? "all" : l.id)} aria-pressed={site === l.id} title={site === l.id ? "Show all locations" : `Show only ${l.name}`}>{l.name}</button><div className="tiny muted">{l.city}</div></td>
                    <td className="right">{l.clinicians}</td>
                    <td className="right">{l.visits}</td>
                    <td className="right">{money(l.rev)}</td>
                    <td className="right">{Math.round(l.noShowRate * 100)}%</td>
                    <td className="right">{l.next7}</td>
                    <td><div className="bl-track"><i style={{ display: "block", height: "100%", width: `${(l.rev / m.locMax) * 100}%`, background: "var(--peri, #0E1A2F)" }} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2 className="q-h">How is each provider doing?{site !== "all" && <small>{data.locations?.find((l) => l.id === site)?.name}</small>}</h2>
      <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Providers">
        <table className="t resp">
          <thead><tr><th>Provider</th><th className="right">Visits</th><th className="right">Revenue</th><th className="right">Per visit</th><th style={{ width: "34%" }}><span className="sr">Share</span></th></tr></thead>
          <tbody>
            {m.prov.filter((p) => site === "all" || p.locationId === site).map((p) => (
              <tr key={p.id}>
                <td><div className="row" style={{ gap: 10, flexWrap: "nowrap" }}><ClinicianAvatar name={p.name} color={p.color} /><div><div className="b">{p.name}</div><div className="tiny muted">{p.role}</div></div></div></td>
                <td className="right">{p.visits}</td>
                <td className="right">{money(p.rev)}</td>
                <td className="right">{money(p.per)}</td>
                <td><div className="bl-track"><i style={{ display: "block", height: "100%", width: `${(p.rev / m.provMax) * 100}%`, background: p.color }} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>}
      {q === "arrow" && <>
      <h2 className="q-h">What does Arrow cost and save?</h2>
      <div className="grid g3">
        <Kpi label={`Payment fees, ${range} days`} value={money(m.fee)} delta="2.9% + 30¢ per card payment" />
        <Kpi label="Visits booked by AI agents" value={String(m.aiBooked)} delta={`Last ${range} days`} up />
        <Kpi label="Notes drafted by AI scribe" value={String(m.aiNotes)} delta={`~${Math.round((m.aiNotes * 11) / 60)} provider hours saved`} up />
      </div>
      </>}
    </div>
  );
}
