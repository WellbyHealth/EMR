"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useDialog } from "@/lib/useDialog";
import { SPECIALTY_LIST, SPECIALTIES } from "@/lib/specialties";
import type { SpecialtyId } from "@/lib/types";
import { Icon } from "./Icon";
import { AskDrawer } from "./AskDrawer";
import { Avatar } from "./ui";
import { BrandIcon, BrandLogo } from "@/components/Brand";

export function Shell({ children }: { children: React.ReactNode }) {
  const { data, specialty, setSpecialty, setAskOpen } = useStore();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  // On phones and tablets the menu opens as a drawer, so it behaves like a dialog while open.
  const menuRef = useDialog<HTMLElement>(() => setMenu(false), menu);
  const [q, setQ] = useState("");
  const [hl, setHl] = useState(0);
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
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("gsearch")?.focus();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setAskOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setAskOpen]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return data.patients.filter((p) => p.name.toLowerCase().includes(s) || p.pet?.owner.toLowerCase().includes(s) || p.phone.includes(s)).slice(0, 6);
  }, [q, data.patients]);

  // Three groups in the order a day runs: the work that needs me, the people I care for, the practice as a business.
  // Setup and demo tools live in the workspace menu at the top, not beside daily work.
  const nav: { href: string; label: string; icon: string; badge?: number; group?: string }[] = [
    { href: "/", label: "Today", icon: "today", group: "Work" },
    { href: "/inbox", label: "Inbox", icon: "inbox", badge: unread },
    { href: "/schedule", label: "Schedule", icon: "schedule" },
    { href: "/patients", label: cfg.kind === "vet" ? "Patients & owners" : cfg.patientWord === "client" ? "Clients" : "Patients", icon: "patients", group: "Patients" },
    ...(data.asc ? [{ href: "/surgery", label: "Surgery", icon: "eye", badge: data.asc.cases.filter((c) => c.claim === "waiting" && !c.opNote?.signedAt && (c.stage === "pacu" || c.stage === "discharged")).length || undefined }] : []),
    { href: "/results", label: "Results", icon: "lab", badge: (data.labs ?? []).filter((l) => l.status === "resulted").length || undefined },
    { href: "/pharmacy", label: cfg.kind === "vet" ? "Pharmacy & store" : "Rx & dispensary", icon: "pharmacy" },
    { href: "/rcm", label: isRcm ? "Billing" : "Payments", icon: "rcm", badge: isRcm ? denied : undefined, group: "Practice" },
    { href: "/finance", label: "Finance", icon: "finance", badge: approve },
    { href: "/crm", label: "Growth", icon: "crm" },
    { href: "/owner", label: "Owner view", icon: "owner" },
  ];
  const setup = [
    { href: "/settings", label: "Integrations", icon: "settings" },
    { href: "/portal", label: "Patient app preview", icon: "phoneapp" },
    { href: "/onboarding", label: "New practice setup", icon: "spark" },
  ];
  const [ws, setWs] = useState(false);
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

  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  // The patient app and onboarding are full-screen experiences without the staff navigation.
  const bare = /^\/(portal|onboarding|book|tracker|pay\/|intake\/|msg\/|p\/)/.test(path);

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
            </div>
          )}
        </div>
        <nav className="nav" aria-label="Modules">
          <a href="#" role="button" className="ask-row" title="Ask Arrow" aria-label="Ask Arrow" onClick={(e) => { e.preventDefault(); setMenu(false); setAskOpen(true); }}>
            <Icon name="ask" /> <span className="lbl">Ask Arrow</span> <span className="tiny muted kbd" style={{ marginLeft: "auto" }}>⌘J</span>
          </a>
          {nav.map((n) => (
            <div key={n.href} className={n.group ? "grp" : undefined}>
              {n.group && <h5>{n.group}</h5>}
              <Link href={n.href} className={on(n.href) ? "on" : ""} title={n.label} aria-label={n.badge ? `${n.label}, ${n.badge} need attention` : n.label} aria-current={on(n.href) ? "page" : undefined} onClick={() => setMenu(false)}>
                <Icon name={n.icon} />
                <span className="lbl">{n.label}</span>
                {!!n.badge && <span className="badge" aria-hidden="true">{n.badge}</span>}
              </Link>
            </div>
          ))}
        </nav>
        <div className="foot">
          <div className="me row"><Avatar name={data.providers[0].name.replace("Dr. ", "")} /><span><span className="b">{data.providers[0].name}</span><span className="tiny muted" style={{ display: "block" }}>{data.practice}</span></span></div>
          <span title="Prototype with fictional sample data. No real patient information.">Fictional sample data · </span>
          <Link href="/settings" className="ul" onClick={() => setMenu(false)}>Reset</Link>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <button className="btn ghost sm menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <div className="search">
            <Icon name="search" />
            <input
              id="gsearch"
              placeholder={`Search ${cfg.kind === "vet" ? "pets and owners" : cfg.patientWord + "s"}…`}
              value={q}
              onChange={(e) => { setQ(e.target.value); setHl(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") setHl((h) => Math.min(h + 1, results.length - 1));
                if (e.key === "ArrowUp") setHl((h) => Math.max(h - 1, 0));
                if (e.key === "Enter" && results[hl]) { router.push(`/patients/${results[hl].id}`); setQ(""); }
                if (e.key === "Escape") setQ("");
              }}
              onBlur={() => setTimeout(() => setQ(""), 150)}
              aria-label="Search"
            />
            <span className="kbd tiny muted">⌘K</span>
            {results.length > 0 && (
              <div className="results">
                {results.map((p, i) => (
                  <Link key={p.id} href={`/patients/${p.id}`} className={i === hl ? "hl" : ""} onClick={() => setQ("")}>
                    <Avatar name={p.name} />
                    <div>
                      <div className="b">{p.name}</div>
                      <div className="tiny muted">{p.pet ? `${p.pet.breed} · Owner ${p.pet.owner}` : `${p.age} · ${p.payer}`}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="grow" />
          <span className="pill warn demo-pill" title="This is a demo with fictional sample data. Don't enter real patient information.">Demo<span className="demo-more"> · sample data</span></span>
          <button className="btn peri" onClick={() => setAskOpen(true)} aria-label="Ask Arrow">
            <Icon name="ask" /> <span className="ask-label">Ask Arrow</span>
          </button>
          <Avatar name={data.providers[0].name.replace("Dr. ", "")} />
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
      </div>
      <nav className="tabbar" aria-label="Main">
        {[nav[0], nav[1], nav[2], nav[3]].map((n) => (
          <Link key={n.href} href={n.href} className={on(n.href) ? "on" : ""} aria-current={on(n.href) ? "page" : undefined}>
            <span className="ti"><Icon name={n.icon} />{!!n.badge && <span className="badge">{n.badge}</span>}</span>
            <span>{n.href === "/patients" ? (cfg.kind === "vet" ? "Patients" : n.label) : n.label}</span>
          </Link>
        ))}
        <button className={menu ? "on" : ""} onClick={() => setMenu(true)} aria-expanded={menu} aria-label="More: all modules and settings">
          <span className="ti"><Icon name="menu" />{!!nav.slice(4).reduce((n, x) => n + (x.badge ?? 0), 0) && <span className="badge dot" />}</span>
          <span>More</span>
        </button>
      </nav>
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
