"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { SPECIALTIES } from "@/lib/specialties";
import { date, money } from "@/lib/format";
import { Avatar, EmptyState, PageHead } from "@/components/ui";
import type { Patient } from "@/lib/types";
import { PayerMark } from "@/components/PayerMark";

export default function Patients() {
  const { data, specialty } = useStore();
  const cfg = SPECIALTIES[specialty];
  const router = useRouter();
  const word = cfg.kind === "vet" ? "Patients" : cfg.patientWord === "client" ? "Clients" : "Patients";
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: "name" | "last" | "next" | "balance" | "ltv"; dir: 1 | -1 }>({ k: "name", dir: 1 });
  const [f, setF] = useState<"all" | "active" | "new" | "lapsed" | "balance" | "members">("all");
  const [limit, setLimit] = useState(30);
  const nextAppt = (id: string) => data.appointments.filter((a) => a.patientId === id && new Date(a.start).getTime() > Date.now() && a.status === "scheduled").sort((a, b) => a.start.localeCompare(b.start))[0];

  const rows = useMemo(() => data.patients.filter((p) => {
    if (q && !`${p.name} ${p.pet?.owner ?? ""} ${p.phone} ${p.email}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (f === "balance") return p.balance > 0;
    if (f === "members") return !!p.membership;
    if (f !== "all") return p.status === f;
    return true;
  }), [data.patients, q, f]);
  const val = (p: Patient): string | number => sort.k === "name" ? p.name : sort.k === "last" ? (p.lastVisit ?? "") : sort.k === "next" ? (nextAppt(p.id)?.start ?? "~") : sort.k === "balance" ? p.balance : p.ltv;
  const sorted = [...rows].sort((a, b) => { const x = val(a), y = val(b); return (typeof x === "number" ? x - (y as number) : String(x).localeCompare(String(y))) * sort.dir; });
  const th = (k: typeof sort.k, text: string, right = false) => (
    <th className={right ? "right" : undefined} aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button className="sort" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : k === "balance" || k === "ltv" || k === "last" ? -1 : 1 }))}>
        {text}<span aria-hidden="true">{sort.k === k ? (sort.dir === 1 ? " ↑" : " ↓") : ""}</span>
      </button>
    </th>
  );
  const tags = (p: Patient) => <>{p.tags.map((t) => <span key={t} className={`pill ${t === "VIP" ? "plum" : t === "New" ? "peri" : t === "Member" ? "teal" : ""}`}>{t}</span>)}{p.status === "lapsed" && <span className="pill warn">Lapsed</span>}</>;
  const empty = (
    <EmptyState icon="patients" art={q ? "search" : undefined} title={q ? `No ${word.toLowerCase()} match “${q}”${f !== "all" ? " in this view" : ""}` : `No ${word.toLowerCase()} in this view yet`}
      action={(q || f !== "all") ? <button type="button" className="btn sm" onClick={() => { setQ(""); setF("all"); }}>Clear filters</button> : undefined} />
  );

  return (
    <div className="page">
      <PageHead title={word} sub={`${data.patients.length} ${cfg.kind === "vet" ? "pets" : cfg.patientWord + "s"} · one record across chart, messages, billing, and marketing`}>
        <input className="in filter-in" type="search" aria-label={`Filter ${word.toLowerCase()} by name, phone or email`} placeholder="Filter by name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageHead>
      <div className="seg" style={{ marginBottom: 14 }}>
        {(["all", "active", "new", "lapsed", "balance", ...(cfg.memberships.length ? ["members"] : [])] as const).map((k) => (
          <button key={k} className={f === k ? "on" : ""} aria-pressed={f === k} onClick={() => setF(k as typeof f)}>{k === "balance" ? "Has balance" : k[0].toUpperCase() + k.slice(1)}</button>
        ))}
      </div>
      <div className="card pad0 pt-cards" aria-label={`${word} list`}>
        {sorted.map((p) => {
          const n = nextAppt(p.id);
          return (
            <Link key={p.id} href={`/patients/${p.id}`} className="pt-card">
              <Avatar name={p.name} patient={p} />
              <div className="grow">
                <div className="row sb"><span className="b">{p.name}</span>{p.balance > 0 && <span className="down b small">{money(p.balance)} due</span>}</div>
                <div className="tiny muted">{p.pet ? `${p.pet.species} · Owner ${p.pet.owner}` : `${p.age} ${p.sex}`} · {p.membership ?? p.payer}</div>
                <div className="tiny muted">Next: {n ? date(n.start, { weekday: "short", month: "short", day: "numeric" }) : "not booked"} · Last: {p.lastVisit ? date(p.lastVisit, { month: "short", day: "numeric", year: "numeric" }) : "never"}</div>
                {(p.tags.length > 0 || p.status === "lapsed") && <div className="row wrap" style={{ gap: 4, marginTop: 4 }}>{tags(p)}</div>}
              </div>
            </Link>
          );
        })}
        {sorted.length === 0 && empty}
      </div>
      <div className="card pad0 tw pt-table" tabIndex={0} role="region" aria-label={`${word} list`}>
        <table className="t pt-t">
          <thead>
            <tr>
              {th("name", "Name")}
              <th>{cfg.kind === "vet" ? "Species / owner" : "Age"}</th>
              <th>{cfg.kind === "insurance" ? "Insurance" : cfg.memberships.length ? "Plan" : "Payer"}</th>
              {th("last", "Last visit")}
              {th("next", "Next visit")}
              {th("balance", "Balance", true)}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, limit).map((p) => {
              const n = nextAppt(p.id);
              return (
                <tr key={p.id} className="click" onClick={() => router.push(`/patients/${p.id}`)}>
                  <td>
                    <div className="row">
                      <Avatar name={p.name} patient={p} />
                      <div>
                        <Link className="b ul" href={`/patients/${p.id}`} onClick={(e) => e.stopPropagation()}>{p.name}</Link>
                        <div className="row wrap" style={{ gap: 4 }}>{tags(p)}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.pet ? <span>{p.pet.species}, {p.pet.breed}<br /><span className="tiny muted">{p.pet.owner}</span></span> : `${p.age} ${p.sex}`}</td>
                  <td>{p.membership ?? <PayerMark payer={p.payer} />}</td>
                  <td>{p.lastVisit ? date(p.lastVisit, { month: "short", day: "numeric", year: "numeric" }) : <span className="muted">Never</span>}</td>
                  <td>{n ? date(n.start, { weekday: "short", month: "short", day: "numeric" }) : <span className="muted">None</span>}</td>
                  <td className="right">{p.balance ? <span className="down b">{money(p.balance)}</span> : <span className="muted">$0</span>}</td>
                </tr>
              );
            })}
            {sorted.length === 0 && <tr><td colSpan={6}>{empty}</td></tr>}
          </tbody>
        </table>
        {sorted.length > limit && <div className="more-row"><button className="btn sm" onClick={() => setLimit((n) => n + 50)}>Show more ({sorted.length - limit} left)</button></div>}
      </div>
    </div>
  );
}
