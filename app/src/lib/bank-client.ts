// Browser side of bank feeds: Plaid Link, then sync through Arrow's server. The sealed token lives in the practice data.
import { uid } from "./format";
import type { BankAccount, BankLink, BankTxn, PracticeData, SpendTxn } from "./types";
import { categoryFor } from "./bankfeed";

export interface PlaidStatus { mode: "sandbox" | "production" | "off"; reason: string }
export interface SyncAccount { id: string; name: string; officialName: string | null; mask: string | null; type: string; subtype: string | null; balance: number | null; available: number | null }
export interface SyncTxn { id: string; accountId: string; amount: number; date: string; pending: boolean; name: string; description: string; pfc: string }
export interface SyncResult { ok: true; cursor: string; status?: string; institution: string | null; accounts: SyncAccount[]; added: SyncTxn[]; modified: SyncTxn[]; removed: string[] }
type Fail = { ok: false; reason: string; relink?: boolean };

const post = async <T,>(url: string, body: unknown): Promise<T | Fail> => {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch { return { ok: false, reason: "Couldn't reach Arrow's bank service." }; }
};

export async function plaidStatus(): Promise<PlaidStatus> {
  try { return await (await fetch("/api/plaid")).json(); } catch { return { mode: "off", reason: "Couldn't reach the bank service." }; }
}

declare global {
  interface Window {
    Plaid?: { create: (o: { token: string; onSuccess: (publicToken: string, meta: { institution?: { name?: string } | null }) => void; onExit?: (err: { display_message?: string; error_message?: string } | null) => void }) => { open: () => void; destroy: () => void } };
  }
}

let script: Promise<void> | null = null;
function loadLink(): Promise<void> {
  if (window.Plaid) return Promise.resolve();
  script ??= new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.plaid.com/link/v2/stable/link-initialize.js";
    s.async = true;
    s.onload = () => res();
    s.onerror = () => { script = null; rej(new Error("Plaid Link didn't load")); };
    document.head.appendChild(s);
  });
  return script;
}

/** Opens Plaid Link. Resolves with the sealed token and the bank's name, or null if the person closed it. */
export async function openPlaidLink(): Promise<{ token: string; institution: string } | { error: string } | null> {
  const lt = await post<{ ok: true; linkToken: string }>("/api/plaid/link-token", {});
  if (!lt.ok) return { error: lt.reason };
  try { await loadLink(); } catch { return { error: "Plaid Link couldn't load. Check your connection and try again." }; }
  return new Promise((resolve) => {
    const h = window.Plaid!.create({
      token: lt.linkToken,
      onSuccess: async (publicToken, meta) => {
        h.destroy();
        const ex = await post<{ ok: true; token: string }>("/api/plaid/exchange", { publicToken });
        resolve(ex.ok ? { token: ex.token, institution: meta.institution?.name ?? "Your bank" } : { error: ex.reason });
      },
      onExit: (err) => { h.destroy(); resolve(err ? { error: err.display_message || err.error_message || "The bank connection didn't finish." } : null); },
    });
    h.open();
  });
}

export async function syncLink(link: BankLink): Promise<SyncResult | Fail> {
  return post<SyncResult>("/api/plaid/sync", { token: link.token, cursor: link.cursor });
}

export async function removeLink(link: BankLink) {
  if (link.mode !== "simulated") await post("/api/plaid/remove", { token: link.token });
}

const CASH = new Set(["depository"]);
const acctName = (a: SyncAccount) => (a.subtype ? a.subtype[0].toUpperCase() + a.subtype.slice(1) : a.name);

/** Folds a sync result into the practice: balances for cash accounts, then added, changed and removed lines. */
export function applySync(d: PracticeData, linkId: string, r: SyncResult) {
  d.bankLinks ??= [];
  d.bankTxns ??= [];
  const link = d.bankLinks.find((l) => l.id === linkId);
  if (!link) return;
  link.cursor = r.cursor;
  link.syncedAt = new Date().toISOString();
  link.error = undefined;
  if (r.institution) link.institution = r.institution;
  const ids = new Map<string, string>();
  r.accounts.filter((a) => CASH.has(a.type)).forEach((a) => {
    let acc = d.accounts.find((x) => x.plaidId === a.id);
    if (!acc) {
      acc = { id: uid("acc"), name: acctName(a), bank: link.institution, balance: 0, last4: a.mask ?? "····", source: "plaid", linkId, plaidId: a.id } satisfies BankAccount;
      d.accounts.push(acc);
    }
    acc.balance = a.balance ?? acc.balance;
    acc.available = a.available;
    acc.bank = link.institution;
    ids.set(a.id, acc.id);
  });
  const toTxn = (t: SyncTxn): BankTxn | null => {
    const accountId = ids.get(t.accountId) ?? d.accounts.find((x) => x.plaidId === t.accountId)?.id;
    if (!accountId) return null;
    // Plaid: positive is money out. Arrow: positive is money in.
    return { id: `plaid:${t.id}`, accountId, date: t.date, amount: -t.amount, name: t.name, description: t.description, pfc: t.pfc, pending: t.pending, source: "plaid" };
  };
  // Business credit cards in the same connection (Amex, Chase Ink and the like) feed Card spend, not cash.
  const cards = new Map(r.accounts.filter((a) => a.type === "credit").map((a) => [a.id, a]));
  if (cards.size) {
    const provider = /american express|amex/i.test(link.institution) ? "amex" : "bank-card";
    d.finConnections ??= [];
    const detail = `${link.institution}, ${cards.size} card${cards.size === 1 ? "" : "s"}`;
    const c = d.finConnections.find((x) => x.provider === provider && x.mode === "live");
    if (c) { c.syncedAt = link.syncedAt; c.detail = detail; }
    else {
      // A live feed replaces the sample one for the same kind of card.
      d.finConnections = d.finConnections.filter((x) => x.provider !== provider);
      d.spend = d.spend.filter((x) => x.source !== provider || x.id.startsWith("plaid:"));
      d.finConnections.push({ id: `fin-${linkId}-${provider}`, provider, kind: "cards", mode: "live", connectedAt: link.syncedAt, syncedAt: link.syncedAt, detail });
    }
    const goneCard = new Set(r.removed.map((x) => `plaid:${x}`));
    d.spend = d.spend.filter((x) => !goneCard.has(x.id));
    [...r.added, ...r.modified].filter((t) => cards.has(t.accountId)).forEach((t) => {
      const cat = categoryFor(t.pfc, t.name);
      // Card payments and transfers are the bank side of the card; they aren't spend.
      if (cat === "Card payment" || cat === "Transfers" || cat === "Loan payments") return;
      const card = cards.get(t.accountId)!;
      const row: SpendTxn = { id: `plaid:${t.id}`, at: `${t.date}T12:00:00`, merchant: t.name, category: cat === "Uncategorized" ? "Other" : cat, amount: t.amount, card: `${acctName(card)} ··${card.mask ?? ""}`, receipt: false, source: provider };
      const i = d.spend.findIndex((x) => x.id === row.id);
      if (i >= 0) d.spend[i] = { ...row, receipt: d.spend[i].receipt, cardholder: d.spend[i].cardholder };
      else d.spend.push(row);
    });
    d.spend.sort((a, b) => b.at.localeCompare(a.at));
  }
  const gone = new Set(r.removed.map((x) => `plaid:${x}`));
  d.bankTxns = d.bankTxns.filter((t) => !gone.has(t.id));
  [...r.added, ...r.modified].forEach((t) => {
    const n = toTxn(t);
    if (!n) return;
    const i = d.bankTxns!.findIndex((x) => x.id === n.id);
    if (i >= 0) d.bankTxns![i] = { ...n, reviewed: d.bankTxns![i].reviewed };
    else d.bankTxns!.push(n);
  });
  d.bankTxns.sort((a, b) => b.date.localeCompare(a.date));
}

/** When Plaid isn't configured: a connection that behaves like one, with a savings account and a few lines. */
export function addSimulatedLink(d: PracticeData, institution: string) {
  const linkId = uid("lnk");
  d.bankLinks ??= [];
  d.bankTxns ??= [];
  d.bankLinks.push({ id: linkId, institution, mode: "simulated", token: "simulated", syncedAt: new Date().toISOString() });
  const acc: BankAccount = { id: uid("acc"), name: "Business savings", bank: institution, balance: 48250.17, last4: String(1000 + Math.floor(Math.random() * 9000)), source: "simulated", linkId };
  d.accounts.push(acc);
  const at = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
  const lines: Omit<BankTxn, "id" | "accountId" | "source">[] = [
    { date: at(2), amount: 15000, name: "Transfer from Operating", description: "ONLINE TRANSFER FROM OPERATING", pfc: "TRANSFER_IN/TRANSFER_IN_ACCOUNT_TRANSFER" },
    { date: at(9), amount: 162.4, name: "Interest paid", description: "INTEREST PAYMENT", pfc: "INCOME/INCOME_INTEREST_EARNED" },
    { date: at(21), amount: -4200, name: "Quarterly estimated tax", description: "IRS USATAXPYMT", pfc: "GOVERNMENT_AND_NON_PROFIT/GOVERNMENT_AND_NON_PROFIT_TAX_PAYMENT" },
  ];
  lines.forEach((l, i) => d.bankTxns!.push({ id: `${linkId}-${i}`, accountId: acc.id, source: "simulated", ...l }));
  d.bankTxns.sort((a, b) => b.date.localeCompare(a.date));
  return linkId;
}

export function dropLink(d: PracticeData, linkId: string) {
  const accs = new Set(d.accounts.filter((a) => a.linkId === linkId).map((a) => a.id));
  d.accounts = d.accounts.filter((a) => !accs.has(a.id));
  d.bankTxns = (d.bankTxns ?? []).filter((t) => !accs.has(t.accountId));
  d.bankLinks = (d.bankLinks ?? []).filter((l) => l.id !== linkId);
  const cardFeeds = (d.finConnections ?? []).filter((c) => c.id.startsWith(`fin-${linkId}-`));
  d.finConnections = (d.finConnections ?? []).filter((c) => !cardFeeds.includes(c));
  d.spend = d.spend.filter((x) => !(x.id.startsWith("plaid:") && cardFeeds.some((c) => c.provider === x.source)));
}
