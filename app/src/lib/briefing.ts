import { isToday, money, time } from "./format";
import { openSlots } from "./slots";
import type { PracticeData } from "./types";

// Cut a quote at a word boundary and mark the cut, so a line never ends mid-word.
const clip = (s: string, n: number) => s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n)).replace(/[,.;:]$/, "") + "…";

/** Candidate items for the morning briefing, ranked by a simple weight. The AI picks and rewrites; the fallback uses the top ones as-is. */
export function briefingFacts(d: PracticeData) {
  const f: { title: string; detail: string; href: string; module: string; weight: number }[] = [];
  const pname = (id: string) => { const p = d.patients.find((x) => x.id === id); return p ? (p.pet ? `${p.name} (${p.pet.owner})` : p.name) : "a patient"; };
  const open = d.threads.filter((t) => t.status === "open");
  open.filter((t) => t.priority === "high").forEach((t) =>
    f.push({ title: `Urgent: ${t.subject}`, detail: `${pname(t.patientId)} reached out: "${clip(t.messages[t.messages.length - 1]?.body ?? "", 110)}"`, href: `/inbox?t=${t.id}`, module: "Inbox", weight: 100 }));
  const unread = open.filter((t) => t.unread && t.priority !== "high");
  if (unread.length) f.push({ title: `${unread.length} unread messages`, detail: `From ${unread.slice(0, 3).map((t) => pname(t.patientId)).join(", ")}${unread.length > 3 ? " and others" : ""}. Arrow has reply drafts ready.`, href: "/inbox", module: "Inbox", weight: 60 });
  const today = d.appointments.filter((a) => isToday(a.start) && a.status !== "cancelled");
  const upcoming = today.filter((a) => new Date(a.start).getTime() > Date.now() && a.status === "scheduled");
  const newPts = upcoming.filter((a) => /new/i.test(a.type));
  const noIntake = upcoming.filter((a) => !a.intake);
  if (upcoming.length) f.push({ title: `${upcoming.length} visits still ahead today`, detail: `Next is ${pname(upcoming[0].patientId)} at ${time(upcoming[0].start)}.${newPts.length ? ` ${newPts.length} new patients.` : ""}${noIntake.length ? ` ${noIntake.length} haven't finished intake yet.` : ""}`, href: "/schedule", module: "Schedule", weight: 50 });
  const denied = d.claims.filter((c) => c.status === "denied");
  if (denied.length) f.push({ title: `${denied.length} denied claims to fix`, detail: `${money(denied.reduce((s, c) => s + c.billed, 0))} at stake. Arrow drafted a fix for each, including ${pname(denied[0].patientId)}'s ${denied[0].payer} claim (${denied[0].denialReason ?? "denied"}).`, href: "/rcm", module: "Billing", weight: 80 });
  const ready = d.claims.filter((c) => c.status === "ready");
  if (ready.length) f.push({ title: `${ready.length} claims ready to submit`, detail: `${money(ready.reduce((s, c) => s + c.billed, 0))} scrubbed and coded, waiting on one click.`, href: "/rcm", module: "Billing", weight: 55 });
  const bills = d.bills.filter((b) => b.status === "needs approval");
  if (bills.length) f.push({ title: `${bills.length} bills need approval`, detail: `${bills.map((b) => `${b.vendor} ${money(b.amount)}`).slice(0, 3).join(", ")}.`, href: "/finance", module: "Finance", weight: 65 });
  const unsigned = d.patients.flatMap((p) => p.notes.filter((n) => !n.signed && !n.cosign && n.apptId).map((n) => ({ p, n })));
  const toCosign = d.patients.flatMap((p) => p.notes.filter((n) => n.cosign?.status === "pending" && n.apptId).map((n) => ({ p, n })));
  if (unsigned.length) f.push({ title: `${unsigned.length} visit note${unsigned.length > 1 ? "s" : ""} waiting for your signature`, detail: `${unsigned.map((u) => u.p.name).slice(0, 2).join(", ")}. The claim and orders go out when you sign.`, href: `/visit/${unsigned[0].n.apptId}`, module: "Notes", weight: 90 });
  const labsIn = (d.labs ?? []).filter((l) => l.status === "resulted");
  if (labsIn.length) f.push({ title: `${labsIn.length} lab results to review`, detail: `${labsIn.filter((l) => l.abnormal).length} abnormal, including ${labsIn.filter((l) => l.abnormal).map((l) => `${pname(l.patientId)}'s ${l.test}`).slice(0, 1).join("") || "none"}.`, href: "/results", module: "Results", weight: 85 });
  const drafts = d.prescriptions.filter((r) => r.status === "draft");
  if (drafts.length) f.push({ title: `Sign ${drafts.length} prescription${drafts.length > 1 ? "s" : ""}`, detail: `${drafts.slice(0, 2).map((r) => `${r.drug} for ${pname(r.patientId)}`).join("; ")}.`, href: "/pharmacy", module: "Pharmacy", weight: 70 });
  const bal = d.patients.filter((p) => p.balance > 0).sort((a, b) => b.balance - a.balance);
  if (bal.length) f.push({ title: `${money(bal.reduce((s, p) => s + p.balance, 0))} in patient balances`, detail: `${bal.length} people owe a balance; the largest is ${pname(bal[0].id)} at ${money(bal[0].balance)}. Text-to-pay links can go out in one step.`, href: "/rcm", module: "Payments", weight: 45 });
  const lapsed = d.patients.filter((p) => p.status === "lapsed");
  const draftCamp = d.campaigns.find((c) => c.status === "draft");
  if (lapsed.length) f.push({ title: `${lapsed.length} lapsed ${d.kind === "vet" ? "pets" : "patients"} to win back`, detail: draftCamp ? `The "${draftCamp.name}" campaign is drafted and ready to send to ${draftCamp.audience} people.` : "A re-engagement campaign could fill open slots this week.", href: "/crm", module: "Growth", weight: 40 });
  const slots = openSlots(d, new Date(), 1, 30);
  if (slots.length) f.push({ title: `${slots.length} open slots left today`, detail: `First opening is ${slots[0].label}. The chat and voice agents will offer them to waitlisted patients.`, href: "/schedule", module: "Schedule", weight: 35 });
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yKey = y.toDateString();
  const yday = d.payments.filter((p) => new Date(p.at).toDateString() === yKey).reduce((s, p) => s + p.amount, 0);
  f.push({ title: `Collected ${money(yday)} yesterday`, detail: `Cash on hand is ${money(d.accounts.reduce((s, a) => s + a.balance, 0))} across ${d.accounts.length} accounts.`, href: "/owner", module: "Owner", weight: 30 });
  return f;
}

/** Live "Needs you" items, recomputed from current data so counts drop as work gets done. */
export function needsYou(d: PracticeData) {
  const items: { id: string; text: string; module: string; href: string }[] = [];
  const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const urgent = d.threads.filter((t) => t.status === "open" && t.priority === "high");
  const unsigned = d.patients.flatMap((p) => p.notes.filter((n) => !n.signed && !n.cosign && n.apptId).map((n) => ({ p, n })));
  const toCosign = d.patients.flatMap((p) => p.notes.filter((n) => n.cosign?.status === "pending" && n.apptId).map((n) => ({ p, n })));
  if (urgent.length) items.push({ id: "urgent", text: `Answer ${plural(urgent.length, "urgent message")}`, module: "Inbox", href: urgent.length === 1 ? `/inbox?t=${urgent[0].id}` : "/inbox" });
  if (toCosign.length) items.push({ id: "cosign", text: `Attest and cosign ${plural(toCosign.length, "trainee note")}${toCosign.length === 1 ? ` for ${toCosign[0].p.name}, written by ${toCosign[0].n.cosign!.by}` : ""}`, module: "Notes", href: `/visit/${toCosign[0].n.apptId}` });
  if (unsigned.length) items.push({ id: "unsigned", text: `Sign ${plural(unsigned.length, "visit note")}${unsigned.length === 1 ? ` for ${unsigned[0].p.name}` : ""}`, module: "Notes", href: `/visit/${unsigned[0].n.apptId}` });
  const labs = (d.labs ?? []).filter((l) => l.status === "resulted");
  if (labs.length) items.push({ id: "labs", text: `Review ${plural(labs.length, "lab result")}${labs.some((l) => l.abnormal) ? `, ${labs.filter((l) => l.abnormal).length} abnormal` : ""}`, module: "Results", href: "/results" });
  const unread = d.threads.filter((t) => t.status === "open" && t.unread);
  if (unread.length) items.push({ id: "unread", text: `Review ${plural(unread.length, "unread message")}`, module: "Inbox", href: "/inbox" });
  const denied = d.claims.filter((c) => c.status === "denied").length;
  if (denied) items.push({ id: "denied", text: `${plural(denied, "denied claim")} ${denied === 1 ? "has an" : "have"} AI fix${denied === 1 ? "" : "es"} ready`, module: "Billing", href: "/rcm" });
  const ready = d.claims.filter((c) => c.status === "ready").length;
  if (ready) items.push({ id: "ready", text: `Submit ${plural(ready, "clean claim")}`, module: "Billing", href: "/rcm" });
  const bills = d.bills.filter((b) => b.status === "needs approval").length;
  if (bills) items.push({ id: "bills", text: `Approve ${plural(bills, "bill")}`, module: "Finance", href: "/finance" });
  const rx = d.prescriptions.filter((p) => p.status === "draft").length;
  if (rx) items.push({ id: "rx", text: `Sign ${plural(rx, "draft prescription")}`, module: "Pharmacy", href: "/pharmacy" });
  const camp = d.campaigns.find((c) => c.status === "draft");
  if (camp) items.push({ id: `camp-${camp.id}`, text: `Launch "${camp.name}" campaign`, module: "CRM", href: "/crm" });
  const owed = d.patients.filter((p) => p.balance > 0).length;
  if (owed && d.kind !== "insurance") items.push({ id: "balances", text: `Send text-to-pay to ${plural(owed, d.kind === "vet" ? "client" : "patient")} with a balance`, module: "Payments", href: "/rcm" });
  return items;
}
