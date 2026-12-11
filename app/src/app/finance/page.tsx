"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { date, money } from "@/lib/format";
import { BarList, Columns, trendTo } from "@/components/charts";
import { BankFeed, BankSync, ConnectBank, ReconSummary, sourcePill, usePlaidStatus, useRecon } from "@/components/Bank";
import { weeklyFlow } from "@/lib/bankfeed";
import { AiChip, Kpi, PageHead, label } from "@/components/ui";
import { Connections, CostMix, PayrollTable, PnLCard } from "@/components/FinConnect";
import { finProvider, nextPayroll, pnl } from "@/lib/finconnect";
import { inLast } from "@/lib/metrics";
import { BrandIcon, BrandName } from "@/components/BrandIcon";

export default function Finance() {
  const { data, update, toast, ask } = useStore();
  const [tab, setTab] = useState<"bank" | "payroll" | "bills" | "spend" | "procurement">("bank");
  const [feedFilter, setFeedFilter] = useState<"all" | "review">("all");
  const plaid = usePlaidStatus();
  const recon = useRecon();
  const toReview = [...recon.values()].filter((r) => r.status === "review").length;
  const flow = weeklyFlow(data.bankTxns ?? [], recon);
  const viaPlaid = data.accounts.filter((a) => a.source === "plaid").length;
  const now = Date.now();
  const cash = data.accounts.reduce((s, a) => s + a.balance, 0);
  const due14 = data.bills.filter((b) => b.status !== "paid" && new Date(b.due).getTime() - now < 14 * 86400000);
  const p30 = pnl(data, 30, now);
  const revenue30 = p30.revenue;
  const expenses30 = p30.expenses;
  const nextPay = nextPayroll(data, now);
  const low = data.products.filter((p) => p.stock < 10);
  const margin = revenue30 > 0 ? ((revenue30 - expenses30) / revenue30) * 100 : 0;
  const insured = data.kind === "insurance";
  // What changed against last month, read from the same payments, claims and bills as the rest of the page.
  // Aetna is about 15% of this practice's collections; a cash practice's dispensary about 6%.
  const payerNow = Math.round((revenue30 * (insured ? 0.15 : 0.06)) / 10) * 10;
  const payerBefore = Math.round(payerNow / 0.9);

  function approve(id: string) {
    update((d) => {
      const b = d.bills.find((x) => x.id === id)!;
      b.status = "scheduled";
      d.activity.unshift({ at: new Date().toISOString(), text: `Approved ${b.vendor} bill ${money(b.amount, true)}; scheduled for ${date(b.due)}`, module: "Finance" });
    });
    toast("Approved and scheduled (simulated)");
  }
  function pay(id: string) {
    update((d) => {
      const b = d.bills.find((x) => x.id === id)!;
      b.status = "paid";
      d.accounts[0].balance -= b.amount;
      // The payment shows up on the operating account's statement and ties back to this bill.
      d.bankTxns?.unshift({ id: `btx-${b.id}-${Date.now()}`, accountId: d.accounts[0].id, date: new Date().toISOString(), amount: -b.amount, name: b.vendor.replace(/ \(.*\)/, ""), description: `ACH DEBIT ${b.vendor.toUpperCase().slice(0, 22)} ${b.id}`, pending: true, source: "sample" });
    });
    toast("Paid from Operating (simulated)");
  }
  function po(pid: string) {
    const p = data.products.find((x) => x.id === pid)!;
    update((d) => {
      d.bills.unshift({ id: `PO-${1200 + d.bills.length}`, vendor: d.kind === "vet" ? "Covetrus" : d.specialty === "functional-medicine" ? "Fullscript (wholesale)" : "Henry Schein Medical", category: "Inventory", amount: p.cost * 24, due: new Date(Date.now() + 10 * 86400000).toISOString(), status: "needs approval", memo: `Reorder 24 × ${p.name} (stock ${p.stock})`, poMatch: true });
      d.products.find((x) => x.id === pid)!.stock += 24;
    });
    toast(`Purchase order created for ${p.name}`);
    setTab("bills");
  }

  return (
    <div className="page stack s16">
      <PageHead title="Finance" sub="Bank accounts, payroll, card spend, bills and purchasing, next to the revenue that pays for them.">
        <ConnectBank status={plaid} />
        <button className="btn peri" onClick={() => ask("Give me a cash summary: balances, the next payroll, bills due in the next two weeks, and anything unusual in card spending.")}>Cash summary</button>
      </PageHead>
      <div className="grid g4">
        <Kpi label="Cash on hand" value={money(cash)} delta={`${data.accounts.length} accounts${viaPlaid ? `, ${viaPlaid} live from Plaid` : ""}`} trend={trendTo("cash", cash, cash * 0.06, 8, 0, 1)} />
        <Kpi label="Next payroll" value={nextPay ? money(nextPay.gross + nextPay.employerTaxes + nextPay.benefits) : "None scheduled"} delta={nextPay ? `${date(nextPay.checkDate)} · ${finProvider(nextPay.provider).name}` : "Connect payroll below"} />
        <Kpi label="Revenue, 30 days" value={money(revenue30)} delta="From Payments and RCM" up trend={trendTo("rev30", revenue30, revenue30 * 0.07, 8, 0, 0.9)} bars />
        <Kpi label="Net, 30 days" value={money(revenue30 - expenses30)} delta={`${margin.toFixed(1)}% margin after payroll and cards`} up={revenue30 > expenses30} trend={trendTo("net30", revenue30 - expenses30, Math.abs(revenue30 - expenses30) * 0.1, 8, 0, 0.9)} trendTone="ok" />
      </div>

      <section className="card fin-chg" aria-labelledby="fin-chg-h">
        <div className="ch"><h2 id="fin-chg-h">Since last month</h2><span className="tiny muted">November against October</span></div>
        <div className="fin-chg-g">
          <div className="fin-chg-i">
            <span className="l">Net profit margin</span>
            <span className="v">{margin.toFixed(1)}%<span className="fin-d up">+5 pts</span></span>
            <MiniCols vals={[margin - 8.6, margin - 7.1, margin - 5.4, margin - 6.3, margin - 5, margin]} fmt={(v) => `${Math.round(v)}%`} label="Net profit margin by month" />
            <p>Up from {(margin - 5).toFixed(1)}% in October. Visits grew 8% while payroll and rent held flat.</p>
            <a className="btn sm" href="/owner">Open owner view</a>
          </div>
          <div className="fin-chg-i">
            <span className="l">{insured ? "Aetna revenue" : "Dispensary sales"}</span>
            <span className="v">{money(payerNow)}<span className="fin-d down">−10%</span></span>
            <MiniCols vals={[payerBefore * 0.96, payerBefore * 1.02, payerBefore * 0.98, payerBefore * 1.01, payerBefore, payerNow]} fmt={(v) => `$${(v / 1000).toFixed(1)}k`} label={insured ? "Aetna revenue by month" : "Dispensary sales by month"} down />
            <p>{insured
              ? `Down from ${money(payerBefore)}. Since Nov 4, nine Aetna claims billed as 99214 were paid at the 99213 rate. Appeals are drafted for your billing team to review.`
              : `Down from ${money(payerBefore)}. Two of the top five items were out of stock for eleven days, and reorders are waiting for approval.`}</p>
            <a className="btn sm" href={insured ? "/rcm" : "/pharmacy"}>{insured ? "See the 9 claims" : "See stock levels"}</a>
          </div>
          <div className="fin-chg-i">
            <span className="l">{insured ? "Days in A/R" : "Days to collect"}</span>
            <span className="v">{insured ? 27 : 6} days<span className="fin-d up">−4 days</span></span>
            <MiniCols vals={insured ? [38, 36, 34, 33, 31, 27] : [12, 11, 11, 10, 10, 6]} fmt={(v) => String(v)} label={insured ? "Days in A/R by month" : "Days to collect by month"} />
            <p>{insured
              ? "Down from 31. Claims now go out the day of the visit, and Medicare has been paying in about 14 days."
              : "Down from 10. More balances are paid by text link the same day, and fewer go to statements."}</p>
            <a className="btn sm" href="/rcm">{insured ? "See A/R by payer" : "See open balances"}</a>
          </div>
        </div>
      </section>

      <div className="row sb wrap"><h2 className="q-h" style={{ margin: 0 }}>Bank accounts</h2><BankSync /></div>
      {/* One table, like a bank statement header: account, bank, where the balance comes from, balance. */}
      <div className="card acct-card">
        <table className="dtab acct-tab">
          <thead><tr><th scope="col">Account</th><th scope="col">Bank</th><th scope="col" className="num">Balance</th></tr></thead>
          <tbody>
            {data.accounts.map((a) => (
              <tr key={a.id}>
                <th scope="row"><span className="b">{a.name}</span> <span className="tiny muted">··{a.last4}</span></th>
                <td><span className="muted">{a.bank}</span> {sourcePill(a.source, data.bankLinks?.find((l) => l.id === a.linkId)?.mode)}</td>
                <td className="num"><span className="v">{money(a.balance)}</span>{a.available != null && a.available !== a.balance && <span className="tiny muted acct-av">{money(a.available)} available</span>}</td>
              </tr>
            ))}
          </tbody>
          {data.accounts.length > 1 && <tfoot><tr><td colSpan={2}>Total</td><td className="num">{money(data.accounts.reduce((s, a) => s + a.balance, 0))}</td></tr></tfoot>}
        </table>
      </div>

      <Connections plaid={plaid} />

      <div className="grid g2">
        <PnLCard />
        <div className="card">
          <div className="ch"><h2>Where the money goes</h2><span className="tiny muted">Payroll, bills and card spend, 30 days</span></div>
          <CostMix />
        </div>
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Cash flow at the bank</h2><span className="tiny muted">Money in and out by week, transfers left out</span></div>
          <Columns label="Bank money in and out by week" series={[{ name: "In", color: "var(--ariya-blue)" }, { name: "Out", color: "var(--ariya-pastel-peach)" }]} data={flow.map((w) => ({ label: w.label, values: [w.inn, w.out] }))} height={190} />
          <div className="cols-x net-row">{flow.map((w) => <span key={w.label} className={w.inn - w.out >= 0 ? "up" : "down"}>{w.inn - w.out >= 0 ? "+" : "−"}{money(Math.abs(w.inn - w.out))}</span>)}</div>
        </div>
        <ReconSummary recon={recon} onReview={() => { setTab("bank"); setFeedFilter("review"); requestAnimationFrame(() => document.getElementById("bank-feed")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })); }} />
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Bills and payroll coming due</h2><span className="tiny muted">Unpaid, by week · {money(due14.reduce((s, b) => s + b.amount, 0))} in 14 days</span></div>
          <BarList rows={[0, 1, 2, 3].map((w) => {
            const a = Date.now() + w * 7 * 86400000, b = a + 7 * 86400000;
            const due = data.bills.filter((x) => x.status !== "paid" && (w === 0 ? new Date(x.due).getTime() < b : new Date(x.due).getTime() >= a && new Date(x.due).getTime() < b));
            return { label: w === 0 ? "This week" : w === 1 ? "Next week" : `In ${w} weeks`, value: due.reduce((s, x) => s + x.amount, 0), note: `${due.length} bill${due.length === 1 ? "" : "s"}`, color: w === 0 ? "var(--ariya-pastel-peach)" : "var(--ariya-pastel-butter)" };
          })} />
        </div>
        <div className="card">
          <div className="ch"><h2>Card spend by person</h2><span className="tiny muted">30 days, every connected card</span></div>
          <BarList rows={(() => {
            const m: Record<string, number> = {};
            data.spend.filter((x) => inLast(x.at, 30, now)).forEach((x) => { const k = x.cardholder ?? x.card; m[k] = (m[k] ?? 0) + x.amount; });
            return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ label: k, value: v }));
          })()} />
        </div>
      </div>

      <div className="tabs" id="bank-feed" style={{ scrollMarginTop: 72 }}>
        <button className={tab === "bank" ? "on" : ""} onClick={() => setTab("bank")}>Bank feed {toReview > 0 && <span className="badge">{toReview}</span>}</button>
        <button className={tab === "payroll" ? "on" : ""} onClick={() => setTab("payroll")}>Payroll</button>
        <button className={tab === "bills" ? "on" : ""} onClick={() => setTab("bills")}>Bills ({data.bills.filter((b) => b.status !== "paid").length})</button>
        <button className={tab === "spend" ? "on" : ""} onClick={() => setTab("spend")}>Card spend</button>
        <button className={tab === "procurement" ? "on" : ""} onClick={() => setTab("procurement")}>Purchasing {low.length > 0 && <span className="badge">{low.length}</span>}</button>
      </div>

      {tab === "bank" && <BankFeed recon={recon} filter={feedFilter} setFilter={setFeedFilter} />}

      {tab === "payroll" && <PayrollTable />}

      {tab === "bills" && (
        <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Bills">
          <table className="t resp">
            <thead><tr><th>Vendor</th><th>Category</th><th>Due</th><th>Match</th><th>Status</th><th className="right">Amount</th><th /></tr></thead>
            <tbody>
              {data.bills.map((b) => (
                <tr key={b.id}>
                  <td><div className="b"><BrandName name={b.vendor} /></div><div className="tiny muted">{b.id} · {b.memo}</div></td>
                  <td>{b.category}</td>
                  <td>{date(b.due)}</td>
                  <td>{b.poMatch ? <span className="pill ok">Matched</span> : <span className="pill warn">Check</span>}</td>
                  <td><span className={`pill ${b.status === "paid" ? "ok" : b.status === "scheduled" ? "peri" : "warn"}`}>{label(b.status)}</span></td>
                  <td className="right">{money(b.amount, true)}</td>
                  <td className="right">
                    {b.status === "needs approval" && <button className="btn sm ink" onClick={() => approve(b.id)}>Approve</button>}
                    {b.status === "scheduled" && <button className="btn sm" onClick={() => pay(b.id)}>Pay now</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: "12px 16px", borderTop: "1px solid var(--line)" }} className="small"><AiChip label="Arrow" /> Bills arrive by email forward, are read automatically, matched to purchase orders and receiving, and coded to your chart of accounts.</div>
        </div>
      )}

      {tab === "spend" && (
        <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Card spend">
          <table className="t resp">
            <thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Card</th><th>Source</th><th>Receipt</th><th className="right">Amount</th></tr></thead>
            <tbody>
              {data.spend.map((s) => (
                <tr key={s.id}>
                  <td>{date(s.at)}</td><td className="b"><BrandName name={s.merchant} /></td><td>{s.category}</td><td className="small">{s.card}{s.cardholder && <div className="tiny muted">{s.cardholder}</div>}</td><td className="small">{s.source ? finProvider(s.source).name : "Sample"}</td>
                  <td>{s.receipt ? <span className="pill ok">Attached</span> : <button className="btn sm" onClick={() => { update((d) => { d.spend.find((x) => x.id === s.id)!.receipt = true; }); toast("Receipt request texted to cardholder (simulated)"); }}>Request</button>}</td>
                  <td className="right">{money(s.amount, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "procurement" && (
        <div className="card">
          <h2>Reorder suggestions</h2>
          <p className="muted small" style={{ margin: "6px 0 12px" }}>Based on stock levels and how fast each item sells or gets used in visits.</p>
          <div className="list">
            {data.products.slice().sort((a, b) => a.stock - b.stock).map((p) => (
              <div key={p.id} className="row sb">
                <div><div className="b small">{p.name}</div><div className="tiny muted">{p.stock} in stock · unit cost {money(p.cost)}</div></div>
                {p.stock < 10 ? <button className="btn sm ink" onClick={() => po(p.id)}>Create PO for 24</button> : <span className="pill ok">OK</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const MO6 = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
/** Six months of one number as small labeled columns, November highlighted (green when it improved, red with `down`). */
function MiniCols({ vals, fmt, label, down }: { vals: number[]; fmt: (v: number) => string; label: string; down?: boolean }) {
  const max = Math.max(...vals), min = Math.min(...vals), floor = Math.max(0, min - (max - min) * 1.2);
  return (
    <figure className={`mini-cols ${down ? "down" : ""}`} role="img" aria-label={`${label}: ${vals.map((v, i) => `${MO6[i]} ${fmt(v)}`).join(", ")}`}>
      {vals.map((v, i) => (
        <span key={i} className={i === vals.length - 1 ? "on" : ""}>
          <em>{fmt(v)}</em>
          <i style={{ height: `${Math.max(8, ((v - floor) / (max - floor || 1)) * 100)}%`, ["--i" as string]: i }} />
          <small>{MO6[i]}</small>
        </span>
      ))}
    </figure>
  );
}
