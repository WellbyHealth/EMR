"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { recordPayment } from "@/lib/ledger";
import { SPECIALTIES } from "@/lib/specialties";
import { ago, date, money, signatureLine, time, uid } from "@/lib/format";
import { Avatar, AiChip, CHANNEL_ICON, ChannelPill, EmptyState, StatusPill, channelLabel, label } from "@/components/ui";
import { isToday } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { HlText, TH, TIco } from "@/components/Tone";
import { AllergyRail, DirectiveChips, DirectivesCard, MedRail, PreventionRail, ProblemRail } from "@/components/ChartData";
import { NoteMeta } from "@/components/NoteMeta";
import { PatientCare, PatientImaging, PatientLabs, PatientReferrals } from "@/components/PatientCare";
import { ChartOverview } from "@/components/ChartOverview";
import { PayerMark } from "@/components/PayerMark";
import { BrandIcon, BrandName } from "@/components/BrandIcon";
import { PatientProcedures } from "@/components/Procedures";
import { hasProcedures } from "@/lib/procedures";
import { ToothChart } from "@/components/ToothChart";
import { chartFor } from "@/lib/dental";

type Tab = "overview" | "timeline" | "chart" | "teeth" | "procedures" | "care" | "orders" | "labs" | "imaging" | "messages" | "referrals" | "billing";
const TABS: Tab[] = ["overview", "timeline", "chart", "teeth", "procedures", "care", "orders", "labs", "imaging", "messages", "referrals", "billing"];
const TAB_ICON: Record<Tab, string> = { overview: "layers", timeline: "clock", chart: "note", teeth: "tooth", procedures: "syringe", care: "heart", orders: "pill", labs: "lab", imaging: "scan", messages: "chat", referrals: "send", billing: "dollar" };

export default function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, specialty, update, toast, ask } = useStore();
  const cfg = SPECIALTIES[specialty];
  const [tab, setTabState] = useState<Tab>("overview");
  const [all, setAll] = useState(false);
  const [kind, setKind] = useState<"all" | "visits" | "messages" | "billing" | "rx">("all");
  // Keep the open tab in the address, so Back and shared links return to the same place.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (t && TABS.includes(t)) setTabState(t);
  }, []);
  // In the one-row layout on phones and tablets, keep the open section's pill in view.
  useEffect(() => { document.querySelector(".pt-nav button.on")?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [tab]);
  const setTab = (t: Tab) => {
    setTabState(t);
    const u = new URL(window.location.href);
    if (t === "overview") u.searchParams.delete("tab"); else u.searchParams.set("tab", t);
    window.history.replaceState(window.history.state, "", u);
  };
  // The record header sticks to the top; the section column sticks just under it, whatever its height.
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pageRef.current, head = el?.querySelector<HTMLElement>(".pt-head");
    if (!el || !head) return;
    const ro = new ResizeObserver(() => el.style.setProperty("--pt-head", `${head.offsetHeight}px`));
    ro.observe(head);
    return () => ro.disconnect();
  });
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [addText, setAddText] = useState("");
  const p = data.patients.find((x) => x.id === id);
  if (!p) return <div className="page"><EmptyState icon="patients" art="search" title="We couldn't find that record" hint="It may belong to another practice type, or the sample data was reset." action={<Link href="/patients" className="btn sm">Back to the list</Link>} /></div>;

  const prov = (pid: string) => data.providers.find((x) => x.id === pid)?.name ?? "";
  const appts = data.appointments.filter((a) => a.patientId === p.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = appts.filter((a) => new Date(a.start).getTime() > Date.now() && a.status === "scheduled").reverse();
  // A visit happening today (checked in, in the room, or later today) is the one to start.
  const todayVisit = appts.filter((a) => isToday(a.start) && (a.status === "in-room" || a.status === "checked-in" || a.status === "scheduled")).sort((a, b) => a.start.localeCompare(b.start))[0];
  const threads = data.threads.filter((t) => t.patientId === p.id);
  const claims = data.claims.filter((c) => c.patientId === p.id);
  const pays = data.payments.filter((x) => x.patientId === p.id);
  const rxs = data.prescriptions.filter((x) => x.patientId === p.id);
  const orders = data.orders.filter((x) => x.patientId === p.id);
  const contactName = p.pet ? p.pet.owner : p.name;
  const showProc = hasProcedures(specialty);
  const procs = (data.procedures ?? []).filter((x) => x.patientId === p.id);

  type Ev = { at: string; icon: string; color: string; title: string; sub: string; href?: string; ai?: boolean; kind: "visits" | "messages" | "billing" | "rx" };
  const events: Ev[] = [
    ...appts.filter((a) => new Date(a.start).getTime() <= Date.now()).map((a) => ({ kind: "visits" as const, at: a.start, icon: "visit", color: "info", title: `${a.type} with ${prov(a.providerId)}`, sub: `${a.status === "no-show" ? "No-show" : "Visit completed"} · booked via ${a.source}` })),
    ...p.notes.map((n) => ({ kind: "visits" as const, at: n.date, icon: "note", color: "note", title: `Visit note ${n.signed ? "signed" : n.cosign?.status === "pending" ? "awaiting cosign" : "draft"}`, sub: n.sections[2]?.body.slice(0, 90) ?? "", ai: n.aiDrafted })),
    ...threads.flatMap((t) => t.messages.map((m) => ({ kind: "messages" as const, at: m.at, icon: CHANNEL_ICON[m.channel], color: m.dir === "internal" ? "warn" : "bill", title: `${m.dir === "in" ? "From" : m.dir === "out" ? "To" : "Note by"} ${m.dir === "in" ? m.author : m.dir === "out" ? contactName : m.author} · ${channelLabel(m.channel)}`, sub: m.body.slice(0, 110), href: `/inbox?t=${t.id}`, ai: m.ai }))),
    ...claims.flatMap((c) => c.history.map((h) => ({ kind: "billing" as const, at: h.at, icon: "claim", color: "bill", title: `Claim ${c.id} · ${c.payer}`, sub: h.text, href: `/rcm?c=${c.id}` }))),
    ...pays.map((x) => ({ kind: "billing" as const, at: x.at, icon: "dollar", color: "ok", title: `Payment ${money(x.amount, true)}`, sub: `${x.kind} · ${x.method}` })),
    ...rxs.map((x) => ({ kind: "rx" as const, at: x.at, icon: "pill", color: "med", title: `Prescription ${label(x.status).toLowerCase()}: ${x.drug}`, sub: `${x.sig} · ${x.pharmacy}` })),
    ...orders.map((o) => ({ kind: "rx" as const, at: o.at, icon: "box", color: "med", title: `Dispensary order ${o.id} ${o.status}`, sub: o.items.map((it) => data.products.find((pr) => pr.id === it.productId)?.name).join(", ") })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  // The Messages section is the timeline narrowed to messages.
  const k = tab === "messages" ? "messages" : kind;
  const shown = k === "all" ? events : events.filter((e) => e.kind === k);

  // The record's sections, grouped the way care runs: the whole picture, then care, diagnostics, communication and billing.
  const count = {
    overview: 0,
    timeline: events.length,
    chart: p.notes.length,
    teeth: specialty === "dental" ? chartFor(data, p).plan.filter((x) => x.status !== "done").length : 0,
    procedures: procs.length,
    care: (data.carePlans?.some((c) => c.patientId === p.id) ? 1 : 0) + (data.journals ?? []).filter((j) => j.patientId === p.id).length,
    orders: rxs.length + orders.length,
    labs: (data.labs ?? []).filter((l) => l.patientId === p.id).length,
    imaging: (data.imaging ?? []).filter((x) => x.patientId === p.id).length,
    messages: threads.length,
    referrals: (data.referrals ?? []).filter((x) => x.patientId === p.id).length,
    billing: claims.length + pays.length,
  } satisfies Record<Tab, number>;
  const tabLabel: Record<Tab, string> = {
    overview: "Overview", timeline: "Timeline", chart: "Chart & notes", teeth: "Tooth chart", procedures: "Procedures", care: "Care plan", orders: cfg.kind === "vet" ? "Rx & store" : "Rx & orders",
    labs: "Labs", imaging: "Imaging", messages: "Messages", referrals: "Referrals", billing: cfg.kind === "insurance" ? "Claims & payments" : "Payments",
  };
  const groups: { label?: string; items: Tab[] }[] = [
    { items: ["overview", "timeline"] },
    { label: "Care", items: ["chart", ...(specialty === "dental" ? ["teeth" as const] : []), ...(showProc ? ["procedures" as const] : []), "care", "orders"] },
    { label: "Diagnostics", items: ["labs", "imaging"] },
    { label: "Communication", items: ["messages", "referrals"] },
    { label: "Billing", items: ["billing"] },
  ];

  function addAddendum(noteId: string) {
    const by = data.providers.find((x) => x.id === p!.notes.find((n) => n.id === noteId)?.providerId)?.name ?? data.providers[0].name;
    update((d) => {
      const n = d.patients.find((x) => x.id === p!.id)!.notes.find((x) => x.id === noteId)!;
      const at = new Date().toISOString();
      n.addenda = [...(n.addenda ?? []), { at, by, text: addText.trim() }];
      n.history = [...(n.history ?? []), { at, by, what: "Added an addendum. The signed note was not changed." }];
    });
    setAddText("");
    toast("Addendum added to the signed note");
  }

  function textToPay() {
    update((d) => {
      const th = d.threads.find((t) => t.patientId === p!.id && t.status === "open") ?? (() => {
        const t = { id: uid("th"), patientId: p!.id, subject: "Balance due", messages: [], unread: false, status: "open" as const, assignee: "Billing", priority: "normal" as const };
        d.threads.unshift(t);
        return t;
      })();
      th.messages.push({ id: uid("m"), dir: "out", channel: "sms", author: "Billing", body: `Hi ${p!.firstName}, you have a balance of ${money(p!.balance, true)} at ${d.practice}. Pay securely here: ${shortLink("pay", p!.id, specialty)}`, at: new Date().toISOString() });
    });
    toast(`Text-to-pay link sent to ${contactName} (simulated)`);
  }
  function collect() {
    update((d) => {
      const x = d.patients.find((y) => y.id === p!.id)!;
      d.activity.unshift({ at: new Date().toISOString(), text: `Collected ${money(x.balance, true)} from ${x.name} (card on file)`, module: "Payments" });
      recordPayment(d, { patientId: x.id, amount: x.balance, method: "Card on file", kind: "Balance" });
    });
    toast("Charged card on file (simulated)");
  }

  return (
    <div className="page stack s16" ref={pageRef}>
      <Link href="/patients" className="crumb"><Icon name="back" size={16} /> {cfg.kind === "vet" ? "Patients" : cfg.patientWord === "client" ? "Clients" : "Patients"}</Link>
      <header className="pt-head" aria-label="Patient">
        <div className="pt-id">
          <Avatar name={p.name} patient={p} size="lg" />
          <div className="pt-who">
            <h1>{p.name}</h1>
            <div className="pt-demo">{p.pet ? `${p.pet.species} · ${p.pet.breed} · ${p.age}y · ${p.pet.weightLb} lb · Owner ${p.pet.owner}` : `${p.age}${p.sex} · ${p.phone}`}</div>
          </div>
          <div className="pt-chips">
            {p.allergies.length > 0
              ? <span className="pill bad" role="note"><Icon name="alert" size={12} /> Allergies: {p.allergies.join(", ")}</span>
              : <span className="small muted">No known allergies</span>}
            <DirectiveChips p={p} />
            <span className="small muted pt-plan">{p.membership ?? <PayerMark payer={p.payer} size={12} />}</span>
            {p.tags.map((t) => <span key={t} className="pill notec"><Icon name="tag" size={12} /> {t}</span>)}
            {!p.consentMarketing && <span className="pill warn"><Icon name="send" size={12} /> No marketing consent</span>}
            {p.consentMarketing && !!p.optOuts?.length && <span className="pill warn"><Icon name="send" size={12} /> Opted out of {p.optOuts.map((c) => (c === "sms" ? "texts" : c)).join(" and ")}</span>}
          </div>
        </div>
        <dl className="pt-facts">
          <div><dt>Next visit</dt><dd>{upcoming[0] ? `${date(upcoming[0].start, { weekday: "short", month: "short", day: "numeric" })}, ${time(upcoming[0].start)}` : "Not booked"}</dd></div>
          <div><dt>Last visit</dt><dd>{p.lastVisit ? ago(p.lastVisit) : "New"}</dd></div>
          <div><dt>Balance</dt><dd className={p.balance > 0 ? "due" : undefined}>{money(p.balance, true)}{p.balance > 0 && <> <button className="linkish" onClick={textToPay}>Text-to-pay</button> · <button className="linkish" onClick={collect}>Charge card</button></>}</dd></div>
          {p.memberId && <div><dt>Member ID</dt><dd className="mono">{p.memberId}</dd></div>}
        </dl>
        <div className="pt-act">
          {todayVisit && <Link className="btn cta" href={`/visit/${todayVisit.id}`}><Icon name="mic" /> Start visit, {time(todayVisit.start)}</Link>}
          <Link className="btn" href={`/inbox?p=${p.id}`}><Icon name="send" /> Message</Link>
          <Link className="btn" href={`/schedule?book=${p.id}`}><Icon name="plus" /> Book</Link>
          <button className="btn" onClick={async () => { const url = shortLink("p", p.id, specialty); try { await navigator.clipboard.writeText(url); toast("Patient app link copied"); } catch { toast(url); } }} aria-label="Copy patient app link" title="Copy patient app link"><Icon name="phoneapp" /></button>
          <button className="btn peri" onClick={() => ask(`Summarize everything about ${p.name}: clinical, messages, billing, and what we should do next.`)}><Icon name="ask" /> Summarize</button>
        </div>
      </header>

      <div className="pt-body">
      <div className="pt-side">
        <nav className="pt-nav" aria-label="Record">
          {groups.map((g, i) => (
            <div key={i} className="pt-nav-g">
              {g.label && <h2>{g.label}</h2>}
              <ul>
                {g.items.map((t) => (
                  <li key={t}>
                    <button type="button" className={tab === t ? "on" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
                      <Icon name={TAB_ICON[t]} size={16} />
                      <span className="lbl">{tabLabel[t]}</span>
                      {t !== "overview" && count[t] > 0 && <span className="n">{count[t]}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {tab !== "overview" && <aside className="pt-rail" aria-label="Chart summary">
          <ProblemRail p={p} />
          <AllergyRail p={p} />
          <MedRail p={p} />
          <PreventionRail p={p} />
          <section>
            <h2><TIco tone="lab" icon="thermo" size={12} />Vitals</h2>
            <dl className="vitals">{p.vitals.map((v) => <div key={v.label}><dt>{v.label}</dt><dd>{v.value}</dd></div>)}</dl>
            {!p.vitals.length && <p className="muted">None recorded</p>}
          </section>
          <section>
            <h2><TIco tone="lab" icon="lab" size={12} />Labs<Link className="more" href="/results">All</Link></h2>
            <ul>
              {(data.labs ?? []).filter((l) => l.patientId === p.id).map((l) => (
                <li key={l.id}><Link className="grow" href={`/results?l=${l.id}`}>{l.test}</Link>
                  <span className={`pill ${l.status === "resulted" ? (l.abnormal ? "bad" : "warn") : l.status === "reviewed" ? "ok" : ""}`}>{l.status === "resulted" ? (l.abnormal ? "Abnormal" : "Review") : l.status === "reviewed" ? "Reviewed" : "Pending"}</span></li>
              ))}
              {!(data.labs ?? []).some((l) => l.patientId === p.id) && <li className="muted">No labs ordered</li>}
            </ul>
          </section>
        </aside>}
      </div>
      <div className="pt-main stack s16">
      {tab === "overview" && <ChartOverview p={p} onOpenNote={(id) => { setTab("chart"); setOpenNote(id); window.scrollTo({ top: 0 }); }} />}

      {tab === "timeline" && threads.some((t) => t.status === "open") && (
        <div className="card">
          <div className="ch"><TH as="h2" tone="info" icon="inbox">Open conversations</TH><Link className="btn sm" href={`/inbox?p=${p.id}`}>Open in Inbox</Link></div>
          <div className="list">{threads.filter((t) => t.status === "open").map((t) => <Link key={t.id} href={`/inbox?t=${t.id}`} className="row sb"><span className="row"><ChannelPill ch={t.messages[t.messages.length - 1].channel} /> {t.subject}{t.priority === "high" && <span className="pill bad"><Icon name="alert" size={12} /> Urgent</span>}</span><span className="tiny muted">{ago(t.messages[t.messages.length - 1].at)}</span></Link>)}</div>
        </div>
      )}

      {tab === "messages" && (
        <div className="card">
          <div className="ch"><TH as="h2" tone="info" icon="inbox">Conversations</TH><Link className="btn sm" href={`/inbox?p=${p.id}`}><Icon name="send" size={14} /> Message</Link></div>
          {threads.length === 0 && <EmptyState icon="chat" title="No conversations yet" hint="Texts, email, calls, voicemail and portal messages with this patient land here." />}
          <div className="list">{[...threads].sort((a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || b.messages[b.messages.length - 1].at.localeCompare(a.messages[a.messages.length - 1].at)).map((t) => <Link key={t.id} href={`/inbox?t=${t.id}`} className="row sb"><span className="row"><ChannelPill ch={t.messages[t.messages.length - 1].channel} /> {t.subject}{t.priority === "high" && <span className="pill bad"><Icon name="alert" size={12} /> Urgent</span>}{t.status !== "open" && <span className="pill">Closed</span>}</span><span className="tiny muted">{ago(t.messages[t.messages.length - 1].at)}</span></Link>)}</div>
        </div>
      )}

      {(tab === "timeline" || (tab === "messages" && shown.length > 0)) && (
        <div className="card">
          <div className="ch"><TH as="h2" tone="note" icon="clock">{tab === "messages" ? "Every message" : "Everything, in one timeline"}</TH><span className="muted small">{tab === "messages" ? shown.length : `${shown.length} of ${events.length}`}</span></div>
          {tab === "timeline" && <div className="seg" style={{ marginBottom: 6 }} aria-label="Show">
            {([["all", "All"], ["visits", "Visits & notes"], ["messages", "Messages"], ["billing", "Billing"], ["rx", "Rx & orders"]] as const).map(([v, l]) => (
              <button key={v} className={kind === v ? "on" : ""} aria-pressed={kind === v} onClick={() => setKind(v)}>{l}</button>
            ))}
          </div>}
          <div className="timeline">
            {(k === "all" || k === "visits") && upcoming.slice(0, 2).map((a) => (
              <div key={a.id}>
                <span className="tico t-warn"><Icon name="today" size={15} /></span>
                <div><div className="b small">Upcoming: {a.type} with {prov(a.providerId)}</div><div className="tiny muted">{date(a.start, { weekday: "long", month: "short", day: "numeric" })} at {time(a.start)} · booked via {a.source}</div>{a.intake && <div className="tiny">Intake: {a.intake.reason || "no reason given"}</div>}</div>
                <span className="row">{a.intake && <span className="pill ok"><Icon name="note" size={12} /> Intake done</span>}<StatusPill s={a.status} /></span>
              </div>
            ))}
            {shown.length === 0 && <EmptyState title="Nothing here yet" hint="Switch to All to see the whole record." />}
            {(all ? shown : shown.slice(0, 15)).map((e, i) => (
              <div key={i}>
                <span className={`tico t-${e.color}`}><Icon name={e.icon} size={15} /></span>
                <div>
                  <div className="b small">{e.href ? <Link href={e.href}>{e.title}</Link> : e.title} {e.ai && <AiChip />}</div>
                  <div className="tiny muted">{e.sub}</div>
                </div>
                <span className="tiny muted nowrap">{ago(e.at)}</span>
              </div>
            ))}
          </div>
          {shown.length > 15 && <button className="fold" aria-expanded={all} onClick={() => setAll((v) => !v)}><Icon name="chevron" className={`ico ${all ? "flip" : ""}`} /> {all ? "Show fewer" : `Show all ${shown.length}`}</button>}
        </div>
      )}

      {tab === "chart" && (
        <div className="stack s16">
          <div className="card">
            <TH as="h2" tone="note">Visit notes</TH>
            {p.notes.length === 0 && <EmptyState icon="note" art="notes" title="No visit notes yet" hint={todayVisit ? "Start today's visit and the AI scribe drafts the first note." : "Notes from the AI scribe appear here after each visit."} />}
            <div className="list">
              {p.notes.map((n) => (
                <div key={n.id}>
                  <button className="row sb" style={{ width: "100%", background: "none", border: 0, padding: 0, textAlign: "left" }} onClick={() => setOpenNote(openNote === n.id ? null : n.id)}>
                    <div>
                      <div className="b">{n.visitType} · {date(n.date, { month: "short", day: "numeric", year: "numeric" })}</div>
                      <div className="tiny muted">{prov(n.providerId)} · {n.codes.join(", ")}</div>
                    </div>
                    <span className="row">{n.aiDrafted && <AiChip label="AI scribe" />}{n.format && n.format !== "SOAP" && <span className="pill">{n.format}</span>}{n.private && <span className="pill peri"><Icon name="shield" size={12} /> Private</span>}<span className={`pill ${n.signed ? "ok" : "warn"}`}><Icon name={n.signed ? "check" : "clock"} size={12} /> {n.signed ? (n.addenda?.length ? "Signed, addended" : n.cosign ? "Cosigned" : "Signed") : n.cosign?.status === "pending" ? "Awaiting cosign" : "Not signed"}</span></span>
                  </button>
                  {openNote === n.id && (
                    <div style={{ marginTop: 10 }}>
                      <NoteMeta n={n} />
                      {n.sections.map((s) => <div key={s.title} className="note-sec"><h4>{s.title}</h4><p className="small" style={{ whiteSpace: "pre-wrap" }}><HlText text={s.body} /></p></div>)}
                      {(n.addenda ?? []).map((a, k) => <div key={k} className="note-sec addendum"><h4>Addendum · {a.by} · {date(a.at, { month: "short", day: "numeric" })}, {time(a.at)}</h4><p className="small" style={{ whiteSpace: "pre-wrap" }}>{a.text}</p></div>)}
                      {n.signed ? (
                        <div className="stack" style={{ marginTop: 8 }}>
                          <p className="tiny muted">{n.signedBy ? `${signatureLine(n.signedBy, n.signedAt)}${n.cosign ? `. Written by ${n.cosign.by}` : ""}. ` : ""}Signed notes are locked. Corrections go in an addendum.</p>
                          <textarea className="in" rows={2} placeholder="Add an addendum" value={addText} onChange={(e) => setAddText(e.target.value)} aria-label="Addendum" />
                          <div><button className="btn sm" disabled={!addText.trim()} onClick={() => addAddendum(n.id)}>Add addendum</button></div>
                        </div>
                      ) : n.apptId ? <Link className="btn sm cta" href={`/visit/${n.apptId}`} style={{ marginTop: 8 }}>Review and sign</Link> : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <DirectivesCard p={p} />
        </div>
      )}

      {tab === "teeth" && specialty === "dental" && <ToothChart p={p} />}
      {tab === "procedures" && showProc && <PatientProcedures p={p} />}

      {tab === "care" && <PatientCare p={p} />}
      {tab === "labs" && <PatientLabs p={p} />}
      {tab === "imaging" && <PatientImaging p={p} />}
      {tab === "referrals" && <PatientReferrals p={p} />}

      {tab === "billing" && (
        <div className="stack s16">
          <p className="small muted">Lifetime value {money(p.ltv)} across {appts.filter((a) => a.status === "done").length} visits · card on file ··4242</p>
          {claims.length > 0 && (
            <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Claims">
              <div className="ch" style={{ padding: "16px 18px 0" }}><TH as="h2" tone="bill" icon="claim">Claims</TH></div>
              <table className="t">
                <thead><tr><th>Claim</th><th>DOS</th><th>Payer</th><th>Codes</th><th>Status</th><th className="right">Billed</th><th className="right">Paid</th></tr></thead>
                <tbody>{claims.map((c) => (
                  <tr key={c.id}><td><Link className="b" href={`/rcm?c=${c.id}`}>{c.id}</Link></td><td>{date(c.dos)}</td><td><PayerMark payer={c.payer} /></td><td className="small">{c.codes.join(", ")}</td>
                    <td><span className={`pill ${c.status === "paid" ? "ok" : c.status === "denied" ? "bad" : "peri"}`}>{label(c.status)}</span></td><td className="right">{money(c.billed)}</td><td className="right">{money(c.paid)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Payments">
            <div className="ch" style={{ padding: "16px 18px 0" }}><TH as="h2" tone="ok" icon="dollar">Payments</TH></div>
            <table className="t">
              <thead><tr><th>Date</th><th>For</th><th>Method</th><th className="right">Amount</th></tr></thead>
              <tbody>
                {pays.sort((a, b) => b.at.localeCompare(a.at)).map((x) => <tr key={x.id}><td>{date(x.at)}</td><td>{x.kind}</td><td>{x.method}</td><td className="right">{money(x.amount, true)}</td></tr>)}
                {pays.length === 0 && <tr><td colSpan={4} className="empty">No payments yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="grid g2">
          <div className="card">
            <div className="ch"><TH as="h2" tone="med">Prescriptions</TH><Link className="btn sm" href={`/pharmacy?new=${p.id}`}>New Rx</Link></div>
            <div className="list">
              {rxs.map((r) => <div key={r.id} className="row sb"><div><div className="b">{r.drug}</div><div className="tiny muted">{r.sig} · Qty {r.qty} · {r.refills} refills · <BrandName name={r.pharmacy} size={14} /></div></div><span className={`pill ${r.status === "draft" ? "warn" : "ok"}`}>{label(r.status)}</span></div>)}
              {rxs.length === 0 && <EmptyState art="pill" title="No prescriptions" />}
            </div>
          </div>
          <div className="card">
            <div className="ch"><TH as="h2" tone="bill" icon="box">Dispensary orders</TH><Link className="btn sm" href={`/pharmacy?tab=store&p=${p.id}`}>Recommend</Link></div>
            <div className="list">
              {orders.map((o) => <div key={o.id} className="row sb"><div><div className="b">{o.id} · {money(o.total)}</div><div className="tiny muted">{o.items.map((it) => data.products.find((x) => x.id === it.productId)?.name).join(", ")}{o.autoship ? " · Autoship" : ""}</div></div><span className="pill">{label(o.status)}</span></div>)}
              {orders.length === 0 && <EmptyState art="box" title="No dispensary orders" />}
            </div>
          </div>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
