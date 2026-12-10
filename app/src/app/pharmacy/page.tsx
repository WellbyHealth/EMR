"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { recordPayment } from "@/lib/ledger";
import { useQuery } from "@/lib/useQuery";
import { SPECIALTIES } from "@/lib/specialties";
import { date, money, uid } from "@/lib/format";
import { checkRx } from "@/lib/safety";
import type { DispenseOrder } from "@/lib/types";
import { Drawer, Kpi, PageHead, label } from "@/components/ui";
import { BrandIcon, BrandName } from "@/components/BrandIcon";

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
  const [review, setReview] = useState<string | null>(null);
  useEffect(() => { if (qNew) setRxFor(qNew); }, [qNew]);
  useEffect(() => { if (qTab === "store") setTab("store"); if (qP) setRecFor(qP); }, [qTab, qP]);

  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const prod = (id: string) => data.products.find((p) => p.id === id)!;
  const sold = data.orders.filter((o) => o.status !== "recommended");
  const revenue = sold.reduce((s, o) => s + o.total, 0);
  const margin = sold.reduce((s, o) => s + o.items.reduce((m, it) => m + (prod(it.productId).price - prod(it.productId).cost) * it.qty, 0), 0);

  return (
    <div className="page stack s16">
      <PageHead title={cfg.kind === "vet" ? "Pharmacy and store" : "Prescriptions and dispensary"} sub={`E-prescribing plus ${cfg.kind === "vet" ? "an online store for preventives, food, and home care" : "practitioner-grade products shipped to the patient's door"}, recommended right from the visit.`}>
        <div className="seg"><button className={tab === "rx" ? "on" : ""} onClick={() => setTab("rx")}>Prescriptions</button><button className={tab === "store" ? "on" : ""} onClick={() => setTab("store")}>{cfg.kind === "vet" ? "Store" : "Dispensary"}</button></div>
        {tab === "rx" ? <button className="btn cta" onClick={() => setRxFor(data.patients[0].id)}>New prescription</button> : <button className="btn cta" onClick={() => setRecFor(data.patients[0].id)}>Recommend products</button>}
      </PageHead>

      {tab === "rx" && (
        <>
          <div className="grid g4">
            <Kpi label="Sent this week" value={String(data.prescriptions.filter((r) => r.status !== "draft").length)} />
            <Kpi label="Awaiting signature" value={String(data.prescriptions.filter((r) => r.status === "draft").length)} />
            <Kpi label="Refill requests" value={String(data.threads.filter((t) => t.status === "open" && /refill/i.test(t.subject + " " + (t.messages[t.messages.length - 1]?.body ?? ""))).length)} delta="Open in the inbox" />
            <Kpi label="Filled" value={String(data.prescriptions.filter((r) => r.status === "filled").length)} delta="Confirmed by the pharmacy" />
          </div>
          <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Prescriptions">
            <table className="t resp">
              <thead><tr><th>{cfg.kind === "vet" ? "Pet" : "Patient"}</th><th>Medication</th><th>Sig</th><th>Qty / refills</th><th>Pharmacy</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.prescriptions.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/patients/${r.patientId}`} className="b">{pt(r.patientId).name}</Link><div className="tiny muted">{date(r.at)}</div></td>
                    <td>{r.drug}</td><td className="small">{r.sig}</td><td>{r.qty} / {r.refills}</td><td className="small"><BrandName name={r.pharmacy} /></td>
                    <td><span className={`pill ${r.status === "draft" ? "warn" : r.status === "filled" ? "ok" : "peri"}`}>{label(r.status)}</span></td>
                    <td className="right">{r.status === "draft" && <button className="btn sm ink" onClick={() => setReview(r.id)}>Review & sign</button>}</td>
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
      {review && <RxDrawer patientId={data.prescriptions.find((x) => x.id === review)!.patientId} draftId={review} onClose={() => setReview(null)} />}
      {recFor && <RecDrawer patientId={recFor} onClose={() => setRecFor(null)} />}
    </div>
  );
}

function RxDrawer({ patientId, draftId, onClose }: { patientId: string; draftId?: string; onClose: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const cfg = SPECIALTIES[specialty];
  const existing = draftId ? data.prescriptions.find((x) => x.id === draftId) : undefined;
  const startI = existing ? Math.max(0, cfg.rx.findIndex((r) => r.drug === existing.drug)) : 0;
  const [pid, setPid] = useState(patientId);
  const [i, setI] = useState(startI);
  const [sig, setSig] = useState(existing?.sig ?? cfg.rx[startI].sig);
  const [qty, setQty] = useState(existing?.qty ?? cfg.rx[startI].qty);
  const [refills, setRefills] = useState(existing?.refills ?? 1);
  const [pharm, setPharm] = useState(existing?.pharmacy ?? (data.kind === "vet" ? "In-house pharmacy" : "CVS #4410, Main St"));
  const [ack, setAck] = useState(false);
  const p = data.patients.find((x) => x.id === pid)!;
  const drug = existing && i === startI && !cfg.rx.some((r) => r.drug === existing.drug) ? existing.drug : cfg.rx[i].drug;
  const chk = checkRx(drug, p);
  const blocked = !!chk.allergy || (chk.interactions.length > 0 && !ack) || !sig.trim() || !qty.trim();
  function send() {
    update((d) => {
      if (existing) {
        const x = d.prescriptions.find((y) => y.id === existing.id)!;
        Object.assign(x, { drug, sig, qty, refills, pharmacy: pharm, status: "sent", at: new Date().toISOString() });
      } else d.prescriptions.unshift({ id: uid("rx"), patientId: pid, drug, sig, qty, refills, pharmacy: pharm, status: "sent", at: new Date().toISOString() });
      d.activity.unshift({ at: new Date().toISOString(), text: `Prescription sent: ${drug} for ${p.name}`, module: "Rx" });
    });
    toast("Prescription sent (simulated, no real pharmacy contacted)");
    onClose();
  }
  return (
    <Drawer title={existing ? "Review and sign prescription" : "New prescription"} onClose={onClose} footer={<div className="row sb"><span className="tiny muted">{chk.allergy ? "Blocked by an allergy." : chk.interactions.length && !ack ? "Review the interaction to continue." : "Controlled substances need EPCS setup."}</span><button className="btn cta" onClick={send} disabled={blocked}>Sign & send</button></div>}>
      <div className="stack s16">
        <label className="field"><span>{data.kind === "vet" ? "Pet" : "Patient"}</span><select className="in" value={pid} disabled={!!existing} onChange={(e) => { setPid(e.target.value); setAck(false); }}>{data.patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="field"><span>Medication</span><select className="in" value={i} onChange={(e) => { const n = Number(e.target.value); setI(n); setSig(cfg.rx[n].sig); setQty(cfg.rx[n].qty); setAck(false); }}>{cfg.rx.map((r, k) => <option key={r.drug} value={k}>{r.drug}</option>)}</select></label>
        <label className="field"><span>Directions</span><input className="in" value={sig} onChange={(e) => setSig(e.target.value)} /></label>
        <div className="grid g2">
          <label className="field"><span>Quantity</span><input className="in" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
          <label className="field"><span>Refills</span><input className="in" type="number" min={0} max={11} value={refills} onChange={(e) => setRefills(Math.max(0, Math.min(11, Number(e.target.value))))} /></label>
        </div>
        <label className="field"><span>Pharmacy</span><span className="brand-pick"><BrandIcon name={pharm} size={22} /><select className="in" value={pharm} onChange={(e) => setPharm(e.target.value)}>{(data.kind === "vet" ? ["In-house pharmacy", "Chewy Pharmacy", "Covetrus Vetsource home delivery"] : ["CVS #4410, Main St", "Walgreens #1182", "Costco Pharmacy", "Mail order (Amazon Pharmacy)"]).map((x) => <option key={x}>{x}</option>)}</select></span></label>
        <div>
          <h4 style={{ marginBottom: 6 }}>Safety checks</h4>
          <ul className="checks">
            <li className={chk.allergy ? "no" : "ok"}><span aria-hidden="true">{chk.allergy ? "✕" : "✓"}</span> {chk.allergy ?? `Allergies: ${p.allergies.join(", ") || "none on file"}. No conflict.`}</li>
            {chk.interactions.length ? chk.interactions.map((x) => <li key={x} className="soft"><span aria-hidden="true">!</span> {x}</li>) : <li className="ok"><span aria-hidden="true">✓</span> No interactions with {p.meds.filter((m) => m !== "None").length} current meds</li>}
            {chk.duplicate && <li className="soft"><span aria-hidden="true">!</span> {chk.duplicate}</li>}
            <li className="ok"><span aria-hidden="true">✓</span> {data.kind === "insurance" ? `Formulary (${p.payer}): covered, tier 1` : "Cash price checked at the selected pharmacy"}</li>
          </ul>
          {chk.interactions.length > 0 && !chk.allergy && <label className="row small ack" style={{ marginTop: 8 }}><input type="checkbox" checked={ack} onChange={() => setAck(!ack)} /> I&apos;ve reviewed the interaction and want to prescribe</label>}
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
      d.threads.unshift({ id: uid("th"), patientId: pid, subject: "Your recommended products", unread: false, status: "done", assignee: "Front desk", priority: "normal", messages: [{ id: uid("m"), dir: "out", channel: "portal", author: d.providers[0].name, body: `Hi ${p.firstName}, here are the products we discussed. Tap to order and we'll ship them to you: ${shortLink("p", pid, specialty)}`, at: new Date().toISOString() }] });
    });
    toast("Recommendation sent to the patient portal with a one-tap checkout (simulated)");
    onClose();
  }
  return (
    <Drawer title="Recommend products" onClose={onClose} footer={<div className="row sb"><span className="b">{money(total)}</span><button className="btn cta" onClick={send} disabled={!pick.length}>Send to {data.kind === "vet" ? "owner" : "patient"} portal</button></div>}>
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
