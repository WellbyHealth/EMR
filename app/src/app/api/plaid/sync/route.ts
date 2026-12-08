import { NextResponse } from "next/server";
import { plaid, PlaidError, plaidStatus, unseal, type PlaidAccount, type PlaidTxn } from "@/lib/plaid-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

type Sync = { added: PlaidTxn[]; modified: PlaidTxn[]; removed: { transaction_id: string }[]; next_cursor: string; has_more: boolean; transactions_update_status?: string };

// Balances plus new, changed and removed transactions since the last cursor (Plaid /transactions/sync).
export async function POST(request: Request) {
  if (plaidStatus().mode === "off") return NextResponse.json({ ok: false, ...plaidStatus() }, { status: 400 });
  const limit = rateLimit(request, "plaid-sync", 20, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Syncing too often. Try again in a minute." }, { status: 429 });
  let b: { token?: unknown; cursor?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const item = unseal(b.token);
  if (!item) return NextResponse.json({ ok: false, reason: "This bank connection has expired. Connect it again." }, { status: 401 });
  let cursor = typeof b.cursor === "string" && b.cursor.length < 2000 ? b.cursor : undefined;
  try {
    // Balances: /accounts/balance/get is real-time; fall back to cached balances if the institution can't do it.
    let accounts: PlaidAccount[];
    let institution: string | null = null;
    try {
      accounts = (await plaid<{ accounts: PlaidAccount[] }>("/accounts/balance/get", { access_token: item.accessToken })).accounts;
    } catch {
      accounts = (await plaid<{ accounts: PlaidAccount[] }>("/accounts/get", { access_token: item.accessToken })).accounts;
    }
    try {
      const it = await plaid<{ item: { institution_id: string | null } }>("/item/get", { access_token: item.accessToken });
      if (it.item.institution_id) institution = (await plaid<{ institution: { name: string } }>("/institutions/get_by_id", { institution_id: it.item.institution_id, country_codes: ["US"] })).institution.name;
    } catch {}

    const added: PlaidTxn[] = [], modified: PlaidTxn[] = [], removed: string[] = [];
    let status: string | undefined;
    // Page until has_more is false (bounded). If Plaid changes data mid-pagination, restart from the first cursor.
    const start = cursor;
    for (let page = 0, restarts = 0; page < 10; page++) {
      try {
        const r = await plaid<Sync>("/transactions/sync", { access_token: item.accessToken, cursor, count: 250 });
        added.push(...r.added); modified.push(...r.modified); removed.push(...r.removed.map((x) => x.transaction_id));
        cursor = r.next_cursor; status = r.transactions_update_status;
        if (!r.has_more) break;
      } catch (e) {
        if (e instanceof PlaidError && e.code === "TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION" && restarts++ < 2) {
          added.length = modified.length = removed.length = 0; cursor = start; page = -1; continue;
        }
        throw e;
      }
    }
    const slim = (t: PlaidTxn) => ({
      id: t.transaction_id, accountId: t.account_id, amount: t.amount, date: t.date, pending: t.pending,
      name: t.merchant_name || t.counterparties?.[0]?.name || t.name || "Transaction", description: t.name ?? "",
      pfc: t.personal_finance_category ? `${t.personal_finance_category.primary}/${t.personal_finance_category.detailed}` : "",
    });
    return NextResponse.json({
      ok: true, cursor, status, institution,
      accounts: accounts.map((a) => ({ id: a.account_id, name: a.name, officialName: a.official_name ?? null, mask: a.mask, type: a.type, subtype: a.subtype, balance: a.balances.current, available: a.balances.available })),
      added: added.map(slim), modified: modified.map(slim), removed,
    });
  } catch (e) {
    const err = e instanceof PlaidError ? e : new PlaidError("UNKNOWN", "Couldn't sync the bank");
    console.error("[arrow plaid] sync", err.code);
    const relink = err.code === "ITEM_LOGIN_REQUIRED";
    return NextResponse.json({ ok: false, relink, reason: relink ? "The bank needs you to sign in again." : err.message }, { status: err.status });
  }
}
