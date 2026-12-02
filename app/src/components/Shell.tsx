"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SPECIALTY_LIST, SPECIALTIES } from "@/lib/specialties";
import type { SpecialtyId } from "@/lib/types";
import { Icon } from "./Icon";
import { AskDrawer } from "./AskDrawer";
import { Avatar } from "./ui";

export function Shell({ children }: { children: React.ReactNode }) {
  const { data, specialty, setSpecialty, setAskOpen, toastMsg, reset } = useStore();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const [hl, setHl] = useState(0);
  const cfg = SPECIALTIES[specialty];
  const unread = data.threads.filter((t) => t.status === "open" && t.unread).length;
  const denied = data.claims.filter((c) => c.status === "denied").length;
  const approve = data.bills.filter((b) => b.status === "needs approval").length;
  const isRcm = data.kind === "insurance";

  useEffect(() => { setMenu(false); }, [path]);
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

  const nav: { href: string; label: string; icon: string; badge?: number; group?: string }[] = [
    { href: "/", label: "Today", icon: "today", group: "Practice" },
    { href: "/patients", label: cfg.kind === "vet" ? "Patients & owners" : cfg.patientWord === "client" ? "Clients" : "Patients", icon: "patients" },
    { href: "/schedule", label: "Schedule", icon: "schedule" },
    { href: "/inbox", label: "Inbox", icon: "inbox", badge: unread },
    { href: "/rcm", label: isRcm ? "Billing & RCM" : "Payments", icon: "rcm", badge: isRcm ? denied : undefined, group: "Revenue" },
    { href: "/crm", label: "Growth & CRM", icon: "crm" },
    { href: "/pharmacy", label: cfg.kind === "vet" ? "Pharmacy & store" : "Rx & dispensary", icon: "pharmacy" },
    { href: "/finance", label: "Ops & finance", icon: "finance", badge: approve, group: "Business" },
    { href: "/owner", label: "Owner view", icon: "owner" },
    { href: "/settings", label: "Integrations", icon: "settings" },
    { href: "/portal", label: "Patient app", icon: "phoneapp", group: "Previews" },
    { href: "/onboarding", label: "New practice setup", icon: "spark" },
  ];
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  // The patient app and onboarding are full-screen experiences without the staff navigation.
  const bare = path.startsWith("/portal") || path.startsWith("/onboarding");

  if (bare) {
    return (
      <>
        {children}
        <AskDrawer />
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </>
    );
  }

  return (
    <div className="shell">
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={`side ${menu ? "open" : ""}`}>
        <div className="row sb side-head">
          <Link href="/" className="logo"><span className="lbl">ARIYA</span><span className="mark">A</span></Link>
          <button className="btn ghost sm menu-btn" onClick={() => setMenu(false)} aria-label="Close menu"><Icon name="close" /></button>
        </div>
        <button className="btn ghost sm rail-btn" onClick={() => setMenu(true)} aria-label="Expand menu" title="Practice type and full menu"><Icon name="menu" /></button>
        <div className="spec">
          <label htmlFor="spec">Practice type</label>
          <select id="spec" value={specialty} onChange={(e) => { setSpecialty(e.target.value as SpecialtyId); router.push("/"); }}>
            {SPECIALTY_LIST.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="pr">{data.practice}</div>
        </div>
        <nav className="nav">
          {nav.map((n) => (
            <div key={n.href} className={n.group ? "grp" : undefined}>
              {n.group && <h5>{n.group}</h5>}
              <Link href={n.href} className={on(n.href) ? "on" : ""} title={n.label}>
                <Icon name={n.icon} />
                <span className="lbl">{n.label}</span>
                {!!n.badge && <span className="badge">{n.badge}</span>}
              </Link>
            </div>
          ))}
          <h5>Assistant</h5>
          <a href="#" title="Ask ARIYA" onClick={(e) => { e.preventDefault(); setAskOpen(true); }}>
            <Icon name="ask" /> <span className="lbl">Ask ARIYA</span> <span className="tiny muted kbd" style={{ marginLeft: "auto" }}>⌘J</span>
          </a>
        </nav>
        <div className="foot">
          Prototype with fictional sample data. No real patient information.
          <br />
          <button className="btn ghost sm" style={{ padding: "4px 0", marginTop: 6 }} onClick={() => { reset(); router.push("/"); }}>Reset sample data</button>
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
          <button className="btn peri" onClick={() => setAskOpen(true)}>
            <Icon name="ask" /> <span className="ask-label">Ask ARIYA</span>
          </button>
          <Avatar name={data.providers[0].name.replace("Dr. ", "")} />
        </header>
        {children}
      </div>
      <nav className="tabbar" aria-label="Main">
        {[nav[0], nav[2], nav[3], nav[1]].map((n) => (
          <Link key={n.href} href={n.href} className={on(n.href) ? "on" : ""}>
            <span className="ti"><Icon name={n.icon} />{!!n.badge && <span className="badge">{n.badge}</span>}</span>
            <span>{n.href === "/patients" ? (cfg.kind === "vet" ? "Patients" : n.label) : n.label}</span>
          </Link>
        ))}
        <button className={menu ? "on" : ""} onClick={() => setMenu(true)}>
          <span className="ti"><Icon name="menu" />{!!((nav[4].badge ?? 0) + (nav[7].badge ?? 0)) && <span className="badge dot" />}</span>
          <span>More</span>
        </button>
      </nav>
      <AskDrawer />
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  );
}
