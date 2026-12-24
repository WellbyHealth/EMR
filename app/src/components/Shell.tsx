"use client";

import { eligState } from "@/lib/eligibility";
import { stageOf } from "@/lib/idr";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { me, signOut, type Me } from "@/lib/auth-client";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { useDialog } from "@/lib/useDialog";
import { SPECIALTY_LIST, SPECIALTIES } from "@/lib/specialties";
import type { SpecialtyId } from "@/lib/types";
import { Icon } from "./Icon";
import { AskDrawer } from "./AskDrawer";
import { CommandBar, GO, useRecentPatient } from "./CommandBar";
import { ClinicianAvatar } from "./ui";
import { PracticeLogo } from "./PracticeLogo";
import { BrandIcon, BrandLogo } from "@/components/Brand";

export function Shell({ children }: { children: React.ReactNode }) {
  const { data, specialty, setSpecialty, setAskOpen, site, setSite } = useStore();
  const path = usePathname();
  const as = useQuery("as");
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  // On phones and tablets the menu opens as a drawer, so it behaves like a dialog while open.
  const menuRef = useDialog<HTMLElement>(() => setMenu(false), menu);
  const [cmd, setCmd] = useState(false);
  useRecentPatient();
  const cfg = SPECIALTIES[specialty];
  const unread = data.threads.filter((t) => t.status === "open" && t.unread).length;
  const denied = data.claims.filter((c) => c.status === "denied").length;
  const approve = data.bills.filter((b) => b.status === "needs approval").length;
  const isRcm = data.kind === "insurance";

  useEffect(() => { setMenu(false); }, [path]);
  // Phone tables become stacked rows; each cell takes its column name from the header as a label.
  useEffect(() => {
    document.querySelectorAll<HTMLTableElement>("table.resp").forEach((t) => {
      const heads = [...t.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
      t.querySelectorAll("tbody tr").forEach((tr) => [...tr.children].forEach((td, i) => { if (heads[i] && td.getAttribute("data-label") !== heads[i]) td.setAttribute("data-label", heads[i]); }));
    });
  });
  useEffect(() => {
    let gAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmd((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setAskOpen(true);
        return;
      }
      // "g" then a letter jumps to a screen, outside text fields.
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      if (e.key === "g") { gAt = Date.now(); return; }
      if (Date.now() - gAt < 1200) {
        const hit = GO.find((x) => x.key === e.key.toLowerCase());
        gAt = 0;
        if (hit) { e.preventDefault(); router.push(hit.href); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setAskOpen, router]);

  // Seven places to go (Dec 18 simplify plan). Each one is a section; the screens inside it are tabs along the top of
  // the page, so nothing was removed, it just sits one level down. Badges only where a person has work waiting today.
  // Surgical practices (a surgery center, a surgeon group) leave out the clinic-only screens: care management and the dispensary.
  const surgical = !!(data.asc || data.payouts);
  type NavItem = { href: string; label: string; icon: string; badge?: number; live?: boolean };
  type Section = NavItem & { tabs: NavItem[] };
  const resulted = (data.labs ?? []).filter((l) => l.status === "resulted").length + (data.imaging ?? []).filter((x) => x.status === "resulted").length;
  const newFaxes = (data.faxes ?? []).filter((f) => f.status === "new").length;
  const blocked = (data.eligibility ?? []).filter((c) => eligState(c) === "blocked").length;
  const notesToSign = data.asc ? data.asc.cases.filter((c) => c.claim === "waiting" && !c.opNote?.signedAt && (c.stage === "pacu" || c.stage === "discharged")).length : 0;
  const idrDue = (data.idr?.disputes ?? []).filter((d) => { const st = stageOf(d); return st === "file" || st === "offers"; }).length;
  const gaps = (data.idr?.gaps ?? []).filter((g) => g.status === "open").length;
  const patientsLabel = cfg.kind === "vet" ? "Patients and owners" : cfg.patientWord === "client" ? "Clients" : "Patients";
  const sec = (head: NavItem, tabs: NavItem[]): Section => ({ ...head, tabs });
  const sections: Section[] = [
    sec({ href: "/", label: "Today", icon: "today" }, []),
    data.asc
      ? sec({ href: "/surgery", label: "Cases", icon: data.specialty === "eye-care" ? "eye" : "joint", badge: notesToSign || undefined }, [{ href: "/surgery", label: "Cases", icon: data.specialty === "eye-care" ? "eye" : "joint" }, { href: "/schedule", label: "Calendar", icon: "schedule" }])
      : sec({ href: "/schedule", label: "Schedule", icon: "schedule" }, []),
    sec({ href: "/patients", label: patientsLabel, icon: "patients" }, [
      { href: "/patients", label: patientsLabel, icon: "patients" },
      ...(cfg.kind === "vet" || surgical ? [] : [{ href: "/care", label: "Care management", icon: "heart" }]),
      ...(surgical ? [] : [{ href: "/pharmacy", label: cfg.kind === "vet" ? "Pharmacy and store" : "Prescriptions", icon: "pharmacy" }]),
    ]),
    sec({ href: "/inbox", label: "Inbox", icon: "inbox", badge: (unread + resulted + newFaxes) || undefined }, [
      { href: "/inbox", label: "Messages", icon: "inbox", badge: unread || undefined },
      { href: "/results", label: "Results", icon: "lab", badge: resulted || undefined },
      { href: "/referrals", label: "Referrals and faxes", icon: "fax", badge: newFaxes || undefined },
    ]),
    // Anna (voice receptionist, scribe, dictation and billing agent) gets her own place, with a dot while she is on duty.
    sec({ href: "/anna", label: "Anna", icon: "spark", live: true }, []),
    sec({ href: "/rcm", label: "Revenue", icon: "rcm", badge: isRcm ? (denied + blocked + idrDue) || undefined : undefined }, [
      { href: "/rcm", label: isRcm ? "Claims" : "Payments", icon: "rcm", badge: isRcm ? denied || undefined : undefined },
      ...(isRcm ? [{ href: "/payments", label: "Payments", icon: "finance" }, { href: "/eligibility", label: "Eligibility", icon: "shield", badge: blocked || undefined }] : []),
      ...(data.payouts ? [
        { href: "/optimize", label: "Coding and charges", icon: "claim", badge: gaps || undefined },
        { href: "/idr", label: "IDR", icon: "flag", badge: idrDue || undefined },
      ] : []),
    ]),
    sec({ href: "/owner", label: "Business", icon: "owner" }, [
      { href: "/owner", label: "Owner view", icon: "owner" },
      { href: "/finance", label: "Finance", icon: "finance", badge: approve || undefined },
      ...(data.payouts ? [{ href: "/payouts", label: "Physician payouts", icon: "dollar", badge: data.payouts.periods.some((p) => p.status === "review") ? 1 : undefined }] : []),
      { href: "/inventory", label: "Inventory", icon: "box" },
      { href: "/crm", label: "Growth", icon: "crm" },
      { href: "/team", label: "Team", icon: "team" },
    ]),
  ];
  const nav: NavItem[] = sections;
  const tabMatch = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  // A visit, in person or by video, belongs to the day's cases or schedule.
  const inVisit = /^\/(visit|video)\//.test(path);
  const current = inVisit ? sections[1] : sections.find((s) => s.tabs.some((t) => tabMatch(t.href))) ?? sections.find((s) => tabMatch(s.href));
  // The phone tab bar keeps the four screens used all day; everything else is under More.
  const TABS = ["/", "/inbox", data.asc ? "/surgery" : "/schedule", "/patients"];
  const tabs = TABS.map((h) => nav.find((n) => n.href === h)!);
  const more = nav.filter((n) => !TABS.includes(n.href));
  const setup = [
    { href: "/settings", label: "Integrations", icon: "settings" },
    { href: "/billing", label: "Plan and billing", icon: "finance" },
    { href: "/portal", label: "Patient app preview", icon: "phoneapp" },
    { href: "/onboarding", label: "New practice setup", icon: "spark" },
  ];
  const [ws, setWs] = useState(false);
  // Signed in with a real Arrow account, or just looking at the demo.
  const [acct, setAcct] = useState<Me | null>(null);
  useEffect(() => { me().then(setAcct); }, []);
  useEffect(() => {
    if (!ws) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest?.(".wsp")) setWs(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [ws]);
  useEffect(() => { setWs(false); }, [path]);

  // The patient app and onboarding are full-screen experiences without the staff navigation.
  const bare = /^\/(portal|signin|signup|onboarding|book|tracker|pay\/|intake\/|msg\/|records\/|p\/|c\/)/.test(path) || (path.startsWith("/video/") && as === "patient");

  if (bare) {
    return (
      <>
        {children}
        <AskDrawer />
        <Toast />
      </>
    );
  }

  return (
    <div className="shell">
      <a href="#main" className="skip">Skip to content</a>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={`side ${menu ? "open" : ""}`} ref={menuRef} aria-label="Menu" {...(menu ? { role: "dialog", "aria-modal": true } : {})}>
        <div className="row sb side-head">
          <Link href="/" className="logo" aria-label="Arrow, go to Today"><span className="lbl"><BrandLogo size={28} /></span><span className="mark"><BrandIcon size={34} /></span></Link>
          <button className="btn ghost sm menu-btn" onClick={() => setMenu(false)} aria-label="Close menu"><Icon name="close" /></button>
        </div>
        <button className="btn ghost sm rail-btn" onClick={() => setMenu(true)} aria-label="Expand menu" title="Practice type and full menu"><Icon name="menu" /></button>
        <div className="wsp">
          <button className="wsp-btn" onClick={() => setWs((v) => !v)} aria-expanded={ws} aria-haspopup="true">
            <PracticeLogo name={data.practice} size={32} />
            <span className="wsp-txt"><span className="wsp-name">{data.practice}</span><span className="wsp-type">{cfg.name}</span></span>
            <Icon name="chevron" size={14} />
          </button>
          {ws && (
            <div className="wsp-menu" role="menu">
              <div className="spec">
                <label htmlFor="spec">Practice type</label>
                <select id="spec" value={specialty} onChange={(e) => { setSpecialty(e.target.value as SpecialtyId); router.push("/"); }}>
                  {SPECIALTY_LIST.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              {setup.map((n) => (
                <Link key={n.href} href={n.href} role="menuitem" onClick={() => { setWs(false); setMenu(false); }}><Icon name={n.icon} size={16} /> {n.label}</Link>
              ))}
              {acct?.signedIn
                ? <button type="button" role="menuitem" onClick={async () => { await signOut(); location.assign("/signin"); }}><Icon name="lock" size={16} /> Sign out{acct.email ? ` (${acct.email})` : ""}</button>
                : <Link href="/signin" role="menuitem" onClick={() => { setWs(false); setMenu(false); }}><Icon name="lock" size={16} /> Sign in</Link>}
            </div>
          )}
        </div>
        <nav className="nav" aria-label="Modules">
          {nav.map((n) => (
            <div key={n.href}>
              <Link href={n.href} className={current?.href === n.href ? "on" : ""} title={n.label} aria-label={n.badge ? `${n.label}, ${n.badge} need attention` : n.label} aria-current={current?.href === n.href ? "page" : undefined} onClick={() => setMenu(false)}>
                <Icon name={n.icon} />
                <span className="lbl">{n.label}</span>
                {!!n.badge && <span className="badge" aria-hidden="true">{n.badge}</span>}
                {n.live && <span className="live-dot" title="On duty" aria-hidden="true" />}
              </Link>
            </div>
          ))}
        </nav>
        <div className="foot">
          <div className="me row"><ClinicianAvatar name={data.providers[0].name} color={data.providers[0].color} /><span><span className="b">{data.providers[0].name}</span><span className="tiny muted" style={{ display: "block" }}>{data.practice}</span></span></div>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <button className="btn ghost sm menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <button className="search cmdk-open" onClick={() => setCmd(true)} aria-label="Search and commands" aria-keyshortcuts="Meta+K">
            <Icon name="search" />
            <span className="ph">Search {cfg.kind === "vet" ? "pets and owners" : cfg.patientWord + "s"}, screens, actions…</span>
            <span className="kbd tiny muted">⌘K</span>
          </button>
          <div className="grow" />
          {(data.locations?.length ?? 0) > 1 && (
            <label className="site-pick" title="Location">
              <Icon name="store" size={16} />
              <span className="sr">Location</span>
              <select value={site} onChange={(e) => setSite(e.target.value)}>
                <option value="all">All {data.locations!.length} locations</option>
                {data.locations!.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </label>
          )}
          <button className="btn peri" onClick={() => setAskOpen(true)} aria-label="Ask Anna">
            <Icon name="ask" /> <span className="ask-label">Ask Anna</span>
          </button>
          <ClinicianAvatar name={data.providers[0].name} color={data.providers[0].color} />
        </header>
        <main id="main" tabIndex={-1}>
          {current && !inVisit && current.tabs.length > 1 && (
            <nav className="subnav" aria-label={current.label}>
              {current.tabs.map((t) => (
                <Link key={t.href} href={t.href} className={tabMatch(t.href) ? "on" : ""} aria-current={tabMatch(t.href) ? "page" : undefined}>
                  {t.label}{!!t.badge && <span className="badge" aria-hidden="true">{t.badge}</span>}
                </Link>
              ))}
            </nav>
          )}
          {children}
        </main>
      </div>
      <nav className="tabbar" aria-label="Main">
        {tabs.map((n) => (
          <Link key={n.href} href={n.href} className={current?.href === n.href ? "on" : ""} aria-current={current?.href === n.href ? "page" : undefined}>
            <span className="ti"><Icon name={n.icon} />{!!n.badge && <span className="badge">{n.badge}</span>}</span>
            <span>{n.href === "/patients" ? (cfg.kind === "vet" ? "Patients" : n.label) : n.label}</span>
          </Link>
        ))}
        <button className={menu ? "on" : ""} onClick={() => setMenu(true)} aria-expanded={menu} aria-label="More: all modules and settings">
          <span className="ti"><Icon name="menu" />{!!more.reduce((n, x) => n + (x.badge ?? 0), 0) && <span className="badge dot" />}</span>
          <span>More</span>
        </button>
      </nav>
      <CommandBar open={cmd} onClose={() => setCmd(false)} />
      <AskDrawer />
      <Toast />
    </div>
  );
}

function Toast() {
  const { toastMsg, toastAction, dismissToast } = useStore();
  return (
    <div className="toast-live" role="status" aria-live="polite">
      {toastMsg && (
        <div className="toast">
          <span>{toastMsg}</span>
          {toastAction && <button className="toast-act" onClick={() => { toastAction.run(); dismissToast(); }}>{toastAction.label}</button>}
        </div>
      )}
    </div>
  );
}
