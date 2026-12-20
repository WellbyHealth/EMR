"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { ago, date, money } from "@/lib/format";
import {
  applyLiveCards, applyLivePayroll, cardConnections, connectSampleCards, connectSamplePayroll, disconnect, FIN_PROVIDERS, finProvider,
  nextPayroll, payrollConnection, pnl, type LiveCardTxn, type LiveRun,
} from "@/lib/finconnect";
import type { FinConnection, FinProviderId } from "@/lib/types";
import type { PlaidStatus } from "@/lib/bank-client";
import { inLast } from "@/lib/metrics";
import { ConnectBank } from "./Bank";
import { Modal } from "./ui";
import { Icon } from "./Icon";
import { BarList } from "./charts";

type Live = Record<"gusto" | "ramp" | "brex", { live: boolean; reason: string }>;

export function useFinStatus() {
  const [s, setS] = useState<Live | null>(null);
  // The demo host answers every server call with { ok: false }, so anything without all three providers counts as
  // "nothing live" instead of crashing the screens that read s.gusto.
  useEffect(() => {
    const off = { live: false, reason: "sample" };
    const ok = (v: unknown): v is Live => !!v && typeof v === "object" && ["gusto", "ramp", "brex"].every((k) => typeof (v as Record<string, { live?: unknown }>)[k]?.live === "boolean");
    fetch("/api/finance").then((r) => r.json()).then((v) => setS(ok(v) ? v : { gusto: off, ramp: off, brex: off })).catch(() => setS({ gusto: off, ramp: off, brex: off }));
  }, []);
  return s;
}

const isLiveCapable = (id: FinProviderId): id is "gusto" | "ramp" | "brex" => id === "gusto" || id === "ramp" || id === "brex";

async function syncLive(provider: "gusto" | "ramp" | "brex"): Promise<{ ok: true; runs?: LiveRun[]; txns?: LiveCardTxn[] } | { ok: false; reason: string }> {
  try {
    const r = await fetch("/api/finance/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider }) });
    return await r.json();
  } catch { return { ok: false, reason: "Couldn't reach Arrow's finance service." }; }
}

export function modePill(c: FinConnection) {
  return c.mode === "live" ? <span className="pill ok">Live</span> : <span className="pill" title="Sample data shaped like this provider's">Sample data</span>;
}

/** Payroll provider and card programs, with what each is feeding into the P&L. */
export function Connections({ plaid }: { plaid: PlaidStatus | null }) {
  const { data, update, toast } = useStore();
  const live = useFinStatus();
  const [pick, setPick] = useState<null | "payroll" | "cards">(null);
  const [busy, setBusy] = useState<string | null>(null);
  const pay = payrollConnection(data);
  const cards = cardConnections(data);
  const next = nextPayroll(data);
  const lastRun = (data.payrollRuns ?? []).filter((r) => r.status === "processed").sort((a, b) => b.checkDate.localeCompare(a.checkDate))[0];
  const spendBy = (p: FinProviderId) => data.spend.filter((s) => s.source === p && inLast(s.at, 30)).reduce((s, x) => s + x.amount, 0);

  async function connect(id: FinProviderId) {
    const p = finProvider(id);
    if (isLiveCapable(id) && live?.[id]?.live) {
      setBusy(id);
      const r = await syncLive(id);
      setBusy(null);
      if (!r.ok) { toast(r.reason); return; }
      update((d) => {
        if (r.runs) applyLivePayroll(d, id, r.runs); else applyLiveCards(d, id, r.txns ?? []);
        d.activity.unshift({ at: new Date().toISOString(), text: r.runs ? `Connected ${p.name}: ${r.runs.length} payroll runs` : `Connected ${p.name}: ${r.txns?.length ?? 0} card transactions`, module: "Finance" });
      });
      toast(`${p.name} connected`);
    } else {
      update((d) => {
        if (p.kind === "payroll") connectSamplePayroll(d, id); else connectSampleCards(d, id, id === "amex" ? "Business Gold, 2 cards" : id === "bank-card" ? "Chase Ink Business, 2 cards" : "3 cards");
        d.activity.unshift({ at: new Date().toISOString(), text: `Connected ${p.name} (sample data)`, module: "Finance" });
      });
      toast(`${p.name} connected with sample data`);
    }
    setPick(null);
  }

  async function resync(c: FinConnection) {
    if (c.mode !== "live" || !isLiveCapable(c.provider)) { update((d) => { const x = d.finConnections?.find((y) => y.id === c.id); if (x) x.syncedAt = new Date().toISOString(); }); toast("Up to date"); return; }
    setBusy(c.id);
    const r = await syncLive(c.provider);
    setBusy(null);
    if (!r.ok) { update((d) => { const x = d.finConnections?.find((y) => y.id === c.id); if (x) x.error = r.reason; }); toast(r.reason); return; }
    update((d) => { if (r.runs) applyLivePayroll(d, c.provider, r.runs); else applyLiveCards(d, c.provider, r.txns ?? []); });
    toast("Synced");
  }

  const row = (c: FinConnection, detail: React.ReactNode) => (
    <div key={c.id} className="fin-src">
      <FinLogo id={c.provider} name={finProvider(c.provider).name} />
      <div className="fin-src-t">
        <div className="row" style={{ gap: 8 }}><FinName id={c.provider} name={finProvider(c.provider).name} />{modePill(c)}</div>
        <div className="tiny muted">{detail}</div>
        {c.error && <div className="tiny" style={{ color: "var(--ariya-bad, #c0392b)" }}>{c.error}</div>}
      </div>
      <span className="row" style={{ gap: 6 }}>
        <button className="btn sm" onClick={() => resync(c)} disabled={busy === c.id} aria-busy={busy === c.id} title={`Synced ${ago(c.syncedAt)}`}>{busy === c.id ? "Syncing…" : "Sync"}</button>
        <button className="btn sm ghost" onClick={() => { update((d) => disconnect(d, c.id)); toast(`${finProvider(c.provider).name} disconnected`); }} aria-label={`Disconnect ${finProvider(c.provider).name}`}>Disconnect</button>
      </span>
    </div>
  );

  return (
    <section className="grid g2" aria-label="Payroll and card connections">
      <div className="card">
        <div className="ch"><h2>Payroll</h2><button className="btn sm" onClick={() => setPick("payroll")}>{pay ? "Change provider" : "Connect payroll"}</button></div>
        {pay
          ? row(pay, <>Last run {lastRun ? `${date(lastRun.checkDate)}, ${money(lastRun.gross + lastRun.employerTaxes + lastRun.benefits)}` : "none yet"}{next ? ` · next ${date(next.checkDate)}` : ""} · synced {ago(pay.syncedAt)}</>)
          : <p className="small muted" style={{ margin: "8px 0 0" }}>Connect your payroll provider so wages, employer taxes and benefits show up in your P&amp;L and cash forecast.</p>}
        <p className="tiny muted" style={{ margin: "12px 0 0" }}>Arrow reads payroll from your provider; you keep running payroll there. Hours and commissions from Team export to it.</p>
      </div>
      <div className="card">
        <div className="ch"><h2>Cards and spend</h2><button className="btn sm" onClick={() => setPick("cards")}>Connect a card</button></div>
        {cards.length
          ? <div className="stack s8">{cards.map((c) => row(c, <>{c.detail ? `${c.detail} · ` : ""}{money(spendBy(c.provider))} in 30 days · synced {ago(c.syncedAt)}</>))}</div>
          : <p className="small muted" style={{ margin: "8px 0 0" }}>Connect Ramp, Brex, Amex or your bank&apos;s business card so every charge is categorized next to your bills.</p>}
      </div>

      {pick && (
        <Modal title={pick === "payroll" ? "Connect payroll" : "Connect a card"} onClose={() => setPick(null)}>
          <div className="list" style={{ marginTop: 0 }}>
            {FIN_PROVIDERS.filter((p) => p.kind === pick).map((p) => {
              const on = (data.finConnections ?? []).some((c) => c.provider === p.id);
              const isLive = isLiveCapable(p.id) && live?.[p.id]?.live;
              const plaidOn = p.viaPlaid && plaid && plaid.mode !== "off";
              return (
                <div key={p.id} className="fin-src">
                  <FinLogo id={p.id} name={p.name} />
                  <div className="fin-src-t">
                    <div className="row" style={{ gap: 8 }}><FinName id={p.id} name={p.name} />{isLive || plaidOn ? <span className="pill ok">Ready</span> : <span className="pill">Sample data</span>}</div>
                    <div className="tiny muted">{p.how}</div>
                  </div>
                  {plaidOn
                    ? <ConnectBank status={plaid} className="btn sm ink" label="Connect" onDone={() => setPick(null)} />
                    : <button className="btn sm ink" onClick={() => connect(p.id)} disabled={(on && p.kind === "cards") || busy === p.id} aria-busy={busy === p.id}>{busy === p.id ? "Connecting…" : on ? "Connected" : "Connect"}</button>}
                </div>
              );
            })}
          </div>
          <p className="tiny muted" style={{ margin: "12px 0 0" }}>Read-only: Arrow never runs payroll or moves money from these connections. Providers marked Sample data connect with sample data until their keys or partner listing are live.</p>
        </Modal>
      )}
    </section>
  );
}

/** Profit and loss with payroll and card spend broken out, for the last 30 days. */
export function PnLCard({ days = 30 }: { days?: number }) {
  const { data } = useStore();
  const p = pnl(data, days);
  const line = (l: string, v: number, sub?: boolean, note?: string) => (
    <div className={`row sb pnl-l${sub ? " sub" : ""}`}><span>{l}{note && <span className="tiny muted"> · {note}</span>}</span><span className="num">{v < 0 ? "−" : ""}{money(Math.abs(v))}</span></div>
  );
  return (
    <div className="card pnl">
      <div className="ch"><h2>Profit and loss</h2><span className="tiny muted">Last {days} days</span></div>
      {line("Revenue", p.revenue, false, "payments and insurance")}
      {line("Payroll", -p.payroll.total, false, p.payroll.provider ? `${p.payroll.runs} run${p.payroll.runs === 1 ? "" : "s"} from ${p.payroll.provider}` : undefined)}
      {p.payroll.total > 0 && <>
        {line("Wages", -p.payroll.gross, true)}
        {line("Employer taxes", -p.payroll.employerTaxes, true)}
        {line("Benefits", -p.payroll.benefits, true)}
      </>}
      {line("Vendor bills", -p.billTotal)}
      {p.bills.slice(0, 4).map((b) => <div key={b.category}>{line(b.category, -b.amount, true)}</div>)}
      {line("Card spend", -p.cardTotal, false, `${cardConnections(data).map((c) => finProvider(c.provider).name).join(", ") || "no cards connected"}`)}
      {p.cards.slice(0, 4).map((b) => <div key={b.category}>{line(b.category, -b.amount, true)}</div>)}
      <div className="row sb pnl-l tot"><span>Net profit<span className="tiny muted"> · {p.margin.toFixed(1)}% margin</span></span><span className="num">{p.net < 0 ? "−" : ""}{money(Math.abs(p.net))}</span></div>
    </div>
  );
}

/** Where costs go, with payroll as its own line next to bills and card categories. */
export function CostMix({ days = 30 }: { days?: number }) {
  const { data } = useStore();
  const p = pnl(data, days);
  const rows = [
    ...(p.payroll.total > 0 ? [{ label: "Payroll", value: p.payroll.total }] : []),
    ...p.bills.map((b) => ({ label: b.category, value: b.amount })),
    ...p.cards.map((b) => ({ label: `${b.category} (cards)`, value: b.amount })),
  ].sort((a, b) => b.value - a.value).slice(0, 7);
  return <BarList share rows={rows} />;
}

/** Payroll runs from the provider. */
export function PayrollTable() {
  const { data } = useStore();
  const runs = (data.payrollRuns ?? []).slice().sort((a, b) => b.checkDate.localeCompare(a.checkDate));
  const conn = payrollConnection(data);
  if (!runs.length) return <div className="card"><p className="small muted" style={{ margin: 0 }}>No payroll runs yet. Connect your payroll provider above.</p></div>;
  return (
    <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Payroll runs">
      <table className="t resp">
        <thead><tr><th>Pay date</th><th>Pay period</th><th>People</th><th className="right">Wages</th><th className="right">Employer taxes</th><th className="right">Benefits</th><th className="right">Total cost</th><th>Status</th></tr></thead>
        <tbody>
          {runs.map((r) => (
            <tr key={r.id}>
              <td className="b">{date(r.checkDate)}</td>
              <td className="small">{r.periodStart && r.periodEnd ? `${date(`${r.periodStart}T12:00:00`)} to ${date(`${r.periodEnd}T12:00:00`)}` : "—"}</td>
              <td>{r.headcount || "—"}</td>
              <td className="right">{money(r.gross, true)}</td>
              <td className="right">{money(r.employerTaxes, true)}</td>
              <td className="right">{money(r.benefits, true)}</td>
              <td className="right b">{money(r.gross + r.employerTaxes + r.benefits, true)}</td>
              <td><span className={`pill ${r.status === "processed" ? "ok" : "peri"}`}>{r.status === "processed" ? "Paid" : "Scheduled"}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ padding: "12px 16px", borderTop: "1px solid var(--line)" }} className="small muted">
        {conn ? `From ${finProvider(conn.provider).name}${conn.mode === "sample" ? " (sample data)" : ""}.` : ""} Each run is also a Payroll bill, so it ties out to the transfer to your payroll account in the bank feed.
      </div>
    </div>
  );
}

/* Official partner artwork (brand/marks/, from each owner's files via Brandfetch), resized only. Gusto: the full logotype
   in Guava, at least 30px high, in place of the name (its guide keeps the "g" alone for favicons). American Express: its
   blue box logo. Ramp, Brex, ADP, Rippling and Paychex: each one's own app icon in the tile. Bank cards aren't one brand,
   so they get a plain card glyph. */
const FIN_ICON: Partial<Record<FinProviderId, string>> = { ramp: "/partners/ramp.jpg", brex: "/partners/brex.jpg", adp: "/partners/adp.jpg", rippling: "/partners/rippling.jpg", paychex: "/partners/paychex.jpg" };

function FinLogo({ id }: { id: FinProviderId; name: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (id === "amex") return <img className="fin-logo fin-mark" src="/partners/amex.svg" width={36} height={36} alt="" aria-hidden="true" />;
  if (id === "gusto") return null;
  // eslint-disable-next-line @next/next/no-img-element
  if (FIN_ICON[id]) return <img className="fin-logo fin-icon" src={FIN_ICON[id]} width={36} height={36} alt="" aria-hidden="true" />;
  return <span className="fin-logo fl-bank-card" aria-hidden="true"><Icon name="card" size={20} /></span>;
}

function FinName({ id, name }: { id: FinProviderId; name: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (id === "gusto") return <img className="fin-word" src="/partners/gusto.svg" width={79} height={30} alt={name} />;
  return <span className="b">{name}</span>;
}
