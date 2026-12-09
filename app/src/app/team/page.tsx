"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { logAudit } from "@/lib/extras";
import { ago, date, money, time, uid } from "@/lib/format";
import type { Role, StaffMember, TimeEntry } from "@/lib/types";
import { Avatar, Drawer, EmptyState, Kpi, PageHead } from "@/components/ui";

const DAY = 86400000;
const ROLES: Role[] = ["Owner", "Clinician", "Medical assistant", "Front desk", "Billing"];
const PERMS: [string, Role[]][] = [
  ["Open charts and notes", ["Owner", "Clinician", "Medical assistant"]],
  ["Sign notes and orders", ["Owner", "Clinician"]],
  ["Prescribe", ["Owner", "Clinician"]],
  ["Book and check in patients", ["Owner", "Clinician", "Medical assistant", "Front desk"]],
  ["Take payments and refunds", ["Owner", "Front desk", "Billing"]],
  ["Work claims and denials", ["Owner", "Billing"]],
  ["See finance and payroll", ["Owner"]],
  ["Manage the team and settings", ["Owner"]],
];
const hours = (e: TimeEntry) => ((new Date(e.out ?? Date.now()).getTime() - new Date(e.in).getTime()) / 3600000) - e.breakMin / 60;
const payLabel = (m: StaffMember) => m.pay.type === "hourly" ? `${money(m.pay.rate, true)}/hr` : m.pay.type === "salary" ? `${money(m.pay.annual)}/yr` : `${m.pay.percent}% of collections${m.pay.base ? ` + ${money(m.pay.base)} base` : ""}`;

/** The team: who can do what, how they sign in, their hours and pay, and a record of what everyone did. */
export default function Team() {
  const { data, update, toast, site } = useStore();
  const locs = data.locations ?? [];
  const locOf = (m: StaffMember) => (m.locations?.length ? m.locations[0] : m.providerId ? data.providers.find((p) => p.id === m.providerId)?.locationId ?? "all" : "all");
  const qt = useQuery("tab");
  const [tab, setTab] = useState<"people" | "roles" | "pay" | "log">("people");
  useEffect(() => { if (qt === "pay" || qt === "roles" || qt === "log") setTab(qt); }, [qt]);
  const [invite, setInvite] = useState<{ name: string; email: string; role: Role } | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [who, setWho] = useState("");
  const allTeam = (data.team ?? []).filter((m) => m.status !== "removed");
  // Looking at one location shows the people who work there, plus everyone who covers every site.
  const team = site === "all" ? allTeam : allTeam.filter((m, i) => i === 0 || locOf(m) === "all" || locOf(m) === site);
  const sheets = data.timesheets ?? [];
  const audit = data.audit ?? [];
  const sec = data.security ?? { requireTwoStep: false, sessionMinutes: 30 };
  const me = allTeam[0];
  const cur = team.find((m) => m.id === edit);

  // Pay period: the last two weeks, ending today.
  const since = Date.now() - 14 * DAY;
  const period = sheets.filter((e) => new Date(e.in).getTime() >= since);
  const pay = useMemo(() => {
    const lastProv = new Map<string, string>();
    for (const a of [...data.appointments].sort((x, y) => x.start.localeCompare(y.start))) lastProv.set(a.patientId, a.providerId);
    const coll = new Map<string, number>();
    for (const p of data.payments) if (new Date(p.at).getTime() >= since) { const pr = lastProv.get(p.patientId); if (pr) coll.set(pr, (coll.get(pr) ?? 0) + p.amount); }
    return team.filter((m) => m.status === "active").map((m) => {
      const es = period.filter((e) => e.staffId === m.id);
      // Overtime: hours past 40 in either week of the period.
      let reg = 0, ot = 0;
      for (const wk of [0, 1]) {
        const h = es.filter((e) => { const t = new Date(e.in).getTime(); return wk ? t >= since + 7 * DAY : t < since + 7 * DAY; }).reduce((s, e) => s + hours(e), 0);
        reg += Math.min(h, 40); ot += Math.max(h - 40, 0);
      }
      const collected = m.providerId ? coll.get(m.providerId) ?? 0 : 0;
      const gross = m.pay.type === "hourly" ? reg * m.pay.rate + ot * m.pay.rate * 1.5 : m.pay.type === "salary" ? m.pay.annual / 26 : collected * m.pay.percent / 100 + (m.pay.base ?? 0) / 2;
      return { m, reg, ot, collected, gross, open: es.find((e) => !e.out) };
    });
  }, [data.appointments, data.payments, team, period, since]);
  const total = pay.reduce((s, x) => s + x.gross, 0);
  const noTwoStep = team.filter((m) => m.status === "active" && !m.twoStep);
  const logShown = audit.filter((a) => !who || a.who === who);

  function clock(m: StaffMember) {
    const open = sheets.find((e) => e.staffId === m.id && !e.out);
    update((d) => {
      d.timesheets = d.timesheets ?? [];
      if (open) { d.timesheets.find((e) => e.id === open.id)!.out = new Date().toISOString(); d.timesheets.find((e) => e.id === open.id)!.breakMin = hours(open) > 6 ? 30 : 0; }
      else d.timesheets.push({ id: uid("te"), staffId: m.id, in: new Date().toISOString(), breakMin: 0 });
      logAudit(d, open ? "Clocked out" : "Clocked in", m.name, m.name);
    });
    toast(`${m.name.split(" ")[0]} clocked ${open ? "out" : "in"} at ${time(new Date().toISOString())}`);
  }
  function sendInvite() {
    if (!invite || !invite.name.trim() || !invite.email.includes("@")) return;
    update((d) => {
      d.team!.push({ id: uid("st"), name: invite.name.trim(), email: invite.email.trim(), role: invite.role, twoStep: false, status: "invited", pay: { type: "hourly", rate: 22 } });
      logAudit(d, "Invited", `${invite.name.trim()} as ${invite.role}`);
    });
    toast(`Invite sent to ${invite.email.trim()}`);
    setInvite(null);
  }
  function setRole(m: StaffMember, role: Role) {
    update((d) => { d.team!.find((x) => x.id === m.id)!.role = role; logAudit(d, "Changed role", `${m.name} to ${role}`); });
  }
  function setLoc(m: StaffMember, id: string) {
    update((d) => { d.team!.find((x) => x.id === m.id)!.locations = id === "all" ? undefined : [id]; logAudit(d, "Changed location", `${m.name} to ${id === "all" ? "all locations" : locs.find((l) => l.id === id)?.name ?? id}`); });
  }
  function remove(m: StaffMember) {
    update((d) => { d.team!.find((x) => x.id === m.id)!.status = "removed"; logAudit(d, "Removed access", m.name); });
    toast(`${m.name} can no longer sign in`);
    setEdit(null);
  }
  function exportPayroll() {
    const rows = [["Name", "Role", "Pay type", "Regular hours", "Overtime hours", "Collections", "Gross pay"], ...pay.map((x) => [x.m.name, x.m.role, x.m.pay.type, x.reg.toFixed(2), x.ot.toFixed(2), x.collected.toFixed(2), x.gross.toFixed(2)])];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = `payroll-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
    update((d) => logAudit(d, "Exported", "Payroll for the pay period (CSV)"));
    toast("Payroll exported. Import it into Gusto, ADP or your payroll service.");
  }

  return (
    <div className="page stack s16">
      <PageHead title="Team" sub="Who can do what, how they sign in, their hours and pay, and a record of every change.">
        <button className="btn cta" onClick={() => setInvite({ name: "", email: "", role: "Front desk" })}>Invite someone</button>
      </PageHead>
      <div className="tabs" role="tablist">
        {([["people", "People"], ["roles", "Roles and sign-in"], ["pay", "Time and pay"], ["log", "Activity log"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === "people" && (
        <div className="card tw pad0">
          <table className="t resp">
            <thead><tr><th>Name</th><th>Role</th>{locs.length > 1 && <th>Location</th>}<th>Two-step sign-in</th><th>Last active</th><th></th></tr></thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id}>
                  <td><div className="row" style={{ gap: 10 }}><Avatar name={m.name} /><div><div className="b">{m.name}</div><div className="tiny muted">{m.email}</div></div></div></td>
                  <td className="small">{m.role}</td>
                  {locs.length > 1 && <td className="small">{m.id === me?.id ? "All locations" : (
                    <select aria-label={`Location for ${m.name}`} value={locOf(m)} onChange={(e) => setLoc(m, e.target.value)}>
                      <option value="all">All locations</option>
                      {locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>)}</td>}
                  <td>{m.status === "invited" ? <span className="pill">Invite sent</span> : m.twoStep ? <span className="pill ok">On</span> : <span className="pill warn">Off</span>}</td>
                  <td className="small">{m.lastActive ? ago(m.lastActive) : "Never"}</td>
                  <td><button className="btn sm ghost" onClick={() => setEdit(m.id)} disabled={m.id === me?.id}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "roles" && (
        <>
          <div className="card stack">
            <div className="ch"><h2>Sign-in</h2><Link href="/signin" className="btn sm ghost">Preview the sign-in screen</Link></div>
            <div className="row sb">
              <span><span className="b">Require two-step sign-in for everyone</span><br /><span className="tiny muted">A code from an authenticator app or a passkey, every time someone signs in on a new device.</span></span>
              <label className="switch"><input type="checkbox" checked={sec.requireTwoStep} onChange={(e) => { const on = e.target.checked; update((d) => { d.security = { ...sec, requireTwoStep: on }; logAudit(d, on ? "Required two-step sign-in" : "Made two-step sign-in optional", "All staff"); }); toast(on ? `Two-step sign-in required. ${noTwoStep.length} people set it up at their next sign-in.` : "Two-step sign-in is optional"); }} aria-label="Require two-step sign-in" /><span /></label>
            </div>
            <label className="row sb">
              <span><span className="b">Sign out after inactivity</span><br /><span className="tiny muted">Shared front-desk computers lock on their own.</span></span>
              <select className="in" style={{ width: "auto" }} value={sec.sessionMinutes} onChange={(e) => { const v = Number(e.target.value); update((d) => { d.security = { ...sec, sessionMinutes: v }; logAudit(d, "Changed auto sign-out", `${v} minutes`); }); }}>{[15, 30, 60, 240].map((v) => <option key={v} value={v}>{v < 60 ? `${v} minutes` : `${v / 60} hour${v > 60 ? "s" : ""}`}</option>)}</select>
            </label>
            {noTwoStep.length > 0 && <p className="small"><span className="pill warn">{noTwoStep.length}</span> {noTwoStep.map((m) => m.name).join(", ")} {noTwoStep.length === 1 ? "hasn't" : "haven't"} turned on two-step sign-in.</p>}
          </div>
          <div className="card tw pad0">
            <div className="ch" style={{ padding: "14px 14px 0" }}><h2>What each role can do</h2></div>
            <table className="t">
              <thead><tr><th></th>{ROLES.map((r) => <th key={r}>{r}</th>)}</tr></thead>
              <tbody>
                {PERMS.map(([p, rs]) => <tr key={p}><td className="small">{p}</td>{ROLES.map((r) => <td key={r} aria-label={rs.includes(r) ? "Allowed" : "Not allowed"}>{rs.includes(r) ? <span className="perm-y">●</span> : <span className="perm-n">–</span>}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "pay" && (
        <>
          <div className="grid g4">
            <Kpi label="Pay period" value={`${date(new Date(since).toISOString())} to ${date(new Date().toISOString())}`} />
            <Kpi label="Hours worked" value={pay.reduce((s, x) => s + x.reg + x.ot, 0).toFixed(1)} />
            <Kpi label="Overtime hours" value={pay.reduce((s, x) => s + x.ot, 0).toFixed(1)} tone={pay.some((x) => x.ot > 0) ? "warn" : undefined} icon="clock" />
            <Kpi label="Gross pay this period" value={money(total)} />
          </div>
          <div className="card">
            <div className="ch"><h2>Clocked in now</h2></div>
            <div className="list">
              {pay.filter((x) => x.m.pay.type === "hourly").map((x) => (
                <div key={x.m.id} className="row sb">
                  <div className="row" style={{ gap: 10 }}><Avatar name={x.m.name} /><div><div className="b">{x.m.name}</div><div className="tiny muted">{x.open ? `In since ${time(x.open.in)}, ${hours(x.open).toFixed(1)} hours` : "Not clocked in"}</div></div></div>
                  <button className={`btn sm ${x.open ? "" : "ink"}`} onClick={() => clock(x.m)}>{x.open ? "Clock out" : "Clock in"}</button>
                </div>
              ))}
            </div>
          </div>
          <div className="card tw pad0">
            <div className="ch" style={{ padding: "14px 14px 0" }}><h2>Payroll</h2><button className="btn sm" onClick={exportPayroll}>Export for payroll</button></div>
            <table className="t resp">
              <thead><tr><th>Name</th><th>Pay</th><th>Hours</th><th>Collections</th><th className="r">Gross</th></tr></thead>
              <tbody>
                {pay.map((x) => (
                  <tr key={x.m.id}>
                    <td><div className="b">{x.m.name}</div><div className="tiny muted">{x.m.role}</div></td>
                    <td className="small">{payLabel(x.m)}</td>
                    <td className="small">{x.m.pay.type === "hourly" ? <>{x.reg.toFixed(1)}{x.ot > 0 && <> + <span className="pill warn">{x.ot.toFixed(1)} OT</span></>}</> : "Not tracked"}</td>
                    <td className="small">{x.m.pay.type === "production" ? money(x.collected) : ""}</td>
                    <td className="r b">{money(x.gross)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="tiny muted" style={{ padding: "0 14px 14px" }}>Commissions are paid on what was collected in the period, for patients each clinician saw. Overtime is time and a half past 40 hours in a week.</p>
          </div>
        </>
      )}

      {tab === "log" && (
        <div className="card">
          <div className="ch"><h2>Activity log</h2><select className="in" style={{ width: "auto" }} value={who} onChange={(e) => setWho(e.target.value)} aria-label="Filter by person"><option value="">Everyone</option>{[...new Set(audit.map((a) => a.who))].map((w) => <option key={w}>{w}</option>)}</select></div>
          {logShown.length === 0 ? <EmptyState icon="shield" title="Nothing logged yet" /> : (
            <div className="list">
              {logShown.slice(0, 60).map((a) => (
                <div key={a.id} className="row sb">
                  <div><div className="small"><span className="b">{a.who}</span> {a.action.toLowerCase()} <span className="b">{a.target}</span></div><div className="tiny muted">{a.device}</div></div>
                  <span className="tiny muted nowrap">{ago(a.at)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="tiny muted">Every chart view, change, export and sign-in is recorded and kept for six years.</p>
        </div>
      )}

      {invite && (
        <Drawer title="Invite someone" onClose={() => setInvite(null)} footer={<button className="btn cta" onClick={sendInvite} disabled={!invite.name.trim() || !invite.email.includes("@")}>Send invite</button>}>
          <div className="stack">
            <label className="stack tiny">Name<input className="in" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} /></label>
            <label className="stack tiny">Work email<input className="in" type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /></label>
            <label className="stack tiny">Role<select className="in" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })}>{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</select></label>
            <p className="tiny muted">They get an email to set a password{sec.requireTwoStep ? " and turn on two-step sign-in" : ""}.</p>
          </div>
        </Drawer>
      )}
      {cur && (
        <Drawer title={cur.name} onClose={() => setEdit(null)} footer={<button className="btn" style={{ color: "var(--bad)" }} onClick={() => remove(cur)}>Remove access</button>}>
          <div className="stack">
            <label className="stack tiny">Role<select className="in" value={cur.role} onChange={(e) => setRole(cur, e.target.value as Role)}>{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</select></label>
            <div className="small">Pay: {payLabel(cur)}</div>
            <div className="small">Two-step sign-in: {cur.twoStep ? "On" : "Off"}</div>
            {!cur.twoStep && cur.status === "active" && <button className="btn sm" onClick={() => toast(`Reminder sent to ${cur.email}`)}>Remind to turn on two-step sign-in</button>}
          </div>
        </Drawer>
      )}
    </div>
  );
}
