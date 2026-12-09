import { reconcile } from "./bankfeed";
import { cardConnections, finProvider, nextPayroll, payrollConnection, pnl } from "./finconnect";
import { SPECIALTIES } from "./specialties";
import { date, isToday, money, time } from "./format";
import type { PracticeData } from "./types";

/** Compact, plain-text view of the practice used as context for Ask Anna. Sample data only. */
export function snapshot(d: PracticeData): string {
  const cfg = SPECIALTIES[d.specialty];
  const pname = (id: string) => d.patients.find((p) => p.id === id)?.name ?? "Unknown";
  const prov = (id: string) => d.providers.find((p) => p.id === id)?.name ?? "";
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const monthAgo = now - 30 * 86400000;
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

  const today = d.appointments.filter((a) => isToday(a.start)).sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = d.appointments.filter((a) => new Date(a.start).getTime() > now && !isToday(a.start) && a.status === "scheduled").length;
  const payWeek = d.payments.filter((p) => new Date(p.at).getTime() > weekAgo);
  const payMonth = d.payments.filter((p) => new Date(p.at).getTime() > monthAgo);
  const byMethod: Record<string, number> = {};
  payMonth.forEach((p) => (byMethod[p.method] = (byMethod[p.method] ?? 0) + p.amount));
  const lapsed = d.patients.filter((p) => p.status === "lapsed");
  const balances = d.patients.filter((p) => p.balance > 0).sort((a, b) => b.balance - a.balance);
  const sources: Record<string, number> = {};
  d.appointments.filter((a) => new Date(a.start).getTime() > weekAgo).forEach((a) => (sources[a.source] = (sources[a.source] ?? 0) + 1));

  const lines: string[] = [];
  lines.push(`PRACTICE: ${d.practice} (${cfg.name}, ${d.kind === "insurance" ? "insurance-based" : d.kind === "vet" ? "veterinary" : "cash-pay"}). Today is ${new Date().toDateString()}.`);
  lines.push(`PROVIDERS: ${d.providers.map((p) => `${p.name} (${p.role})`).join("; ")}`);
  lines.push(`\nTODAY'S SCHEDULE (${today.length} visits):`);
  today.forEach((a) => lines.push(`- ${time(a.start)} ${pname(a.patientId)}, ${a.type}, ${prov(a.providerId)}, status ${a.status}, booked via ${a.source}`));
  lines.push(`Upcoming booked visits after today (next 14 days): ${upcoming}`);
  lines.push(`Booking sources last 7 days: ${Object.entries(sources).map(([k, v]) => `${k} ${v}`).join(", ")}`);

  lines.push(`\nREVENUE: collected last 7 days ${money(sum(payWeek.map((p) => p.amount)))}; last 30 days ${money(sum(payMonth.map((p) => p.amount)))}.`);
  lines.push(`By method (30 days): ${Object.entries(byMethod).map(([k, v]) => `${k} ${money(v)}`).join(", ")}`);
  lines.push(`Patient balances outstanding: ${money(sum(balances.map((p) => p.balance)))} across ${balances.length}. Largest: ${balances.slice(0, 5).map((p) => `${p.name} ${money(p.balance)}`).join(", ")}`);

  if (d.claims.length) {
    const by: Record<string, number> = {};
    d.claims.forEach((c) => (by[c.status] = (by[c.status] ?? 0) + 1));
    lines.push(`\nCLAIMS: ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(", ")}. A/R open (submitted) ${money(sum(d.claims.filter((c) => c.status === "submitted").map((c) => c.billed)))}.`);
    d.claims.filter((c) => c.status === "denied").forEach((c) => lines.push(`- Denied ${c.id} ${pname(c.patientId)} ${c.payer} ${money(c.billed)}: ${c.denialReason}. ${c.aiNote ?? ""}`));
    d.claims.filter((c) => c.status === "prior-auth").forEach((c) => lines.push(`- Prior auth pending ${c.id} ${pname(c.patientId)} ${c.payer}`));
  }

  const members = d.patients.filter((p) => p.membership);
  if (members.length) lines.push(`\nMEMBERSHIPS: ${members.length} active members. ${Object.entries(members.reduce<Record<string, number>>((a, p) => ((a[p.membership!] = (a[p.membership!] ?? 0) + 1), a), {})).map(([k, v]) => `${k}: ${v}`).join("; ")}`);

  lines.push(`\nPATIENTS: ${d.patients.length} total, ${d.patients.filter((p) => p.status === "new").length} new, ${lapsed.length} lapsed (no visit 6+ months): ${lapsed.map((p) => `${p.name} (last ${p.lastVisit ? date(p.lastVisit) : "n/a"})`).join(", ")}`);
  lines.push(`Top lifetime value: ${[...d.patients].sort((a, b) => b.ltv - a.ltv).slice(0, 5).map((p) => `${p.name} ${money(p.ltv)}`).join(", ")}`);
  const probCount: Record<string, number> = {};
  d.patients.forEach((p) => p.problems.forEach((x) => (probCount[x.label] = (probCount[x.label] ?? 0) + 1)));
  lines.push(`Common problems: ${Object.entries(probCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`);

  const open = d.threads.filter((t) => t.status === "open");
  lines.push(`\nINBOX: ${open.length} open threads (${open.filter((t) => t.unread).length} unread, ${open.filter((t) => t.priority === "high").length} high priority):`);
  open.forEach((t) => lines.push(`- ${pname(t.patientId)} [${t.messages[t.messages.length - 1].channel}] "${t.subject}" assigned to ${t.assignee}${t.priority === "high" ? " HIGH PRIORITY" : ""}`));

  lines.push(`\nCRM CAMPAIGNS: ${d.campaigns.map((c) => `${c.name} (${c.status}, audience ${c.audience}${c.stats ? `, booked ${c.stats.booked}, revenue ${money(c.stats.revenue)}` : ""})`).join("; ")}`);

  lines.push(`\nPRESCRIPTIONS: ${d.prescriptions.map((r) => `${pname(r.patientId)}: ${r.drug} (${r.status})`).join("; ")}`);
  lines.push(`DISPENSARY: ${d.orders.length} orders, ${money(sum(d.orders.filter((o) => o.status !== "recommended").map((o) => o.total)))} sold. Low stock: ${d.products.filter((p) => p.stock < 10).map((p) => `${p.name} (${p.stock})`).join(", ") || "none"}`);

  lines.push(`\nFINANCE: bank ${d.accounts.map((a) => `${a.name} ${money(a.balance)}`).join(", ")}.`);
  {
    const r = [...reconcile(d).entries()];
    const review = r.filter(([, x]) => x.status === "review").map(([id, x]) => { const t = d.bankTxns!.find((y) => y.id === id)!; return `${t.name} ${t.amount > 0 ? "+" : "-"}${money(Math.abs(t.amount), true)} (${x.hint})`; });
    if (r.length) lines.push(`Bank feed (Plaid): ${r.length} lines in 30 days, ${r.filter(([, x]) => x.status !== "review").length} reconciled to payouts, remits and bills. Needs review: ${review.join("; ") || "none"}.`);
  }
  lines.push(`Bills: ${d.bills.map((b) => `${b.vendor} ${money(b.amount, true)} due ${date(b.due)} (${b.status})`).join("; ")}`);
  const pl = pnl(d, 30);
  const cards = cardConnections(d).map((c) => `${finProvider(c.provider).name}${c.mode === "sample" ? " (sample)" : ""}`).join(", ") || "none";
  lines.push(`Card spend, 30 days: ${money(pl.cardTotal, true)} across ${cards}; by category ${pl.cards.map((c) => `${c.category} ${money(c.amount)}`).join(", ")}. ${d.spend.filter((s) => !s.receipt).length} charges missing receipts.`);
  const pc = payrollConnection(d), np = nextPayroll(d);
  lines.push(`Payroll (${pc ? `${finProvider(pc.provider).name}${pc.mode === "sample" ? ", sample" : ""}` : "not connected"}), 30 days: ${money(pl.payroll.total)} (wages ${money(pl.payroll.gross)}, employer taxes ${money(pl.payroll.employerTaxes)}, benefits ${money(pl.payroll.benefits)})${np ? `; next run ${date(np.checkDate)} ${money(np.gross + np.employerTaxes + np.benefits)}` : ""}.`);
  lines.push(`P&L, 30 days: revenue ${money(pl.revenue)}, expenses ${money(pl.expenses)}, net ${money(pl.net)} (${pl.margin.toFixed(1)}% margin).`);
  return lines.join("\n");
}
