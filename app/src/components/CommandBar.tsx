"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useDialog } from "@/lib/useDialog";
import { SPECIALTIES } from "@/lib/specialties";
import { Icon } from "./Icon";
import { Avatar } from "./ui";

type Item = { id: string; group: string; label: string; sub?: string; icon?: string; patient?: string; keys?: string; run: () => void };

const RECENT_KEY = "arrow:recent-patients";
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; } };

/** Screens reachable with "g" then a letter, as in Linear. */
export const GO: { key: string; href: string; label: string; icon: string }[] = [
  { key: "t", href: "/", label: "Today", icon: "today" },
  { key: "i", href: "/inbox", label: "Inbox", icon: "inbox" },
  { key: "s", href: "/schedule", label: "Schedule", icon: "schedule" },
  { key: "p", href: "/patients", label: "Patients", icon: "patients" },
  { key: "r", href: "/results", label: "Results", icon: "lab" },
  { key: "x", href: "/pharmacy", label: "Prescriptions and dispensary", icon: "pharmacy" },
  { key: "b", href: "/rcm", label: "Billing", icon: "rcm" },
  { key: "d", href: "/idr", label: "IDR disputes", icon: "flag" },
  { key: "k", href: "/optimize", label: "Coding and charges", icon: "claim" },
  { key: "f", href: "/finance", label: "Finance", icon: "finance" },
  { key: "g", href: "/crm", label: "Growth", icon: "crm" },
  { key: "o", href: "/owner", label: "Owner view", icon: "owner" },
  { key: "c", href: "/care", label: "Care management", icon: "heart" },
  { key: "e", href: "/referrals", label: "Referrals and faxes", icon: "fax" },
  { key: "v", href: "/inventory", label: "Inventory", icon: "box" },
  { key: "m", href: "/team", label: "Team", icon: "team" },
];

/** One box for patients, screens, actions and questions for Arrow. Opens with ⌘K. */
export function CommandBar({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <Palette onClose={onClose} />;
}

function Palette({ onClose }: { onClose: () => void }) {
  const { data, specialty, ask, setAskOpen } = useStore();
  const router = useRouter();
  const ref = useDialog<HTMLDivElement>(onClose);
  const [q, setQ] = useState("");
  const [hl, setHl] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const cfg = SPECIALTIES[specialty];
  const pWord = cfg.kind === "vet" ? "pet" : cfg.patientWord;

  const items = useMemo<Item[]>(() => {
    const s = q.trim().toLowerCase();
    const go = (href: string) => () => { router.push(href); onClose(); };
    const match = (t: string) => !s || t.toLowerCase().includes(s);
    const recent = readRecent().map((id) => data.patients.find((p) => p.id === id)).filter(Boolean) as typeof data.patients;
    const patients = s
      ? data.patients.filter((p) => p.name.toLowerCase().includes(s) || p.pet?.owner.toLowerCase().includes(s) || p.phone.includes(s) || p.memberId?.toLowerCase().includes(s)).slice(0, 6)
      : recent.slice(0, 5);
    const out: Item[] = patients.map((p) => ({
      id: `p-${p.id}`, group: s ? `${pWord[0].toUpperCase()}${pWord.slice(1)}s` : "Recent", label: p.name, patient: p.name,
      sub: p.pet ? `${p.pet.breed} · Owner ${p.pet.owner}` : `${p.age}${p.sex} · ${p.payer}${p.allergies.length ? ` · Allergies: ${p.allergies.join(", ")}` : ""}`,
      run: go(`/patients/${p.id}`),
    }));
    const first = patients[0];
    const actions: Item[] = [
      { id: "a-ask", group: "Actions", label: "Ask Anna", icon: "ask", keys: "⌘J", run: () => { onClose(); setAskOpen(true); } },
      { id: "a-book", group: "Actions", label: "New appointment", icon: "plus", run: go(first ? `/schedule?book=${first.id}` : "/schedule") },
      { id: "a-msg", group: "Actions", label: "New message", icon: "send", run: go(first ? `/inbox?p=${first.id}` : "/inbox") },
      { id: "a-rx", group: "Actions", label: "New prescription", icon: "pill", run: go(first ? `/pharmacy?new=${first.id}` : "/pharmacy") },
      { id: "a-results", group: "Actions", label: "Review lab results", icon: "lab", run: go("/results") },
      { id: "a-imaging", group: "Actions", label: "Order imaging", icon: "image", run: go(first ? `/results?tab=imaging&new=${first.id}` : "/results?tab=imaging") },
      { id: "a-referral", group: "Actions", label: "New referral", icon: "fax", run: go(first ? `/referrals?new=${first.id}` : "/referrals") },
      { id: "a-faxes", group: "Actions", label: "File faxes", icon: "fax", run: go("/referrals") },
      { id: "a-clock", group: "Actions", label: "Clock in or out", icon: "clock", run: go("/team?tab=pay") },
      { id: "a-invite", group: "Actions", label: "Invite a team member", icon: "team", run: go("/team") },
      ...(data.kind === "insurance" ? [{ id: "a-denials", group: "Actions", label: "Fix denied claims", icon: "claim", run: go("/rcm") }] : []),
      { id: "a-setup", group: "Actions", label: "Integrations and settings", icon: "settings", run: go("/settings") },
      { id: "a-billing", group: "Actions", label: "Plan and billing", icon: "finance", run: go("/billing") },
    ].filter((a) => match(a.label));
    const screens: Item[] = GO.filter((g) => match(g.label)).map((g) => ({ id: `s-${g.key}`, group: "Go to", label: g.label, icon: g.icon, keys: `G ${g.key.toUpperCase()}`, run: go(g.href) }));
    const asking: Item[] = s.length > 2 ? [{ id: "q", group: "Ask Anna", label: `“${q.trim()}”`, sub: "Answer from your practice data", icon: "ask", run: () => { onClose(); ask(q.trim()); } }] : [];
    return [...out, ...(s ? [...screens, ...actions] : [...actions, ...screens]), ...asking];
  }, [q, data, pWord, router, onClose, ask, setAskOpen]);

  useEffect(() => { setHl(0); }, [q]);
  useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-i="${hl}"]`)?.scrollIntoView({ block: "nearest" }); }, [hl]);

  let lastGroup = "";
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Command bar" ref={ref}>
        <div className="cmdk-in">
          <Icon name="search" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${pWord}s, screens and actions, or ask Anna…`}
            aria-label="Search or run a command"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={items[hl] ? `cmdk-${items[hl].id}` : undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setHl((h) => Math.min(h + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setHl((h) => Math.max(h - 1, 0)); }
              if (e.key === "Enter" && items[hl]) { e.preventDefault(); items[hl].run(); }
            }}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmdk-list" id="cmdk-list" role="listbox" ref={listRef}>
          {items.length === 0 && <div className="cmdk-empty">No matches. Keep typing to ask Anna.</div>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? <div className="cmdk-g" role="presentation">{it.group}</div> : null;
            lastGroup = it.group;
            return (
              <div key={it.id}>
                {head}
                <div id={`cmdk-${it.id}`} data-i={i} role="option" aria-selected={i === hl} className={`cmdk-row ${i === hl ? "on" : ""}`} onMouseMove={() => setHl(i)} onClick={() => it.run()}>
                  {it.patient ? <Avatar name={it.patient} /> : <span className="cmdk-ico"><Icon name={it.icon ?? "chevron"} size={16} /></span>}
                  <span className="grow"><span className="cmdk-l">{it.label}</span>{it.sub && <span className="cmdk-s">{it.sub}</span>}</span>
                  {it.keys && <span className="kbd">{it.keys}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="cmdk-foot"><span><span className="kbd">↑</span><span className="kbd">↓</span> move</span><span><span className="kbd">↵</span> open</span><span><span className="kbd">G</span> then a letter jumps to a screen</span></div>
      </div>
    </>
  );
}

/** Remember the patients someone opens, newest first, for the command bar's Recent list. */
export function useRecentPatient() {
  const path = usePathname();
  useEffect(() => {
    const m = path.match(/^\/patients\/([^/?#]+)/);
    if (!m) return;
    const next = [m[1], ...readRecent().filter((x) => x !== m[1])].slice(0, 8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
  }, [path]);
}
