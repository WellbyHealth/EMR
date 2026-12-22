import type { SpecialtyId } from "./types";

/**
 * Short patient links (what staff texts out): /pay/p12.ms, /book/p12.ms, /intake/ap40.ms, /msg/p12.ms, /p/p12.ms.
 * The suffix names the sample practice so a link opened on a fresh phone lands in the right demo.
 */
export const LINK_KINDS = ["p", "book", "pay", "intake", "msg"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

const CODE: Record<SpecialtyId, string> = { "primary-care": "pc", dermatology: "de", "med-spa": "ms", "functional-medicine": "fm", veterinary: "vt", "surgery-center": "sc", "eye-care": "ey", "spine-ortho": "so", dental: "dn", podiatry: "pd" };
const FROM_CODE = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k])) as Record<string, SpecialtyId>;

export const encodeRef = (id: string, s: SpecialtyId) => `${id}.${CODE[s]}`;

export function decodeRef(ref: string | undefined): { id: string | null; specialty: SpecialtyId | null } {
  if (!ref) return { id: null, specialty: null };
  const m = decodeURIComponent(ref).match(/^([a-z0-9]{2,24})(?:\.([a-z]{2}))?$/i);
  if (!m) return { id: null, specialty: null };
  return { id: m[1], specialty: (m[2] && FROM_CODE[m[2].toLowerCase()]) || null };
}

/** Where a short link lands inside the patient app. */
export function portalTarget(kind: LinkKind, ref?: string) {
  const { id, specialty } = decodeRef(ref);
  const q = new URLSearchParams();
  if (specialty) q.set("specialty", specialty);
  if (kind === "intake" && id) q.set("intake", id);
  else if (id) q.set("p", id);
  if (kind === "book" || kind === "pay") q.set("tab", kind);
  if (kind === "msg") q.set("tab", "messages");
  q.set("via", "link");
  const s = q.toString();
  return `/portal${s ? `?${s}` : ""}`;
}

/** Full short link for a text or email. Uses the current site, so preview deployments send working links. */
export function shortLink(kind: LinkKind, id: string, s: SpecialtyId) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/${kind}/${encodeRef(id, s)}`;
}
