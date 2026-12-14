"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { logAudit } from "@/lib/extras";
import { date, time, uid } from "@/lib/format";
import {
  MAP_LABEL, MAP_SIZE, mapsFor, mirrors, templatesFor, deductStock, fmtDose, mirrorX, nextLot, onHand, onMidline, procProducts, regionAt, regionList, totals,
  type ProcProduct,
} from "@/lib/procedures";
import type { Patient, Procedure, ProcMap, ProcMapKind, ProcPhoto, ProcPoint } from "@/lib/types";
import { AnatomyArt, photoSrc } from "./Anatomy";
import { EmptyState } from "./ui";
import { Icon } from "./Icon";
import { TH } from "./Tone";

const STATUS: Record<Procedure["status"], [string, string]> = { planned: ["Planned", "peri"], "in-progress": ["In progress", "warn"], completed: ["Completed", "ok"] };

/** Downscale a photo from the camera or library to at most 1000 px, so it fits in the browser's storage. */
async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally { URL.revokeObjectURL(url); }
}

/** The Procedures tab on a patient record: every charted procedure, and the open one's sheet. */
export function PatientProcedures({ p }: { p: Patient }) {
  const { data, specialty, update, toast } = useStore();
  const list = useMemo(() => (data.procedures ?? []).filter((x) => x.patientId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.procedures, p.id]);
  const [open, setOpen] = useState<string | null>(() => (list.find((x) => x.status !== "completed") ?? list[0])?.id ?? null);
  const [tpl, setTpl] = useState(0);
  const templates = templatesFor(specialty, p.pet?.species);
  const cur = list.find((x) => x.id === open);
  const prov = (id: string) => data.providers.find((x) => x.id === id)?.name ?? "";

  function create() {
    const t = templates[tpl];
    if (!t) return;
    const id = uid("PR-");
    update((d) => {
      d.procedures = d.procedures ?? [];
      d.procedures.push({ id, patientId: p.id, providerId: d.providers[0].id, title: t.title, code: t.code, status: "planned", createdAt: new Date().toISOString(), maps: [{ id: "m1", kind: t.map }], points: [], photos: [], notes: "" });
      logAudit(d, "Started a procedure chart", `${p.name}, ${t.title}`);
    });
    setOpen(id);
    toast(`${t.title} added. Tap the map to place points.`);
  }

  return (
    <div className="stack s16">
      <div className="card">
        <div className="ch"><TH as="h2" tone="med" icon="syringe">Procedures</TH>
          {templates.length > 0 && (
            <div className="row an-new">
              <select className="in" value={tpl} onChange={(e) => setTpl(+e.target.value)} aria-label="Procedure type">
                {templates.map((t, i) => <option key={t.title} value={i}>{t.title}</option>)}
              </select>
              <button className="btn sm cta" onClick={create}><Icon name="plus" size={14} /> New</button>
            </div>
          )}
        </div>
        {list.length === 0 ? <EmptyState art="syringe" title="No procedures charted yet" hint="Pick a procedure type and press New. Then tap the map where each injection goes." /> : (
          <ul className="list an-list">
            {list.map((x) => {
              const n = x.points.length;
              return (
                <li key={x.id}><button className={`row sb an-li ${x.id === open ? "on" : ""}`} aria-current={x.id === open} onClick={() => setOpen(x.id)}>
                  <div>
                    <div className="b">{x.title}</div>
                    <div className="tiny muted">{date(x.completedAt ?? x.createdAt, { month: "short", day: "numeric", year: "numeric" })} · {prov(x.providerId)} · {n} point{n === 1 ? "" : "s"}{x.code ? ` · ${x.code}` : ""}</div>
                  </div>
                  <span className={`pill ${STATUS[x.status][1]}`}>{STATUS[x.status][0]}</span>
                </button></li>
              );
            })}
          </ul>
        )}
      </div>
      {cur && <ProcedureSheet key={cur.id} proc={cur} p={p} />}
    </div>
  );
}

function ProcedureSheet({ proc, p }: { proc: Procedure; p: Patient }) {
  const { data, specialty, update, toast } = useStore();
  const products = procProducts(specialty);
  const locked = proc.status === "completed";
  const [mapId, setMapId] = useState(proc.maps[0]?.id);
  const firstProduct = products.find((x) => proc.points.some((pt) => pt.productId === x.id)) ?? products[0];
  const [productId, setProductId] = useState(firstProduct?.id);
  const product = products.find((x) => x.id === productId) ?? products[0];
  const [dose, setDose] = useState(product?.defaultDose ?? 1);
  const [mirror, setMirror] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const map = proc.maps.find((m) => m.id === mapId) ?? proc.maps[0];
  const pts = proc.points.filter((x) => x.mapId === map?.id);
  const tot = totals(proc, products);
  const me = data.providers.find((x) => x.id === proc.providerId)?.name ?? data.providers[0].name;
  const by = (id: string) => products.find((x) => x.id === id);

  useEffect(() => { if (product) setDose(product.defaultDose); }, [productId]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Change this procedure in the saved practice. */
  const edit = (fn: (x: Procedure) => void) => update((d) => { const x = d.procedures!.find((y) => y.id === proc.id); if (x) fn(x); });

  function place(x: number, y: number) {
    if (locked || !map || !product) return;
    const a = uid("pt"), b = uid("pt");
    const both = mirror && mirrors(map.kind) && !onMidline(x);
    const mk = (id: string, px: number, pair?: string): ProcPoint => ({ id, mapId: map.id, x: +px.toFixed(3), y: +y.toFixed(3), productId: product.id, dose, region: regionAt(map.kind, px, y), pair });
    edit((pr) => {
      pr.points.push(mk(a, x, both ? b : undefined));
      if (both) pr.points.push(mk(b, mirrorX(x), a));
      if (pr.status === "planned" && pr.points.length === 1) { /* stays planned until Start */ }
    });
    setSel(a);
  }
  function setPointDose(id: string, v: number) {
    edit((pr) => {
      const t = pr.points.find((x) => x.id === id);
      if (!t) return;
      t.dose = Math.max(0, +v.toFixed(2));
      if (mirror && t.pair) { const q = pr.points.find((x) => x.id === t.pair); if (q) q.dose = t.dose; }
    });
  }
  function remove(id: string) {
    edit((pr) => {
      const t = pr.points.find((x) => x.id === id);
      pr.points = pr.points.filter((x) => x.id !== id && !(mirror && t?.pair === x.id));
      pr.points.forEach((x) => { if (x.pair === id) x.pair = undefined; });
    });
    setSel(null);
  }
  function undo() {
    const last = proc.points[proc.points.length - 1];
    if (last) remove(last.pair && proc.points[proc.points.length - 2]?.id === last.pair ? last.pair : last.id);
  }
  function addMap(kind: ProcMapKind, photo?: string) {
    const id = uid("m");
    edit((pr) => { pr.maps.push({ id, kind, photo }); });
    setMapId(id);
  }
  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>, as: "map" | "before" | "after") {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const src = await readPhoto(f);
      if (as === "map") { addMap("photo", src); toast("Photo added as a map. Tap it to place points."); return; }
      edit((pr) => { pr.photos.push({ id: uid("ph"), kind: as, src, caption: as === "before" ? "Before" : "After", at: new Date().toISOString() }); });
      toast(`${as === "before" ? "Before" : "After"} photo added`);
    } catch { toast("That photo couldn't be read. Try a JPEG or PNG."); }
  }
  function start() {
    edit((pr) => { pr.status = "in-progress"; pr.startedAt = new Date().toISOString(); });
    toast("Procedure started");
  }
  function complete() {
    let short: string[] = [];
    update((d) => {
      const pr = d.procedures!.find((y) => y.id === proc.id)!;
      short = deductStock(d, pr, products, me).short;
      const now = new Date().toISOString();
      pr.status = "completed"; pr.startedAt = pr.startedAt ?? now; pr.completedAt = now; pr.completedBy = me;
      const used = totals(pr, products).map((t) => `${fmtDose(t.dose, t.product.unit)} ${t.product.name.split(" (")[0]}`).join(", ");
      d.activity.unshift({ at: now, text: `${pr.title} completed for ${p.name}: ${used}. Stock updated.`, module: "EMR" });
      logAudit(d, "Completed a procedure", `${p.name}, ${pr.title}`, me);
    });
    toast(short.length ? `Completed. Short on stock: ${short.join("; ")}` : "Completed. Product taken out of inventory, lot that expires first.");
  }

  const bySel = proc.points.find((x) => x.id === sel);
  const before = proc.photos.filter((x) => x.kind === "before");
  const after = proc.photos.filter((x) => x.kind === "after");

  return (
    <section className="card an-sheet" aria-label={proc.title}>
      <header className="an-head">
        <div className="grow">
          <h2>{proc.title}</h2>
          <div className="tiny muted">
            <span className={`pill ${STATUS[proc.status][1]}`}>{STATUS[proc.status][0]}</span>{" "}
            Added {date(proc.createdAt, { month: "short", day: "numeric", year: "numeric" })}
            {proc.completedAt && <> · Completed {date(proc.completedAt, { month: "short", day: "numeric" })}, {time(proc.completedAt)} by {proc.completedBy}</>}
            {proc.code && <> · CPT {proc.code}</>}
          </div>
        </div>
        {!locked && (
          <div className="row">
            {proc.status === "planned" && <button className="btn sm" onClick={start}><Icon name="arrow" size={14} /> Start</button>}
            <button className="btn sm cta" onClick={complete} disabled={!proc.points.length}><Icon name="check" size={14} /> Complete</button>
          </div>
        )}
      </header>

      <div className="an-body">
        <div className="an-mapcol">
          <div className="an-maps">
            <div className="an-maptabs" role="tablist" aria-label="Maps">
            {proc.maps.map((m) => {
              const n = proc.points.filter((x) => x.mapId === m.id).length;
              return <button key={m.id} role="tab" aria-selected={m.id === map?.id} className={m.id === map?.id ? "on" : ""} onClick={() => { setMapId(m.id); setSel(null); }}>{MAP_LABEL[m.kind]} <span className="tab-n">{n}</span></button>;
            })}
            </div>
            {!locked && (
              <>
                <select className="an-addmap" value="" onChange={(e) => { if (e.target.value) addMap(e.target.value as ProcMapKind); }} aria-label="Add a map">
                  <option value="">Add map</option>
                  {mapsFor(specialty, p.pet?.species).map((k) => <option key={k} value={k}>{MAP_LABEL[k]}</option>)}
                </select>
                <label className="btn sm ghost an-file"><Icon name="image" size={14} /> Patient photo<input type="file" accept="image/*" onChange={(e) => onPhoto(e, "map")} /></label>
              </>
            )}
          </div>

          {!locked && product && (
            <div className="an-tools">
              <select className="in" value={product.id} onChange={(e) => setProductId(e.target.value)} aria-label="Product">
                {products.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
              <Stepper value={dose} unit={product.unit} step={product.step} onChange={setDose} label="Dose per point" />
              {map && mirrors(map.kind) && (
                <label className="an-switch">
                  <span className="switch"><input type="checkbox" role="switch" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /><span /></span>
                  Mirror
                </label>
              )}
              <button className="btn sm ghost" onClick={undo} disabled={!proc.points.length} aria-label="Undo last point" title="Undo last point"><Icon name="back" size={14} /></button>
            </div>
          )}

          {map && <MapCanvas map={map} points={pts} products={products} sel={sel} onSel={setSel} onPlace={place} locked={locked} />}

          {!locked && map && map.kind !== "photo" && (
            <select className="in an-region" value="" onChange={(e) => { const r = regionList(map.kind)[+e.target.value]; if (r) place(r.x, r.y); }} aria-label="Add a point by region">
              <option value="">Add a point by region…</option>
              {regionList(map.kind).map((r, i) => <option key={r.name + i} value={i}>{r.name}</option>)}
            </select>
          )}
          {!locked && <p className="tiny muted an-hint">Tap the map to place a point{mirror && map && mirrors(map.kind) ? " and its mirror on the other side" : ""}. Tap a point to select it.</p>}
        </div>

        <div className="an-side">
          <h3 className="an-sh">Points on {map ? MAP_LABEL[map.kind].toLowerCase() : "this map"}</h3>
          {pts.length === 0 && <p className="small muted">No points yet.</p>}
          <ul className="an-pts">
            {[...pts].sort((a, b) => a.y - b.y || a.x - b.x).map((x) => {
              const pr = by(x.productId);
              return (
                <li key={x.id} className={x.id === sel ? "on" : ""}>
                  <button className="an-pt-name" onClick={() => setSel(x.id === sel ? null : x.id)} aria-pressed={x.id === sel}>
                    <i className="an-dot" style={{ background: pr?.color }} aria-hidden="true" />
                    <span><span className="an-rg">{x.region}</span><span className="tiny muted">{pr?.name.split(" (")[0]}</span></span>
                  </button>
                  {locked || !pr ? <span className="b an-dose">{pr ? fmtDose(x.dose, pr.unit) : x.dose}</span> : (
                    <>
                      <Stepper value={x.dose} unit={pr.unit} step={pr.step} onChange={(v) => setPointDose(x.id, v)} label={`Dose at ${x.region}`} small />
                      <button className="btn ghost sm an-x" onClick={() => remove(x.id)} aria-label={`Remove ${x.region}`}><Icon name="close" size={13} /></button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>

          <h3 className="an-sh">Totals</h3>
          {tot.length === 0 ? <p className="small muted">Place points to see totals.</p> : (
            <div className="an-tot">
              {tot.map((t) => {
                const have = onHand(data, t.product);
                const lot = nextLot(data, t.product);
                const used = proc.lots?.filter((l) => l.productId === t.product.id) ?? [];
                return (
                  <div key={t.product.id} className="an-tot-row">
                    <i className="an-dot" style={{ background: t.product.color }} aria-hidden="true" />
                    <div className="grow">
                      <div className="b">{t.product.name.split(" (")[0]} <span className="an-big">{fmtDose(t.dose, t.product.unit)}</span></div>
                      <div className="tiny muted">
                        {t.count} point{t.count === 1 ? "" : "s"}
                        {t.product.stockUnit === "syringe" && ` · ${t.stockQty} syringe${t.stockQty === 1 ? "" : "s"}`}
                        {locked
                          ? used.length > 0 && <> · Lot {used.map((l) => l.lot).join(", ")}, exp {date(used[0].expires, { month: "short", year: "numeric" })}</>
                          : <> · {+have.toFixed(2)} {t.product.stockUnit} on hand{lot && <>, next lot {lot.lot}</>}</>}
                      </div>
                    </div>
                    {!locked && have < t.stockQty && <span className="pill bad">Short {+(t.stockQty - have).toFixed(2)}</span>}
                    {locked && <span className="pill ok"><Icon name="check" size={12} /> Deducted</span>}
                  </div>
                );
              })}
            </div>
          )}
          {!locked && tot.length > 0 && <p className="tiny muted">Complete takes these out of inventory from the lot that expires first, and records the lot numbers here.</p>}
          {bySel && !locked && <p className="tiny muted" aria-live="polite">Selected: {bySel.region}{bySel.pair ? " (mirrored pair)" : ""}</p>}
        </div>
      </div>

      <div className="an-media">
        <div className="an-mh">
          <h3 className="an-sh">Before and after</h3>
          {!locked || after.length === 0 ? (
            <div className="row">
              <label className="btn sm an-file"><Icon name="image" size={14} /> Before<input type="file" accept="image/*" onChange={(e) => onPhoto(e, "before")} /></label>
              <label className="btn sm an-file"><Icon name="image" size={14} /> After<input type="file" accept="image/*" onChange={(e) => onPhoto(e, "after")} /></label>
            </div>
          ) : null}
        </div>
        {proc.photos.length === 0 ? <p className="small muted">No photos yet. Add a before photo now and an after photo at follow-up.</p>
          : before[0] && after.length ? <Compare before={before[0]} after={after[after.length - 1]} /> : (
            <div className="an-thumbs">{proc.photos.map((ph) => <figure key={ph.id}><img src={photoSrc(ph.src)} alt={`${ph.kind === "before" ? "Before" : "After"} photo`} /><figcaption><b>{ph.kind === "before" ? "Before" : "After"}</b> {ph.caption !== "Before" && ph.caption !== "After" ? ph.caption : date(ph.at, { month: "short", day: "numeric" })}</figcaption></figure>)}</div>
          )}
      </div>

      <div className="an-notes">
        <h3 className="an-sh">Notes</h3>
        {locked ? <p className="small" style={{ whiteSpace: "pre-wrap" }}>{proc.notes || "No notes."}</p>
          : <textarea className="in" rows={3} value={proc.notes} onChange={(e) => edit((pr) => { pr.notes = e.target.value; })} placeholder="Product, reconstitution, consent, technique, how the patient tolerated it" aria-label="Procedure notes" />}
        {locked && <p className="tiny muted">Completed procedures are locked. Add a correction as an addendum on the visit note.</p>}
      </div>
    </section>
  );
}

function Stepper({ value, unit, step, onChange, label, small }: { value: number; unit: "U" | "mL"; step: number; onChange: (v: number) => void; label: string; small?: boolean }) {
  const set = (v: number) => onChange(Math.max(step, Math.round(v / step) * step));
  return (
    <div className={`an-step ${small ? "sm" : ""}`} role="group" aria-label={label}>
      <button onClick={() => set(value - step)} aria-label={`Less, ${label}`} disabled={value <= step}>−</button>
      <output aria-live="polite">{fmtDose(value, unit)}</output>
      <button onClick={() => set(value + step)} aria-label={`More, ${label}`}>+</button>
    </div>
  );
}

function MapCanvas({ map, points, products, sel, onSel, onPlace, locked }: { map: ProcMap; points: ProcPoint[]; products: ProcProduct[]; sel: string | null; onSel: (id: string | null) => void; onPlace: (x: number, y: number) => void; locked: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [w, h] = MAP_SIZE[map.kind];
  const color = (id: string) => products.find((x) => x.id === id)?.color ?? "#3E5BD8";
  const unit = (id: string) => products.find((x) => x.id === id)?.unit ?? "U";
  function click(e: React.MouseEvent<SVGSVGElement>) {
    if (locked) return;
    const r = ref.current!.getBoundingClientRect();
    // The art keeps its aspect ratio inside the box; work out where the drawing actually sits.
    const s = Math.min(r.width / w, r.height / h);
    const ox = (r.width - w * s) / 2, oy = (r.height - h * s) / 2;
    const x = (e.clientX - r.left - ox) / (w * s), y = (e.clientY - r.top - oy) / (h * s);
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    onPlace(x, y);
  }
  return (
    <div className={`an-canvas ${map.kind === "photo" ? "photo" : ""}`}>
      <svg ref={ref} viewBox={`0 0 ${w} ${h}`} onClick={click} role="img" aria-label={`${MAP_LABEL[map.kind]} with ${points.length} point${points.length === 1 ? "" : "s"}`} className={locked ? "" : "live"}>
        <AnatomyArt kind={map.kind} photo={map.photo} />
        {points.map((pt) => {
          const big = unit(pt.productId) === "U";
          return (
            <g key={pt.id} className={`an-p ${pt.id === sel ? "on" : ""}`} transform={`translate(${pt.x * w} ${pt.y * h})`}
              onClick={(e) => { e.stopPropagation(); onSel(pt.id === sel ? null : pt.id); }}>
              <circle r={big ? 7.5 : 6} fill={color(pt.productId)} className="an-pc" />
              {big && <text y="3" textAnchor="middle" className="an-pv">{Math.round(pt.dose)}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Before and after, side by side or on a slider you drag (or move with the arrow keys). */
function Compare({ before, after }: { before: ProcPhoto; after: ProcPhoto }) {
  const [mode, setMode] = useState<"side" | "slider">("side");
  const [pos, setPos] = useState(50);
  const cap = (ph: ProcPhoto) => <figcaption><b>{ph.kind === "before" ? "Before" : "After"}</b> {ph.caption.replace(/^(Before|After)$/, "")} · {date(ph.at, { month: "short", day: "numeric" })}</figcaption>;
  return (
    <div className="an-cmp">
      <div className="seg" aria-label="Compare">
        <button className={mode === "side" ? "on" : ""} aria-pressed={mode === "side"} onClick={() => setMode("side")}>Side by side</button>
        <button className={mode === "slider" ? "on" : ""} aria-pressed={mode === "slider"} onClick={() => setMode("slider")}>Slider</button>
      </div>
      {mode === "side" ? (
        <div className="an-thumbs two">
          <figure><img src={photoSrc(before.src)} alt="Before photo" />{cap(before)}</figure>
          <figure><img src={photoSrc(after.src)} alt="After photo" />{cap(after)}</figure>
        </div>
      ) : (
        <figure className="an-slider" style={{ ["--pos" as string]: `${pos}%` }}>
          <img src={photoSrc(before.src)} alt="Before photo" />
          <img src={photoSrc(after.src)} alt="After photo" className="an-after" />
          <span className="an-handle" aria-hidden="true" />
          <span className="an-tag l">Before</span><span className="an-tag r">After</span>
          <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label="Before and after slider" aria-valuetext={`${pos}% after`} />
        </figure>
      )}
    </div>
  );
}
