import type { Payment, PracticeData } from "./types";
import { TAKE_FIXED_DEFAULT, TAKE_RATE_DEFAULT } from "./fees";

/** Shared money math so Today, Owner view, Finance and Payments always agree. */
export const DAY = 86400000;

export function inLast(iso: string, days: number, now = Date.now()) {
  const t = new Date(iso).getTime();
  return t > now - days * DAY && t <= now;
}

export function paymentsLast(d: PracticeData, days: number, now = Date.now()) {
  return d.payments.filter((p) => inLast(p.at, days, now));
}

export function revenueLast(d: PracticeData, days: number, now = Date.now()) {
  return paymentsLast(d, days, now).reduce((s, p) => s + p.amount, 0);
}

/** Expenses for the window: card spend in the window plus approved or paid bills that fell due in it. */
export function expensesLast(d: PracticeData, days: number, now = Date.now()) {
  const spend = d.spend.filter((x) => inLast(x.at, days, now)).reduce((s, x) => s + x.amount, 0);
  const bills = d.bills.filter((b) => b.status !== "needs approval" && inLast(b.due, days, now)).reduce((s, b) => s + b.amount, 0);
  return spend + bills;
}

/** Card payments carry the processing fee; insurance remittances (ERA/ACH) don't. */
export const isCard = (p: Payment) => p.method !== "Insurance (ERA)";

export function processingFee(pays: Payment[]) {
  const card = pays.filter(isCard);
  return card.reduce((s, p) => s + p.amount * TAKE_RATE_DEFAULT + TAKE_FIXED_DEFAULT, 0);
}

export function cardVolume(pays: Payment[]) {
  return pays.filter(isCard).reduce((s, p) => s + p.amount, 0);
}
