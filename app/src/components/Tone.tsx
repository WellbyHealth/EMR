import { Fragment, type ReactNode } from "react";
import { Icon } from "./Icon";

/* One colour per kind of clinical item, always paired with an icon and a word. */
export type Tone = "cond" | "alert" | "med" | "lab" | "note" | "bill" | "ok" | "warn" | "info";

export const TONE_ICON: Record<Tone, string> = {
  cond: "pulse", alert: "alert", med: "pill", lab: "lab", note: "note", bill: "dollar", ok: "check", warn: "clock", info: "user",
};

/** A small tinted square with an icon, placed before a heading or a row. */
export function TIco({ tone, icon, size = 14 }: { tone: Tone; icon?: string; size?: number }) {
  return <span className={`tico t-${tone}`} aria-hidden="true"><Icon name={icon ?? TONE_ICON[tone]} size={size} /></span>;
}

/** A section heading with its tinted icon. */
export function TH({ tone, icon, children, as = "h4" }: { tone: Tone; icon?: string; children: ReactNode; as?: "h2" | "h3" | "h4" }) {
  const T = as;
  return <T className="th"><TIco tone={tone} icon={icon} size={as === "h2" ? 15 : 13} />{children}</T>;
}

/* Numbers with an optional unit, e.g. 138/86, 7.4%, 38.6 °C, 28.4 kg, 92 bpm, 1,240. */
const VAL = /((?<![A-Za-z0-9.])\d[\d,]*(?:[./]\d+)?(?:\s?(?:%|°\s?[CF]|mmHg|mg\/dL|ng\/mL|mIU\/L|mg|mcg|kg|lb|lbs|bpm|ml|mL|units?|weeks?|days?|months?|years?|yr|y))?(?![A-Za-z0-9]))/g;

/** Text with measured values picked out in the brand colour. */
export function HlText({ text }: { text: string }) {
  const parts = text.split(VAL);
  return <>{parts.map((s, i) => (i % 2 ? <mark key={i} className="hv">{s}</mark> : <Fragment key={i}>{s}</Fragment>))}</>;
}

/** Tone and icon for a work area, used for task and activity rows. */
export function moduleTone(m: string): { tone: Tone; icon: string } {
  const k = m.toLowerCase();
  if (/result|lab/.test(k)) return { tone: "lab", icon: "lab" };
  if (/note|chart|scribe/.test(k)) return { tone: "note", icon: "note" };
  if (/pharm|rx|refill/.test(k)) return { tone: "med", icon: "pill" };
  if (/bill|rcm|payment|finance|claim/.test(k)) return { tone: "bill", icon: "dollar" };
  if (/schedul|book/.test(k)) return { tone: "warn", icon: "today" };
  if (/inbox|message|chat/.test(k)) return { tone: "info", icon: "inbox" };
  if (/urgent|alert/.test(k)) return { tone: "alert", icon: "alert" };
  if (/growth|crm|owner|campaign/.test(k)) return { tone: "ok", icon: "owner" };
  return { tone: "info", icon: "check" };
}

const PILL: Partial<Record<Tone, string>> = { lab: "lab", note: "notec", med: "med", bill: "bill", warn: "warn", alert: "alert", ok: "ok", cond: "cond", info: "peri" };
/** A work-area pill with its icon and colour. */
export function ModulePill({ m }: { m: string }) {
  const t = moduleTone(m);
  return <span className={`pill ${PILL[t.tone] ?? ""}`}><Icon name={t.icon} size={12} /> {m}</span>;
}
