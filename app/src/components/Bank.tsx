"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { addSimulatedLink, applySync, dropLink, openPlaidLink, plaidStatus, removeLink, syncLink, type PlaidStatus } from "@/lib/bank-client";
import { CATEGORIES, expectedEra, expectedPayouts, reconcile, type Recon } from "@/lib/bankfeed";
import { ago, date, money, uid } from "@/lib/format";
import type { BankTxn } from "@/lib/types";
import { Modal } from "./ui";
import { StackBar } from "./charts";

/** Plaid dates are calendar days ("2026-12-04"); read them at local noon so they never slip a day. */
const txDate = (s: string) => date(s.length === 10 ? `${s}T12:00:00` : s);

export function usePlaidStatus() {
  const [s, setS] = useState<PlaidStatus | null>(null);
  useEffect(() => { plaidStatus().then(setS); }, []);
  return s;
}

/** "Connect a bank": Plaid Link when Plaid is configured (sandbox by default), a built-in simulation when it isn't. */
export function ConnectBank({ status, className = "btn ink", label = "Connect a bank", onDone }: { status: PlaidStatus | null; className?: string; label?: string; onDone?: () => void }) {
  const { update, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const [sim, setSim] = useState(false);

  async function connect() {
    if (!status || status.mode === "off") { setSim(true); return; }
    setBusy(true);
    const r = await openPlaidLink();
    if (!r) { setBusy(false); return; }
    if ("error" in r) { setBusy(false); toast(r.error); return; }
    const linkId = uid("lnk");
    const link = { id: linkId, institution: r.institution, mode: status.mode, token: r.token, syncedAt: new Date().toISOString() } as const;
    update((d) => { d.bankLinks = [...(d.bankLinks ?? []), { ...link }]; });
    const s = await syncLink(link);
    setBusy(false);
    if (!s.ok) { update((d) => { const l = d.bankLinks?.find((x) => x.id === linkId); if (l) l.error = s.reason; }); toast(`${r.institution} connected. ${s.reason}`); return; }
    const cash = new Set(s.accounts.filter((a) => a.type === "depository" || a.type === "credit").map((a) => a.id));
    const n = s.added.filter((t) => cash.has(t.accountId)).length;
    update((d) => {
      applySync(d, linkId, s);
      d.activity.unshift({ at: new Date().toISOString(), text: `Connected ${s.institution ?? r.institution} through Plaid: ${cash.size} accounts, ${n} transactions`, module: "Finance" });
    });
    toast(n ? `${r.institution} connected, ${n} transactions in` : `${r.institution} connected. Transactions arrive in a minute; press Sync.`);
    onDone?.();
  }

  return (
    <>
      <button className={className} onClick={connect} disabled={busy} aria-busy={busy}>{busy ? "Connecting…" : label}</button>
      {sim && (
        <Modal title="Connect a bank" onClose={() => setSim(false)}>
          <p className="small muted" style={{ marginTop: 0 }}>Plaid isn&apos;t set up on this copy of Arrow yet, so this connects a sample bank. Once Plaid keys are added, this button opens Plaid and connects any US bank, read-only.</p>
          <div className="list" style={{ marginTop: 12 }}>
            {["First Platypus Bank", "Harbor Community Bank", "Northline Credit Union"].map((b) => (
              <button key={b} className="btn" style={{ justifyContent: "flex-start", width: "100%", minHeight: 44 }} onClick={() => {
                update((d) => { addSimulatedLink(d, b); d.activity.unshift({ at: new Date().toISOString(), text: `Connected ${b} (sample)`, module: "Finance" }); });
                setSim(false);
                toast(`${b} connected (sample)`);
              }}>{b}</button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

/** Sync every Plaid connection, and say when it last happened. */
export function BankSync() {
  const { data, update, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const links = data.bankLinks ?? [];
  const live = links.filter((l) => l.mode !== "simulated");
  if (!links.length) return <span className="tiny muted">Sample accounts. Connect a bank to see real balances.</span>;
  const last = links.map((l) => l.syncedAt).sort().pop()!;
  async function sync() {
    setBusy(true);
    let n = 0, err = "";
    for (const l of live) {
      const r = await syncLink(l);
      if (r.ok) { n += r.added.length + r.modified.length; update((d) => applySync(d, l.id, r)); }
      else { err = r.reason; update((d) => { const x = d.bankLinks?.find((y) => y.id === l.id); if (x) x.error = r.reason; }); }
    }
    setBusy(false);
    toast(err || (n ? `${n} new or updated transactions` : "Up to date"));
  }
  return (
    <span className="row" style={{ gap: 8 }}>
      <span className="tiny muted">Synced {ago(last)}</span>
      {live.length > 0 && <button className="btn sm" onClick={sync} disabled={busy} aria-busy={busy}>{busy ? "Syncing…" : "Sync"}</button>}
    </span>
  );
}

export function sourcePill(source?: string, mode?: string) {
  if (source === "plaid") return <span className="pill ok" title="Balance from your bank through Plaid">{mode === "sandbox" ? "Plaid sandbox" : "Plaid"}</span>;
  if (source === "simulated") return <span className="pill" title="A sample bank connection">Sample bank</span>;
  return <span className="pill" title="Sample balance">Sample</span>;
}

export function useRecon() {
  const { data } = useStore();
  return useMemo(() => reconcile(data), [data]);
}

/** How much of the bank statement ties out to Arrow, and what's left for a person. */
export function ReconSummary({ recon, onReview }: { recon: Map<string, Recon>; onReview: () => void }) {
  const { data } = useStore();
  const txns = data.bankTxns ?? [];
  const vals = [...recon.values()];
  const count = (s: Recon["status"]) => vals.filter((v) => v.status === s).length;
  const matched = count("matched"), coded = count("coded"), review = count("review");
  const pct = Math.round(((matched + coded) / Math.max(1, vals.length)) * 100);
  const payoutsIn = txns.filter((t) => recon.get(t.id)?.category === "Patient payments");
  const eraIn = txns.filter((t) => recon.get(t.id)?.category === "Insurance deposits");
  const ok = (xs: BankTxn[]) => xs.filter((t) => recon.get(t.id)?.status === "matched").length;
  const billsOut = txns.filter((t) => recon.get(t.id)?.match?.startsWith("Bill "));
  const since = Date.now() - 30 * 86400000;
  // Only count what should already be at the bank: a payout lands on its date, a remit's EFT the day after.
  const landed = (d: string, lag: number) => { const t = new Date(`${d}T12:00:00.000Z`).getTime() + lag * 86400000; return t > since && t <= Date.now(); };
  const expP = expectedPayouts(data).filter((p) => landed(p.date, 0)).length;
  const expE = expectedEra(data).filter((p) => landed(p.date, 1)).length;
  const rows = [
    { label: "Stripe payouts", v: `${ok(payoutsIn)} of ${Math.max(payoutsIn.length, expP)} matched` },
    ...(data.kind === "insurance" ? [{ label: "Insurance deposits (ERA)", v: `${ok(eraIn)} of ${Math.max(eraIn.length, expE)} matched` }] : []),
    { label: "Bills paid from the bank", v: `${billsOut.length} matched` },
  ];
  return (
    <div className="card">
      <div className="ch"><h2>Reconciliation</h2><span className="tiny muted">Bank lines tied to Arrow records, 30 days</span></div>
      <div className="kpi" style={{ margin: "4px 0 12px" }}><span className="v">{pct}%</span><span className="l">{vals.length} bank lines checked</span></div>
      <StackBar label="Bank lines by status" fmt={(v) => String(v)} parts={[
        { label: "Matched", value: matched, color: "var(--ariya-blue)" },
        { label: "Coded", value: coded, color: "var(--ariya-pastel-lavender)" },
        { label: "Needs review", value: review, color: "var(--ariya-pastel-peach)" },
      ]} />
      <div className="list" style={{ marginTop: 12 }}>
        {rows.map((r) => <div key={r.label} className="row sb small"><span>{r.label}</span><span className="b">{r.v}</span></div>)}
        <div className="row sb small"><span>Needs a person</span>{review ? <button className="btn sm" onClick={onReview}>Review {review}</button> : <span className="pill ok">All clear</span>}</div>
      </div>
    </div>
  );
}

export function BankFeed({ recon, filter, setFilter }: { recon: Map<string, Recon>; filter: "all" | "review"; setFilter: (f: "all" | "review") => void }) {
  const { data, update, toast } = useStore();
  const [cat, setCat] = useState<Record<string, string>>({});
  const [all, setAll] = useState(false);
  const acct = (id: string) => data.accounts.find((a) => a.id === id);
  const matching = (data.bankTxns ?? []).filter((t) => filter === "all" || recon.get(t.id)?.status === "review");
  const rows = all ? matching : matching.slice(0, 25);
  const links = data.bankLinks ?? [];
  return (
    <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Bank feed">
      <div className="row sb wrap" style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)", gap: 8 }}>
        <div className="seg" aria-label="Show">
          <button className={filter === "all" ? "on" : ""} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</button>
          <button className={filter === "review" ? "on" : ""} aria-pressed={filter === "review"} onClick={() => setFilter("review")}>Needs review</button>
        </div>
        <span className="row wrap" style={{ gap: 6 }}>
          {links.map((l) => (
            <span key={l.id} className="pill" title={l.error ?? `Synced ${ago(l.syncedAt)}`}>
              {l.institution}{l.error ? " · needs attention" : ""}
              <button className="btn ghost sm" style={{ padding: "0 4px", minHeight: 0 }} aria-label={`Disconnect ${l.institution}`} onClick={async () => {
                await removeLink(l);
                update((d) => dropLink(d, l.id));
                toast(`${l.institution} disconnected`);
              }}>✕</button>
            </span>
          ))}
        </span>
      </div>
      {rows.length === 0 ? (
        <div className="small muted" style={{ padding: 16 }}>{filter === "review" ? "Nothing to review. Every bank line ties out." : "No bank lines yet."}</div>
      ) : (
        <table className="t resp">
          <thead><tr><th>Date</th><th>Description</th><th>Account</th><th>Category</th><th>Reconciled</th><th className="right">Amount</th></tr></thead>
          <tbody>
            {rows.map((t) => {
              const r = recon.get(t.id)!;
              const a = acct(t.accountId);
              return (
                <tr key={t.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{txDate(t.date)}</td>
                  <td><div className="b">{t.name} {t.pending && <span className="pill">Pending</span>}</div>{t.description && <div className="tiny muted">{t.description}</div>}</td>
                  <td className="small">{a ? `${a.name} ··${a.last4}` : "—"}</td>
                  <td className="small">
                    {r.status === "review" ? (
                      <select aria-label={`Category for ${t.name}`} value={cat[t.id] ?? r.category} onChange={(e) => setCat({ ...cat, [t.id]: e.target.value })}>
                        {[...new Set([r.category, ...CATEGORIES])].map((c) => <option key={c}>{c}</option>)}
                      </select>
                    ) : r.category}
                  </td>
                  <td className="small">
                    {r.status === "matched" && <><span className="pill ok">Matched</span> <span className="muted">{r.match}</span></>}
                    {r.status === "coded" && <><span className="pill peri">Coded</span> <span className="muted">{r.match}</span></>}
                    {r.status === "review" && <div className="row wrap" style={{ gap: 6 }}><span className="pill warn">Review</span><span className="muted">{r.hint}</span><button className="btn sm" onClick={() => {
                      const c = cat[t.id] ?? r.category;
                      update((d) => { const x = d.bankTxns?.find((y) => y.id === t.id); if (x) x.reviewed = c; });
                      toast(`${t.name} coded to ${c}`);
                    }}>Looks right</button></div>}
                  </td>
                  <td className="right" style={{ color: t.amount > 0 ? "var(--ok)" : undefined, whiteSpace: "nowrap" }}>{t.amount > 0 ? "+" : "−"}{money(Math.abs(t.amount), true)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {matching.length > rows.length && <div style={{ padding: "12px 16px", borderTop: "1px solid var(--line)" }}><button className="btn sm" onClick={() => setAll(true)}>Show all {matching.length} lines</button></div>}
    </div>
  );
}
