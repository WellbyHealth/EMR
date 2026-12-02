import { uid } from "./format";
import type { Payment, PracticeData } from "./types";

/** Record a payment and keep the patient's balance and lifetime value in step with it. */
export function recordPayment(d: PracticeData, p: Omit<Payment, "id" | "at"> & { at?: string }) {
  const pay: Payment = { id: uid("pay"), at: new Date().toISOString(), ...p };
  d.payments.unshift(pay);
  const pt = d.patients.find((x) => x.id === p.patientId);
  if (pt) {
    if (p.method !== "Insurance (ERA)") pt.ltv = Math.round((pt.ltv + p.amount) * 100) / 100;
    if (p.kind === "Balance") pt.balance = Math.max(0, Math.round((pt.balance - p.amount) * 100) / 100);
  }
  return pay;
}
