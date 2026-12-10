import type { Appointment, PracticeData } from "./types";
import { SPECIALTIES } from "./specialties";

export interface Slot { id: string; providerId: string; start: string; minutes: number; label: string }

/** Open slots for a given day (or the next `days` days), at 15-minute steps, skipping lunch and the past. */
export function openSlots(d: PracticeData, from: Date, days = 1, minutes = 30, providerId?: string): Slot[] {
  const out: Slot[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(from);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + i);
    const dow = day.getDay();
    if (dow === 0 || (dow === 6 && d.kind === "insurance")) continue;
    const end = dow === 6 ? 13 * 60 : 17 * 60;
    for (const prov of d.providers) {
      if (providerId && prov.id !== providerId) continue;
      // Surgeons only take cases on their block days; no open slots (for staff or the AI agents) on the other days.
      if (!onBlock(d, prov.id, dow)) continue;
      const busy = d.appointments.filter((a) => a.providerId === prov.id && a.status !== "cancelled" && sameDay(a.start, day)).map((a) => [mins(a.start), mins(a.start) + a.minutes]);
      for (let t = 8 * 60; t + minutes <= end; t += 15) {
        if (t < 13 * 60 && t + minutes > 12 * 60) continue;
        const startD = new Date(day.getTime() + t * 60000);
        if (startD.getTime() < Date.now() + 15 * 60000) continue;
        if (busy.some(([s, e]) => t < e && t + minutes > s)) continue;
        out.push({ id: `${prov.id}-${startD.getTime()}`, providerId: prov.id, start: startD.toISOString(), minutes, label: `${startD.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} ${startD.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} with ${prov.name}` });
        t += minutes - 15;
      }
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

/** True when this provider works this weekday. Only surgery centers set block days; everyone else works every open day. */
export function onBlock(d: PracticeData, providerId: string, dow: number) {
  const block = SPECIALTIES[d.specialty]?.blockDays?.[providerId];
  return !block || block.includes(dow);
}

export const mins = (iso: string) => { const x = new Date(iso); return x.getHours() * 60 + x.getMinutes(); };
export const sameDay = (iso: string, day: Date) => { const x = new Date(iso); return x.getFullYear() === day.getFullYear() && x.getMonth() === day.getMonth() && x.getDate() === day.getDate(); };

export function overlaps(a: Appointment, b: Appointment) {
  const as = new Date(a.start).getTime(), bs = new Date(b.start).getTime();
  return a.providerId === b.providerId && as < bs + b.minutes * 60000 && bs < as + a.minutes * 60000;
}
