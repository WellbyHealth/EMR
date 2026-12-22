"use client";

import { useId, useState } from "react";
import { initials } from "@/lib/format";
import { useDialog } from "@/lib/useDialog";
import { lastAiReason, reasonText } from "@/lib/ai-client";
import type { ApptStatus, Channel } from "@/lib/types";
import { Icon } from "./Icon";
import { Sparkline, SparkBars } from "./charts";

export const STATUS_PILL: Record<ApptStatus, string> = { scheduled: "", "checked-in": "peri", "in-room": "warn", done: "ok", "no-show": "bad", cancelled: "bad" };
const STATUS_ICON: Record<ApptStatus, string> = { scheduled: "today", "checked-in": "check", "in-room": "door", done: "check", "no-show": "close", cancelled: "close" };
export const STATUS_LABEL: Record<ApptStatus, string> = { scheduled: "Scheduled", "checked-in": "Checked in", "in-room": "In room", done: "Done", "no-show": "No-show", cancelled: "Cancelled" };
export function StatusPill({ s }: { s: ApptStatus }) {
  return <span className={`pill ${STATUS_PILL[s]}`}><Icon name={STATUS_ICON[s]} size={12} /> {STATUS_LABEL[s]}</span>;
}
/** Plain-language label for any status word in the data ("needs approval" → "Needs approval", "prior-auth" → "Prior auth"). */
export const label = (s: string) => { const t = s.replace(/-/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };

// Avatar tints from the brand palette (logo blue, lavender, pink, sky, ink), so initials never introduce off-brand colors.
const AV_COLORS = [["var(--tint)", "var(--act)"], ["var(--lav)", "var(--lav-ink)"], ["var(--blush)", "var(--plum)"], ["var(--sky)", "var(--sky-ink)"], ["var(--cream)", "var(--ink)"]];

// Demo headshots (fictional people, generated for the sample data): 10 per sex, ordered youngest to oldest.
// A patient gets the portrait nearest their age, nudged by a name hash so neighbors in a list rarely share a face.
type FaceOf = { name: string; age: number; sex: "F" | "M"; pet?: { species: string; breed: string } };
// Pet portraits (fictional animals, generated in FLORA in the same studio style): one per breed in the vet sample data,
// two for the breeds that repeat most (mixed-breed dogs, domestic shorthair cats), picked by name so a list varies.
const PET_PHOTOS: Record<string, string[]> = {
  labrador: ["labrador"], "golden retriever": ["golden-retriever"], "french bulldog": ["french-bulldog"], "german shepherd": ["german-shepherd"],
  beagle: ["beagle"], poodle: ["poodle"], "maine coon": ["maine-coon"], siamese: ["siamese"], ragdoll: ["ragdoll"],
  "mixed breed": ["mixed-dog-1", "mixed-dog-2"], "domestic shorthair": ["shorthair-1", "shorthair-2"],
};
export function petPhoto(name: string, pet: { species: string; breed: string }): string | null {
  const set = PET_PHOTOS[pet.breed.toLowerCase()] ?? (pet.species === "Cat" ? PET_PHOTOS["domestic shorthair"] : pet.species === "Dog" ? PET_PHOTOS["mixed breed"] : null);
  if (!set) return null;
  const h = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  return `/pets/${set[h % set.length]}.webp`;
}
export function facePhoto(p: FaceOf): string | null {
  if (p.pet) return petPhoto(p.name, p.pet);
  const h = [...p.name].reduce((s, c) => s + c.charCodeAt(0), 0);
  const base = p.age < 30 ? 0 : p.age < 35 ? 1 : p.age < 40 ? 2 : p.age < 45 ? 3 : p.age < 50 ? 4 : p.age < 55 ? 5 : p.age < 60 ? 6 : p.age < 65 ? 7 : p.age < 70 ? 8 : 9;
  const band = Math.min(9, Math.max(0, base + ((h % 3) - 1)));
  return `/faces/${p.sex === "F" ? "f" : "m"}-${String(band + 1).padStart(2, "0")}.webp`;
}

// Clinician headshots (fictional people, generated for the sample practices in the same studio style as the patient set):
// one per provider in lib/specialties.ts, keyed by name. A clinician without a portrait falls back to initials.
const CLINICIAN_FACES = new Set([
  "sarah-lee", "robert-milstone", "jess-moreno", "elena-ortiz", "james-whitfield", "kara-benson", "kayla-brooks", "priya-nair", "mia-torres",
  "anjali-shah", "ben-lund", "talia-green", "carmen-reyes", "will-archer", "jamie-lin", "miriam-kessler", "paul-okonjo", "iris-albers",
]);
// The eye practice's clinicians reuse portraits from the same generated set.
const FACE_FILE: Record<string, string> = { "nadia-rahman": "anjali-shah", "thomas-keller": "james-whitfield", "lucia-marin": "carmen-reyes", "evan-brandt": "will-archer" };
export function clinicianPhoto(name: string): string | null {
  const slug = name.replace(/^(Dr\.?|Coach)\s+/i, "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  const file = FACE_FILE[slug] ?? slug;
  return CLINICIAN_FACES.has(file) ? `/clinicians/${file}.webp` : null;
}
/** Initials for a clinician, ignoring the title ("Dr. Sarah Lee" → "SL"). */
export const clinicianInitials = (name: string) => initials(name.replace(/^(Dr\.?|Coach)\s+/i, ""));

/** Circular clinician portrait for any list of providers; initials in the provider's color when there is no photo. */
export function ClinicianAvatar({ name, color, size, className = "av" }: { name: string; color?: string; size?: "lg" | "sm"; className?: string }) {
  const [broken, setBroken] = useState(false);
  const src = broken ? null : clinicianPhoto(name);
  const cls = `${className} ${size ?? ""}`.trim();
  if (src) return <span className={`${cls} photo`}><img src={src} alt="" width={64} height={64} loading="lazy" decoding="async" onError={() => setBroken(true)} /></span>;
  const style = color ? { background: `color-mix(in srgb, ${color} 18%, var(--bg-card, #fff))`, color: `color-mix(in srgb, ${color} 85%, var(--ink, #000))` } : undefined;
  return <span className={cls} style={style}>{clinicianInitials(name)}</span>;
}

export function Avatar({ name, size, patient }: { name: string; size?: "lg"; patient?: FaceOf }) {
  const h = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AV_COLORS.length;
  const [bg, fg] = AV_COLORS[h];
  const [broken, setBroken] = useState(false);
  const src = patient && !broken ? facePhoto(patient) : null;
  if (src) return <span className={`av photo ${size ?? ""}`}><img src={src} alt="" width={64} height={64} loading="lazy" decoding="async" onError={() => setBroken(true)} /></span>;
  return <span className={`av ${size ?? ""}`} style={{ background: bg, color: fg }}>{initials(name)}</span>;
}

export function AiChip({ label = "AI" }: { label?: string }) {
  return <span className="ai-chip">{label}</span>;
}

const CH: Record<Channel, [string, string]> = {
  sms: ["Text", "peri"], whatsapp: ["WhatsApp", "ok"], email: ["Email", "teal"], call: ["Call", "warn"], voicemail: ["Voicemail", "plum"],
  portal: ["Portal", "peri"], chat: ["Web chat", "teal"], instagram: ["Instagram", "plum"], note: ["Internal", "warn"],
};
export const CHANNEL_ICON: Record<Channel, string> = {
  sms: "sms", whatsapp: "whatsapp", email: "email", call: "phone", voicemail: "voicemail", portal: "phoneapp", chat: "chat", instagram: "instagram", note: "note",
};
export function ChannelPill({ ch }: { ch: Channel }) {
  const [l, c] = CH[ch];
  return <span className={`pill ${c}`}><Icon name={CHANNEL_ICON[ch]} className="ico pill-ico" size={12} />{l}</span>;
}
export const channelLabel = (ch: Channel) => CH[ch][0];

/** A stat tile. `trend` (oldest first, ending on this value) draws a small line, or columns with `bars`, beside the number. */
export function Kpi({ label, value, delta, up, tone, icon, trend, bars, trendTone }: { label: string; value: string; delta?: string; up?: boolean; tone?: string; icon?: string; trend?: number[]; bars?: boolean; trendTone?: "brand" | "ok" | "warn" | "bad" }) {
  return (
    <div className={`card kpi ${trend ? "has-trend" : ""}`}>
      <span className="l row" style={{ gap: 8 }}>{tone && <span className={`tico t-${tone}`} aria-hidden="true"><Icon name={icon ?? "dollar"} size={14} /></span>}{label}</span>
      {trend && trend.length > 1 ? <span className="kpi-vr"><span className="v">{value}</span>{bars ? <SparkBars pts={trend} w={88} h={30} tone={trendTone} /> : <Sparkline pts={trend} w={92} h={30} tone={trendTone === "bad" ? "bad" : "mute"} />}</span> : <span className="v">{value}</span>}
      {delta && <span className={`d ${up === undefined ? "muted" : up ? "up" : "down"}`}>{delta}</span>}
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="phead">
      <div>
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {children && <div className="row wrap">{children}</div>}
    </div>
  );
}

export function Drawer({ title, onClose, children, footer }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  const id = useId();
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref} tabIndex={-1}>
        <div className="dh">
          <h2 id={id}>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="db">{children}</div>
        {footer && <div className="df">{footer}</div>}
      </div>
    </>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  const id = useId();
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref} tabIndex={-1}>
        <div className="row sb" style={{ marginBottom: 14 }}>
          <h2 id={id}>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </>
  );
}

export function LiveTag({ live }: { live: boolean | null }) {
  if (live === null) return null;
  const why = live ? "Generated live by Claude" : reasonText(lastAiReason());
  return <span className={`pill ${live ? "ok" : ""}`} title={why} aria-label={`${live ? "Live AI" : "Demo AI"}: ${why}`}>{live ? "Live AI" : lastAiReason() && lastAiReason() !== "no-key" ? "Sample answer" : "Demo AI"}</span>;
}

/** One empty-state pattern for every list: what is (not) here, why, and the next step. */
// Spot art for the empty states people see most (FLORA, soft clay in Arrow's periwinkle and lavender): public/spots/<art>.webp.
export type SpotArt = "caught-up" | "inbox" | "notes" | "care" | "send" | "search" | "error" | "lab"
  | "calendar" | "pill" | "box" | "syringe" | "surgery" | "or-open" | "coins" | "shield";
export function EmptyState({ icon, art, title, hint, action }: { icon?: string; art?: SpotArt; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className={`empty-state ${art ? "has-art" : ""}`}>
      {art ? <span className="es-art"><img src={`/spots/${art}.webp`} alt="" width={96} height={96} decoding="async" /></span>
        : icon && <span className="es-ico"><Icon name={icon} size={20} /></span>}
      <div className="b">{title}</div>
      {hint && <p className="small muted">{hint}</p>}
      {action}
    </div>
  );
}
