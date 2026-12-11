"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { logAudit } from "@/lib/extras";
import { date, money, uid } from "@/lib/format";
import type { StockLot } from "@/lib/types";
import { Drawer, EmptyState, Kpi, PageHead } from "@/components/ui";
import { BrandIcon, BrandName } from "@/components/BrandIcon";

const DAY = 86400000;
const daysTo = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);

/** Supplies, vaccines and dispensed stock tracked by lot: what's on hand, what expires first, and what to reorder. */
export default function Inventory() {
  const { data, update, toast } = useStore();
  const lots = data.stock ?? [];
  const uses = data.stockUse ?? [];
  const [tab, setTab] = useState<"stock" | "lots" | "log">("stock");
  const [q, setQ] = useState("");
  const [use, setUse] = useState<string | null>(null);
  const [useQty, setUseQty] = useState(1);
  const [usePt, setUsePt] = useState("");
  const [recv, setRecv] = useState<string | null>(null);
  const [rLot, setRLot] = useState("");
  const [rExp, setRExp] = useState("");
  const [rQty, setRQty] = useState(10);

  const items = useMemo(() => {
    const m = new Map<string, { item: string; category: string; unit: string; qty: number; value: number; reorderAt: number; vendor: string; lots: StockLot[]; cost: number }>();
    for (const l of lots) {
      const x = m.get(l.item) ?? { item: l.item, category: l.category, unit: l.unit, qty: 0, value: 0, reorderAt: l.reorderAt, vendor: l.vendor, lots: [], cost: l.costPerUnit };
      x.qty += l.qty; x.value += l.qty * l.costPerUnit;
      if (l.qty > 0) x.lots.push(l);
      m.set(l.item, x);
    }
    for (const x of m.values()) x.lots.sort((a, b) => a.expires.localeCompare(b.expires));
    return [...m.values()].sort((a, b) => Number(b.qty <= b.reorderAt) - Number(a.qty <= a.reorderAt) || a.item.localeCompare(b.item));
  }, [lots]);
  const low = items.filter((x) => x.qty <= x.reorderAt);
  const expiring = lots.filter((l) => l.qty > 0 && daysTo(l.expires) <= 60).sort((a, b) => a.expires.localeCompare(b.expires));
  const value = items.reduce((s, x) => s + x.value, 0);
  const shown = items.filter((x) => !q || `${x.item} ${x.category}`.toLowerCase().includes(q.toLowerCase()));
  const cur = items.find((x) => x.item === use);
  const rcur = items.find((x) => x.item === recv);
  const me = data.providers[0]?.name ?? "Staff";

  /** Takes from the lot that expires first, then the next, and records each lot used. */
  function useStock() {
    if (!cur) return;
    let left = Math.min(useQty, cur.qty);
    const taken: string[] = [];
    update((d) => {
      for (const l of d.stock!.filter((y) => y.item === cur.item && y.qty > 0).sort((a, b) => a.expires.localeCompare(b.expires))) {
        if (!left) break;
        const n = Math.min(left, l.qty);
        l.qty -= n; left -= n;
        taken.push(`${n} from lot ${l.lot}`);
        d.stockUse = d.stockUse ?? [];
        d.stockUse.unshift({ id: uid("SU-"), at: new Date().toISOString(), item: l.item, lot: l.lot, qty: n, unit: l.unit, patientId: usePt || undefined, by: me, note: usePt ? "Used in visit" : "Used in clinic" });
      }
      logAudit(d, "Used stock", `${cur.item}, ${useQty} ${cur.unit}`);
    });
    toast(`Recorded ${taken.join(", ")}`);
    setUse(null); setUseQty(1); setUsePt("");
  }
  function receive() {
    if (!rcur || !rLot.trim() || !rExp) return;
    update((d) => {
      d.stock!.push({ id: uid("LOT-"), item: rcur.item, category: rcur.category, unit: rcur.unit, lot: rLot.trim().toUpperCase(), expires: new Date(rExp).toISOString(), qty: rQty, location: rcur.lots[0]?.location ?? "Supply room", costPerUnit: rcur.cost, reorderAt: rcur.reorderAt, vendor: rcur.vendor });
      logAudit(d, "Received stock", `${rcur.item}, lot ${rLot.trim().toUpperCase()}, ${rQty} ${rcur.unit}`);
    });
    toast(`Added lot ${rLot.toUpperCase()} to ${rcur.item}`);
    setRecv(null); setRLot(""); setRExp(""); setRQty(10);
  }
  function reorder() {
    const byVendor = new Map<string, typeof low>();
    for (const x of low) byVendor.set(x.vendor, [...(byVendor.get(x.vendor) ?? []), x]);
    update((d) => {
      for (const [vendor, list] of byVendor) {
        const amount = list.reduce((s, x) => s + Math.max(x.reorderAt * 2 - x.qty, 1) * x.cost, 0);
        d.bills.unshift({ id: uid("PO-"), vendor, category: "Medical supplies", amount: Math.round(amount * 100) / 100, due: new Date(Date.now() + 30 * DAY).toISOString(), status: "needs approval", memo: `Purchase order: ${list.map((x) => `${x.item} x${Math.max(x.reorderAt * 2 - x.qty, 1)}`).join(", ")}`, poMatch: true });
      }
      logAudit(d, "Created purchase orders", `${byVendor.size} vendors, ${low.length} items`);
    });
    toast(`${byVendor.size} purchase order${byVendor.size === 1 ? "" : "s"} sent to Finance for approval`);
  }

  return (
    <div className="page stack s16">
      <PageHead title="Inventory" sub="Supplies, vaccines and dispensed stock, tracked by lot. Arrow uses the lot that expires first and tells you when to reorder." >{low.length > 0 && <button className="btn cta" onClick={reorder}>Reorder {low.length} low item{low.length === 1 ? "" : "s"}</button>}</PageHead>
      <div className="grid g4">
        <Kpi label="Items tracked" value={String(items.length)} />
        <Kpi label="Stock value" value={money(value)} />
        <Kpi label="At or below reorder point" value={String(low.length)} tone={low.length ? "warn" : undefined} icon="box" />
        <Kpi label="Lots expiring in 60 days" value={String(expiring.length)} tone={expiring.length ? "warn" : undefined} icon="clock" />
      </div>
      {expiring.length > 0 && (
        <div className="card">
          <div className="ch"><h2>Use these first</h2><span className="tiny muted">Lots expiring soonest</span></div>
          <div className="list">
            {expiring.slice(0, 5).map((l) => (
              <div key={l.id} className="row sb">
                <div><div className="b">{l.item}</div><div className="tiny muted">Lot {l.lot} · {l.qty} {l.unit} · {l.location}</div></div>
                <span className={`pill ${daysTo(l.expires) <= 14 ? "bad" : "warn"}`}>{daysTo(l.expires) <= 0 ? "Expired" : `Expires in ${daysTo(l.expires)} days`}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="tabs" role="tablist">
        {([["stock", "On hand"], ["lots", "All lots"], ["log", "Usage log"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "stock" && (
        <div className="card tw pad0">
          <div className="row sb" style={{ padding: 12 }}><input className="in" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search items" /></div>
          {shown.length === 0 ? <EmptyState art="search" title="No items match" hint="Try another name." /> : (
            <table className="t resp">
              <thead><tr><th>Item</th><th>On hand</th><th>Next lot to use</th><th>Reorder at</th><th>Vendor</th><th></th></tr></thead>
              <tbody>
                {shown.map((x) => (
                  <tr key={x.item}>
                    <td><div className="b">{x.item}</div><div className="tiny muted">{x.category}</div></td>
                    <td><span className={`pill ${x.qty <= x.reorderAt ? "warn" : "ok"}`}>{x.qty} {x.unit}</span></td>
                    <td className="small">{x.lots[0] ? `${x.lots[0].lot}, expires ${date(x.lots[0].expires, { month: "short", year: "numeric" })}` : "None"}</td>
                    <td className="small">{x.reorderAt}</td>
                    <td className="small"><BrandName name={x.vendor} /></td>
                    <td><div className="row"><button className="btn sm" onClick={() => setUse(x.item)} disabled={!x.qty}>Use</button><button className="btn sm ghost" onClick={() => setRecv(x.item)}>Receive</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {tab === "lots" && (
        <div className="card tw pad0">
          <table className="t resp">
            <thead><tr><th>Item</th><th>Lot</th><th>Expires</th><th>Qty</th><th>Location</th></tr></thead>
            <tbody>
              {[...lots].filter((l) => l.qty > 0).sort((a, b) => a.item.localeCompare(b.item) || a.expires.localeCompare(b.expires)).map((l) => (
                <tr key={l.id}><td className="b">{l.item}</td><td className="mono small">{l.lot}</td><td className="small">{date(l.expires, { month: "short", day: "numeric", year: "numeric" })}</td><td className="small">{l.qty} {l.unit}</td><td className="small">{l.location}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "log" && (
        <div className="card">
          {uses.length === 0 ? <EmptyState art="box" title="Nothing used yet" hint="Each use is recorded with its lot number, so a recall can be traced to the patient." /> : (
            <div className="list">
              {uses.slice(0, 40).map((u) => (
                <div key={u.id} className="row sb">
                  <div><div className="b">{u.item} · {u.qty} {u.unit}</div><div className="tiny muted">Lot {u.lot} · {u.patientId ? data.patients.find((p) => p.id === u.patientId)?.name : u.note} · {u.by}</div></div>
                  <span className="tiny muted nowrap">{date(u.at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {cur && (
        <Drawer title={`Use ${cur.item}`} onClose={() => setUse(null)} footer={<button className="btn cta" onClick={useStock}>Record use</button>}>
          <div className="stack">
            <label className="stack tiny">Quantity ({cur.unit})<input className="in" type="number" min={1} max={cur.qty} value={useQty} onChange={(e) => setUseQty(Math.max(1, Number(e.target.value)))} /></label>
            <label className="stack tiny">Patient (optional)<select className="in" value={usePt} onChange={(e) => setUsePt(e.target.value)}><option value="">Not for a patient</option>{data.patients.slice(0, 60).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <p className="tiny muted">Taken from lot {cur.lots[0]?.lot}, which expires first ({date(cur.lots[0]?.expires ?? new Date().toISOString(), { month: "short", year: "numeric" })}).</p>
          </div>
        </Drawer>
      )}
      {rcur && (
        <Drawer title={`Receive ${rcur.item}`} onClose={() => setRecv(null)} footer={<button className="btn cta" onClick={receive} disabled={!rLot.trim() || !rExp}>Add to stock</button>}>
          <div className="stack">
            <label className="stack tiny">Lot number<input className="in" value={rLot} onChange={(e) => setRLot(e.target.value)} placeholder="From the box label" /></label>
            <label className="stack tiny">Expiration date<input className="in" type="date" value={rExp} onChange={(e) => setRExp(e.target.value)} /></label>
            <label className="stack tiny">Quantity ({rcur.unit})<input className="in" type="number" min={1} value={rQty} onChange={(e) => setRQty(Math.max(1, Number(e.target.value)))} /></label>
          </div>
        </Drawer>
      )}
    </div>
  );
}
