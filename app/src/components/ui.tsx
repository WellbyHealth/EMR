"use client";

import { initials } from "@/lib/format";
import type { ApptStatus, Channel } from "@/lib/types";

export const STATUS_PILL: Record<ApptStatus, string> = { scheduled: "", "checked-in": "peri", "in-room": "warn", done: "ok", "no-show": "bad", cancelled: "bad" };

const AV_COLORS = [["#eef0ff", "#473ab7"], ["#fde7f1", "#a64c88"], ["#e3efec", "#0b413b"], ["#fbf0dc", "#b7700e"], ["#efe8dc", "#261703"]];

export function Avatar({ name, size }: { name: string; size?: "lg" }) {
  const h = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AV_COLORS.length;
  const [bg, fg] = AV_COLORS[h];
  return <span className={`av ${size ?? ""}`} style={{ background: bg, color: fg }}>{initials(name)}</span>;
}

export function AiChip({ label = "AI" }: { label?: string }) {
  return <span className="ai-chip">✦ {label}</span>;
}

const CH: Record<Channel, [string, string]> = {
  sms: ["Text", "peri"], email: ["Email", "teal"], call: ["Call", "warn"], voicemail: ["Voicemail", "plum"], portal: ["Portal", "ok"], note: ["Internal", "warn"], chat: ["Web chat", "peri"],
};
export function ChannelPill({ ch }: { ch: Channel }) {
  const [l, c] = CH[ch];
  return <span className={`pill ${c}`}>{l}</span>;
}
export const channelLabel = (ch: Channel) => CH[ch][0];

export function Kpi({ label, value, delta, up }: { label: string; value: string; delta?: string; up?: boolean }) {
  return (
    <div className="card kpi">
      <span className="l">{label}</span>
      <span className="v">{value}</span>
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
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true">
        <div className="dh">
          <h2>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="db">{children}</div>
        {footer && <div className="df">{footer}</div>}
      </div>
    </>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true">
        <div className="row sb" style={{ marginBottom: 14 }}>
          <h2>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </>
  );
}

export function LiveTag({ live }: { live: boolean | null }) {
  if (live === null) return null;
  return <span className={`pill ${live ? "ok" : ""}`} title={live ? "Generated live by Claude" : "AI keys not configured; showing a canned response"}>{live ? "Live AI" : "Demo AI"}</span>;
}
