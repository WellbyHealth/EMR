"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { recordPayment } from "@/lib/ledger";
import { useQuery } from "@/lib/useQuery";
import { SPECIALTIES } from "@/lib/specialties";
import { date, money, uid } from "@/lib/format";
import type { DispenseOrder } from "@/lib/types";
import { Drawer, Kpi, PageHead, label } from "@/components/ui";

const NEXT: Record<DispenseOrder["status"], DispenseOrder["status"] | null> = { recommended: "paid", paid: "shipped", shipped: "delivered", delivered: null };

export default function Pharmacy() {
  const { data, specialty, update, toast } = useStore();
  const cfg = SPECIALTIES[specialty];
  const qNew = useQuery("new");
  const qTab = useQuery("tab");
  const qP = useQuery("p");
  const [tab, setTab] = useState<"rx" | "store">("rx");
  const [rxFor, setRxFor] = useState<string | null>(null);
  const [recFor, setRecFor] = useState<string | null>(null);
  useEffect(() => { if (qNew) setRxFor(qNew); }, [qNew]);
  useEffect(() => { if (qTab === "store") setTab("store"); if (qP) setRecFor(qP); }, [qTab, qP]);

  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const prod = (id: string) => data.products.find((p) => p.id === id)!;
  const sold = data.orders.filter((o) => o.status !== "recommended");
  const revenue = sold.reduce((s, o) => s + o.total, 0);
  const margin = sold.reduce((s, o) => s + o.items.reduce((m, it) => m + (prod(it.productId).price - prod(it.productId).cost) * it.qty, 0), 0);

  return (
    <div className="page stack s16">
      <PageHead title={cfg.kind === "vet" ? "Pharmacy & store" : "Rx & dispensary"} sub={`E-prescribing plus ${cfg.kind === "vet" ? "an online store for preventives, food, and home care" : "practitioner-grade products shipped to the patient's door"}, recommended right from the visit.`}>
        <div className="seg"><button className={tab === "rx" ? "on" : ""} onClick={() => setTab("rx")}>Prescriptions</button><button className={tab === "store" ? "on" : ""} onClick={() => setTab("store")}>{cfg.kind === "vet" ? "Store" : "Dispensary"}</button></div>
        {tab === "rx" ? <button className="btn cta" onClick={() => setRxFor(data.patients[0].id)}>New prescription</button> : <button className="btn cta" onClick={() => setRecFor(data.patients[0].id)}>Recommend products</button>}
      </PageHead>

      {tab === "rx" && (
        <>
          <div className="grid g4">
            <Kpi label="Sent this week" value={String(data.prescriptions.filter((r) => r.status !== "draft").length)} />
            <Kpi label="Awaiting signature" value={String(data.prescriptions.filter((r) => r.status === "draft").length)} />
            <Kpi label="Refill requests" value="3" delta="From inbox and voice agent" />
            <Kpi label="Avg time to send" value="38s" delta="With safety checks" up />
          </div>
          <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Prescriptions">
            <table className="t resp">
              <thead><tr><th>{cfg.kind === "vet" ? "Pet" : "Patient"}</th><th>Medication</th><th>Sig</th><th>Qty / refills</th><th>Pharmacy</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.prescriptions.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/patients/${r.patientId}`} className="b">{pt(r.patientId).name}</Link><div className="tiny muted">{date(r.at)}</div></td>
                    <td>{r.drug}</td><td className="small">{r.sig}</td><td>{r.qty} / {r.refills}</td><td className="small">{r.pharmacy}</td>
                    <td><span className={`pill ${r.status === "draft" ? "warn" : r.status === "filled" ? "ok" : "peri"}`}>{label(r.status)}</span></td>
                    <td className="right">{r.status === "draft" && <button className="btn sm ink" onClick={() => { update((d) => { d.prescriptions.find((x) => x.id === r.id)!.status = "sent"; }); toast("Signed and sent (simulated)"); }}>Sign & send</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "store" && (
        <>
          <div className="grid g4">
            <Kpi label="Product revenue" value={money(revenue)} delta={`${sold.length} orders`} up />
            <Kpi label="Gross margin" value={money(margin)} delta={`${revenue ? Math.round((margin / revenue) * 100) : 0}% margin, no inventory for drop-ship`} up />
            <Kpi label="Autoship subscribers" value={String(data.orders.filter((o) => o.autoship).length)} delta="Refills ship automatically" />
            <Kpi label="Low stock" value={String(data.products.filter((p) => p.stock < 10).length)} delta="Auto-reorder suggested in Finance" />
          </div>
          <div className="split">
            <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Orders">
              <div className="ch" style={{ padding: "16px 18px 4px" }}><h2>Orders</h2></div>
              <table className="t resp">
                <thead><tr><th>Order</th><th>For</th><th>Items</th><th>Status</th><th className="right">Total</th><th /></tr></thead>
                <tbody>
                  {data.orders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.id}<div className="tiny muted">{date(o.at)}{o.autoship ? " · autoship" : ""}</div></td>
                      <td><Link href={`/patients/${o.patientId}`}>{pt(o.patientId).name}</Link></td>
                      <td className="small">{o.items.map((it) => prod(it.productId).name).join(", ")}</td>
                      <td><span className={`pill ${o.status === "recommended" ? "warn" : o.status === "delivered" ? "ok" : "peri"}`}>{label(o.status)}</span></td>
                      <td className="right">{money(o.total)}</td>
                      <td className="right">{NEXT[o.status] && <button className="btn sm" onClick={() => update((d) => { const x = d.orders.find((y) => y.id === o.id)!; x.status = NEXT[o.status]!; if (o.status === "recommended") recordPayment(d, { patientId: o.patientId, amount: o.total, method: "Card on file", kind: "Dispensary order" }); })}>{o.status === "recommended" ? "Mark paid" : o.status === "paid" ? "Ship" : "Delivered"}</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card">
              <h2>Catalog</h2>
              <div className="list">
                {data.products.map((p) => (
                  <div key={p.id} className="row sb">
                    <div><div className="b small">{p.name}</div><div className="tiny muted">{p.category} · cost {money(p.cost)} · {p.stock} in stock</div></div>
                    <div className="right"><div className="b">{money(p.price)}</div>{p.stock < 10 && <span className="pill warn">Low</span>}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {rxFor && <RxDrawer patientId={rxFor} onClose={() => setRxFor(null)} />}
      {recFor && <RecDrawer patientId={recFor} onClose={() => setRecFor(null)} />}
    </div>
  );
}

function RxDrawer({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const cfg = SPECIALTIES[specialty];
  const [pid, setPid] = useState(patientId);
  const [i, setI] = useState(0);
  const [sig, setSig] = useState(cfg.rx[0].sig);
  const [qty, setQty] = useState(cfg.rx[0].qty);
  const [refills, setRefills] = useState(1);
  const [pharm, setPharm] = useState(data.kind === "vet" ? "In-house pharmacy" : "CVS #4410, Main St");
  const p = data.patients.find((x) => x.id === pid)!;
  const allergyHit = p.allergies.some((a) => (a === "Penicillin" && /amox|clavamox/i.test(cfg.rx[i].drug)) || (a === "Sulfa" && /sulfa/i.test(cfg.rx[i].drug)));
  function send() {
    update((d) => {
      d.prescriptions.unshift({ id: uid("rx"), patientId: pid, drug: cfg.rx[i].drug, sig, qty, refills, pharmacy: pharm, status: "sent", at: new Date().toISOString() });
      d.activity.unshift({ at: new Date().toISOString(), text: `Prescription sent: ${cfg.rx[i].drug} for ${p.name}`, module: "Rx" });
    });
    toast("Prescription sent (simulated, no real pharmacy contacted)");
    onClose();
  }
  return (
    <Drawer title="New prescription" onClose={onClose} footer={<div className="row sb"><span className="tiny muted">Controlled substances need EPCS setup (later step).</span><button className="btn cta" onClick={send} disabled={allergyHit}>Sign & send</button></div>}>
      <div className="stack s16">
        <label className="field"><span>{data.kind === "vet" ? "Pet" : "Patient"}</span><select className="in" value={pid} onChange={(e) => setPid(e.target.value)}>{data.patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="field"><span>Medication</span><select className="in" value={i} onChange={(e) => { const n = Number(e.target.value); setI(n); setSig(cfg.rx[n].sig); setQty(cfg.rx[n].qty); }}>{cfg.rx.map((r, k) => <option key={r.drug} value={k}>{r.drug}</option>)}</select></label>
        <label className="field"><span>Directions</span><input className="in" value={sig} onChange={(e) => setSig(e.target.value)} /></label>
        <div className="grid g2">
          <label className="field"><span>Quantity</span><input className="in" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
          <label className="field"><span>Refills</span><input className="in" type="number" min={0} value={refills} onChange={(e) => setRefills(Number(e.target.value))} /></label>
        </div>
        <label className="field"><span>Pharmacy</span><select className="in" value={pharm} onChange={(e) => setPharm(e.target.value)}>{(data.kind === "vet" ? ["In-house pharmacy", "Chewy Pharmacy", "Covetrus Vetsource home delivery"] : ["CVS #4410, Main St", "Walgreens #1182", "Costco Pharmacy", "Mail order (Amazon Pharmacy)"]).map((x) => <option key={x}>{x}</option>)}</select></label>
        <div>
          <h4 style={{ marginBottom: 6 }}>Safety checks</h4>
          <div className="small row"><span className={allergyHit ? "down" : "up"}>{allergyHit ? "✕" : "✓"}</span> Allergies: {p.allergies.join(", ") || "none on file"}{allergyHit ? " (conflict)" : ""}</div>
          <div className="small row"><span className="up">✓</span> Interactions with {p.meds.length} current meds: none significant</div>
          <div className="small row"><span className="up">✓</span> {data.kind === "insurance" ? `Formulary (${p.payer}): Tier 1, est. copay $10` : "Price check: lowest cash price at selected pharmacy"}</div>
        </div>
      </div>
    </Drawer>
  );
}

function RecDrawer({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const [pid, setPid] = useState(patientId);
  const [pick, setPick] = useState<string[]>(data.products.slice(0, 2).map((x) => x.id));
  const [autoship, setAutoship] = useState(true);
  const total = pick.reduce((s, id) => s + data.products.find((x) => x.id === id)!.price, 0);
  function send() {
    const p = data.patients.find((x) => x.id === pid)!;
    update((d) => {
      d.orders.unshift({ id: `ORD-${3300 + d.orders.length}`, patientId: pid, items: pick.map((id) => ({ productId: id, qty: 1 })), total, status: "recommended", at: new Date().toISOString(), autoship });
      d.threads.unshift({ id: uid("th"), patientId: pid, subject: "Your recommended products", unread: false, status: "done", assignee: "Front desk", priority: "normal", messages: [{ id: uid("m"), dir: "out", channel: "sms", author: d.providers[0].name, body: `Hi ${p.firstName}, here are the products we discussed. Tap to order and we'll ship them to you: ${shortLink("p", pid, specialty)}`, at: new Date().toISOString() }] });
    });
    toast("Recommendation texted with a one-tap checkout link (simulated)");
    onClose();
  }
  return (
    <Drawer title="Recommend products" onClose={onClose} footer={<div className="row sb"><span className="b">{money(total)}</span><button className="btn cta" onClick={send} disabled={!pick.length}>Text to {data.kind === "vet" ? "owner" : "patient"}</button></div>}>
      <div className="stack s16">
        <label className="field"><span>For</span><select className="in" value={pid} onChange={(e) => setPid(e.target.value)}>{data.patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <div className="list">
          {data.products.map((p) => (
            <label key={p.id} className="row sb">
              <span className="row"><input type="checkbox" checked={pick.includes(p.id)} onChange={() => setPick((x) => (x.includes(p.id) ? x.filter((y) => y !== p.id) : [...x, p.id]))} /> {p.name}</span>
              <span>{money(p.price)}</span>
            </label>
          ))}
        </div>
        <label className="row small"><input type="checkbox" checked={autoship} onChange={() => setAutoship(!autoship)} /> Offer autoship (refills every 30 days)</label>
      </div>
    </Drawer>
  );
}
