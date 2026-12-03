"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { SPECIALTIES } from "@/lib/specialties";
import { date, money } from "@/lib/format";
import { Avatar, PageHead } from "@/components/ui";

export default function Patients() {
  const { data, specialty } = useStore();
  const cfg = SPECIALTIES[specialty];
  const router = useRouter();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "active" | "new" | "lapsed" | "balance" | "members">("all");
  const nextAppt = (id: string) => data.appointments.filter((a) => a.patientId === id && new Date(a.start).getTime() > Date.now() && a.status === "scheduled").sort((a, b) => a.start.localeCompare(b.start))[0];

  const rows = useMemo(() => data.patients.filter((p) => {
    if (q && !`${p.name} ${p.pet?.owner ?? ""} ${p.phone} ${p.email}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (f === "balance") return p.balance > 0;
    if (f === "members") return !!p.membership;
    if (f !== "all") return p.status === f;
    return true;
  }), [data.patients, q, f]);

  const word = cfg.kind === "vet" ? "Patients" : cfg.patientWord === "client" ? "Clients" : "Patients";
  return (
    <div className="page">
      <PageHead title={word} sub={`${data.patients.length} ${cfg.kind === "vet" ? "pets" : cfg.patientWord + "s"} · one record across chart, messages, billing, and marketing`}>
        <input className="in filter-in" type="search" aria-label={`Filter ${word.toLowerCase()} by name, phone or email`} placeholder="Filter by name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageHead>
      <div className="seg" style={{ marginBottom: 14 }}>
        {(["all", "active", "new", "lapsed", "balance", ...(cfg.memberships.length ? ["members"] : [])] as const).map((k) => (
          <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k as typeof f)}>{k === "balance" ? "Has balance" : k[0].toUpperCase() + k.slice(1)}</button>
        ))}
      </div>
      <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Patient list">
        <table className="t pt-t">
          <thead>
            <tr>
              <th>Name</th>
              <th>{cfg.kind === "vet" ? "Species / owner" : "Age"}</th>
              <th>{cfg.kind === "insurance" ? "Insurance" : cfg.memberships.length ? "Plan" : "Payer"}</th>
              <th>Last visit</th>
              <th>Next visit</th>
              <th className="right">Balance</th>
              <th className="right">Lifetime value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const n = nextAppt(p.id);
              return (
                <tr key={p.id} className="click" onClick={() => router.push(`/patients/${p.id}`)}>
                  <td>
                    <div className="row">
                      <Avatar name={p.name} />
                      <div>
                        <div className="b">{p.name}</div>
                        <div className="row wrap" style={{ gap: 4 }}>{p.tags.map((t) => <span key={t} className={`pill ${t === "VIP" ? "plum" : t === "New" ? "peri" : t === "Member" ? "teal" : ""}`}>{t}</span>)}{p.status === "lapsed" && <span className="pill warn">Lapsed</span>}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.pet ? <span>{p.pet.species}, {p.pet.breed}<br /><span className="tiny muted">{p.pet.owner}</span></span> : `${p.age} ${p.sex}`}</td>
                  <td>{p.membership ?? p.payer}</td>
                  <td>{p.lastVisit ? date(p.lastVisit, { month: "short", day: "numeric", year: "numeric" }) : <span className="muted">Never</span>}</td>
                  <td>{n ? date(n.start, { weekday: "short", month: "short", day: "numeric" }) : <span className="muted">None</span>}</td>
                  <td className="right">{p.balance ? <span className="down b">{money(p.balance)}</span> : <span className="muted">$0</span>}</td>
                  <td className="right">{money(p.ltv)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={7} className="empty">{q ? <>No {word.toLowerCase()} match &ldquo;{q}&rdquo;{f !== "all" ? " in this view" : ""}.</> : <>No {word.toLowerCase()} in this view yet.</>}{(q || f !== "all") && <> <button type="button" className="btn sm" style={{ marginLeft: 8 }} onClick={() => { setQ(""); setF("all"); }}>Clear filters</button></>}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
