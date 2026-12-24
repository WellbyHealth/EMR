"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { recordPayment } from "@/lib/ledger";
import { paymentsLast, processingFee } from "@/lib/metrics";
import { date, money, uid } from "@/lib/format";
import { Kpi, PageHead } from "@/components/ui";

/** What patients pay: copays, balances and memberships. Cash practices see it as Revenue; insured ones as a tab beside Claims. */
export function Payments() {
  const { data, specialty, update, toast } = useStore();
  const now = Date.now();
  const [tab, setTab] = useState<"payments" | "members" | "balances">("payments");
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const pays = useMemo(() => data.payments.filter((p) => p.method !== "Insurance (ERA)").sort((a, b) => b.at.localeCompare(a.at)), [data.payments]);
  const p30 = paymentsLast(data, 30, now).filter((p) => p.method !== "Insurance (ERA)");
  const total30 = p30.reduce((s, p) => s + p.amount, 0);
  const members = data.patients.filter((p) => p.membership);
  const mrr = members.reduce((s, p) => s + Number((p.membership!.match(/\$(\d+)/) || [0, 0])[1]), 0);
  const owed = data.patients.filter((p) => p.balance > 0);
  const chargeable = owed.filter((p) => p.card);
  const superbill = data.specialty === "functional-medicine";

  function textPay(id: string) {
    const p = pt(id);
    update((d) => {
      d.threads.unshift({ id: uid("th"), patientId: id, subject: "Balance due", unread: false, status: "open", assignee: "Billing", priority: "normal", messages: [{ id: uid("m"), dir: "out", channel: "sms", author: "Billing", body: `Hi ${p.firstName}, you have a balance of ${money(p.balance, true)} at ${d.practice}. Pay here: ${shortLink("pay", id, specialty)}`, at: new Date().toISOString() }] });
    });
    toast(`Text-to-pay sent to ${p.pet?.owner ?? p.name} (simulated)`);
  }
  function collectAll() {
    update((d) => {
      d.patients.filter((p) => p.balance > 0 && p.card).forEach((p) => {
        recordPayment(d, { patientId: p.id, amount: p.balance, method: "Card on file", kind: "Balance" });
      });
    });
    toast(`Charged ${chargeable.length} card${chargeable.length === 1 ? "" : "s"} on file (simulated)`);
  }

  return (
    <div className="page">
      <PageHead title="Payments" sub={members.length ? "Card on file, tap to pay, text-to-pay, memberships, and packages, all reconciled to the chart." : "Copays, cards on file, tap to pay and text-to-pay, all reconciled to the chart."}>
        {superbill && <button className="btn" onClick={() => toast("Superbills generated for 12 visits and sent to patient portals (simulated)")}>Generate superbills</button>}
        <button className="btn cta" onClick={collectAll} disabled={!chargeable.length}>Charge cards on file ({chargeable.length})</button>
      </PageHead>
      <div className={`grid ${members.length ? "g4" : "g3"}`} style={{ marginBottom: 16 }}>
        <Kpi label="Collected, 30 days" value={money(total30)} delta={`${p30.length} payments`} up />
        {members.length > 0 && <Kpi label="Membership revenue" value={`${money(mrr)}/mo`} delta={`${members.length} active members`} up />}
        <Kpi label="Outstanding balances" value={money(owed.reduce((s, p) => s + p.balance, 0))} delta={`${owed.length} ${data.kind === "vet" ? "clients" : "patients"}`} />
        <Kpi label="Arrow Payments fee, 30 days" value={money(processingFee(p30))} delta="2.9% + 30¢ per card payment, no separate processor" />
      </div>
      <div className="tabs">
        <button className={tab === "payments" ? "on" : ""} onClick={() => setTab("payments")}>Payments</button>
        {members.length > 0 && <button className={tab === "members" ? "on" : ""} onClick={() => setTab("members")}>{data.kind === "vet" ? "Wellness plans" : "Memberships"} ({members.length})</button>}
        <button className={tab === "balances" ? "on" : ""} onClick={() => setTab("balances")}>Balances ({owed.length})</button>
      </div>
      <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Patient accounts">
        <table className="t resp">
          {tab === "payments" && (<>
            <thead><tr><th>Date</th><th>Who</th><th>For</th><th>Method</th><th className="right">Amount</th></tr></thead>
            <tbody>{pays.slice(0, 40).map((x) => <tr key={x.id}><td>{date(x.at)}</td><td><Link href={`/patients/${x.patientId}`}>{pt(x.patientId).name}</Link></td><td>{x.kind}</td><td>{x.method}</td><td className="right">{money(x.amount, true)}</td></tr>)}</tbody>
          </>)}
          {tab === "members" && (<>
            <thead><tr><th>Member</th><th>Plan</th><th>Since</th><th>Next charge</th><th className="right">Lifetime value</th></tr></thead>
            <tbody>{members.map((p, i) => <tr key={p.id}><td><Link href={`/patients/${p.id}`} className="b">{p.name}</Link></td><td>{p.membership}</td><td>{date(new Date(now - (i + 3) * 41 * 86400000).toISOString(), { month: "short", year: "numeric" })}</td><td>{date(new Date(now + ((i % 27) + 1) * 86400000).toISOString())}</td><td className="right">{money(p.ltv)}</td></tr>)}</tbody>
          </>)}
          {tab === "balances" && (<>
            <thead><tr><th>Who</th><th>Last visit</th><th className="right">Balance</th><th /></tr></thead>
            <tbody>
              {owed.map((p) => <tr key={p.id}><td><Link href={`/patients/${p.id}`} className="b">{p.name}</Link></td><td>{p.lastVisit ? date(p.lastVisit) : "-"}</td><td className="right down b">{money(p.balance, true)}</td><td className="right"><button className="btn sm" onClick={() => textPay(p.id)}>Text-to-pay</button></td></tr>)}
              {owed.length === 0 && <tr><td colSpan={4} className="empty">All balances collected.</td></tr>}
            </tbody>
          </>)}
        </table>
      </div>
    </div>
  );
}
