export const money = (n: number, cents = false) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });

export const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export const date = (iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(iso).toLocaleDateString("en-US", opts);

export const dayKey = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
};

export const isToday = (iso: string) => dayKey(iso) === dayKey(new Date());

export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 0) {
    const f = -s;
    if (f < 3600) return `in ${Math.round(f / 60)}m`;
    if (f < 86400) return `in ${Math.round(f / 3600)}h`;
    return `in ${Math.round(f / 86400)}d`;
  }
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)}d ago`;
  return date(iso, { month: "short", day: "numeric", year: "numeric" });
}

export const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** CMS-style signature name: printed name plus professional designation, e.g. "Sarah Lee, MD". */
export const signatureName = (p: { name: string; role: string }) => {
  const cred = p.role.split(",")[0].trim();
  const name = p.name.replace(/^Dr\.?\s+/, "");
  return /^[A-Z]{2,5}$/.test(cred) ? `${name}, ${cred}` : p.name;
};

/** The printed line CMS asks for on an electronic signature: "Electronically signed by", name, designation, date and time. */
export const signatureLine = (by: string, at?: string) =>
  `Electronically signed by ${by}${at ? ` on ${date(at, { month: "short", day: "numeric", year: "numeric" })} at ${time(at)}` : ""}`;
