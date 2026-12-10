"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { computeAll, monthKey, monthLabel, stmt, type Statement } from "@/lib/payouts";
import { money } from "@/lib/format";
import { BarList } from "./charts";

export function usePayouts() {
  const { data } = useStore();
  return useMemo(() => (data.payouts ? computeAll(data.payouts, data.providers) : new Map<string, Statement>()), [data.payouts, data.providers]);
}

/** Owner view: what the surgeons are paid, against what came in, and what's waiting to close. */
export function OwnerPayouts() {
  const { data } = useStore();
  const all = usePayouts();
  const book = data.payouts;
  if (!book) return null;
  const done = book.periods.filter((p) => p.status === "closed" || p.status === "review");
  const last = done[done.length - 1];
  const open = book.periods.find((p) => p.status === "open");
  const prev = done[done.length - 2];
  const tot = (k: string | undefined, f: (s: Statement) => number) => (k ? data.providers.reduce((s, p) => s + (stmt(all, p.id, k) ? f(stmt(all, p.id, k)!) : 0), 0) : 0);
  const pay = tot(last?.key, (s) => s.payout), coll = book.payments.filter((p) => last && monthKey(p.at) === last.key).reduce((s, p) => s + p.amount, 0);
  const prevPay = tot(prev?.key, (s) => s.payout);
  const recent = done.slice(-3).map((p) => p.key);
  const rows = data.providers.map((p) => ({ label: p.name, value: recent.reduce((s, k) => s + (stmt(all, p.id, k)?.payout ?? 0), 0), note: book.contracts.find((c) => c.surgeonId === p.id)?.kind.split(",")[0] }));
  const idrOpen = book.cases.filter((c) => c.idr && (c.idr.status === "filed" || c.idr.status === "negotiation"));
  const idrBilled = idrOpen.reduce((s, c) => s + c.lines.reduce((a, l) => a + l.billed, 0), 0);
  return (
    <div className="card">
      <div className="ch"><h2>Physician payouts</h2><Link href="/payouts" className="btn sm">Payouts</Link></div>
      <div className="grid g3" style={{ marginBottom: 12 }}>
        <div><div className="tiny muted">{last ? monthLabel(last.key) : ""}{last?.status === "review" ? ", waiting to close" : ""}</div><div className="b" style={{ fontSize: 22 }}>{money(pay)}</div><div className="tiny muted">{coll ? Math.round((pay / coll) * 100) : 0}% of {money(coll)} collected{prev ? ` · ${pay >= prevPay ? "up" : "down"} ${money(Math.abs(pay - prevPay))} on ${monthLabel(prev.key, true)}` : ""}</div></div>
        <div><div className="tiny muted">{open ? `${monthLabel(open.key)} so far` : "This month"}</div><div className="b" style={{ fontSize: 22 }}>{money(tot(open?.key, (s) => s.production))}</div><div className="tiny muted">Production, calculated as payments post</div></div>
        <div><div className="tiny muted">IDR still open</div><div className="b" style={{ fontSize: 22 }}>{idrOpen.length} cases</div><div className="tiny muted">{money(idrBilled)} billed. Awards split 83.33/16.67</div></div>
      </div>
      <div className="tiny muted" style={{ marginBottom: 6 }}>Paid to each surgeon, last 3 months</div>
      <BarList rows={rows} share />
    </div>
  );
}
