"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { date, money, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Campaign, CampaignType, Channel, PracticeData } from "@/lib/types";
import {
  ATTRIBUTION_DAYS, CAP_DAYS, SENSITIVE, TYPES, emailFooter, fill, inferType, playbook, quietAdjust, reach, reviewLink,
  segments, simulateSend, smsFinal, template, typeDef,
} from "@/lib/campaigns";
import { BarList, trendTo } from "@/components/charts";
import { Avatar, Drawer, EmptyState, Kpi, LiveTag, PageHead, channelLabel, label } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useQuery } from "@/lib/useQuery";
import { LeadsView } from "./Leads";

const TYPE_ICON: Record<CampaignType, string> = { winback: "heart", recall: "clock", launch: "spark", review: "flag", seasonal: "today", custom: "send" };
const STATUS_TONE: Record<Campaign["status"], string> = { sent: "ok", scheduled: "peri", active: "teal", draft: "" };
const statusText = (c: Campaign) =>
  c.status === "scheduled" && c.sendAt ? `Sends ${date(c.sendAt, { weekday: "short", month: "short", day: "numeric" })}, ${time(c.sendAt)}`
  : c.status === "sent" && c.sentAt ? `Sent ${date(c.sentAt)}`
  : c.status === "active" ? "Always on" : label(c.status);

type Draft = Partial<Campaign> & { type: CampaignType };

export default function Crm() {
  const { data, update, toast } = useStore();
  const [open, setOpen] = useState<Campaign | Draft | null>(null);
  const segs = useMemo(() => segments(data), [data]);
  const lapsed = segs.find((s) => s.key === "lapsed")!.members(data);
  const avgVisit = data.visitTypes.reduce((s, v) => s + v.price, 0) / data.visitTypes.length;
  const withResults = data.campaigns.filter((c) => c.stats);
  const recentBookings = withResults.flatMap((c) => c.bookings ?? []).filter((b) => Date.now() - new Date(b.bookedAt).getTime() < 30 * 86400000);
  const booked = recentBookings.length || withResults.reduce((s, c) => s + (c.stats?.booked ?? 0), 0);
  const rev = recentBookings.length ? recentBookings.reduce((s, b) => s + b.amount, 0) : withResults.reduce((s, c) => s + (c.stats?.revenue ?? 0), 0);
  const consented = data.patients.filter((p) => p.consentMarketing);
  const optSms = data.patients.filter((p) => p.optOuts?.includes("sms")).length;
  const optEmail = data.patients.filter((p) => p.optOuts?.includes("email")).length;
  const who = data.kind === "vet" ? "pets" : data.specialty === "med-spa" ? "clients" : "patients";
  // Visits booked from campaigns per week, the last 8 weeks.
  const bookedWeeks = Array.from({ length: 8 }, (_, i) => {
    const hi = Date.now() - (7 - i) * 7 * 86400000, lo = hi - 7 * 86400000;
    return data.campaigns.flatMap((c) => c.bookings ?? []).filter((b) => { const t = new Date(b.at).getTime(); return t > lo && t <= hi; }).length;
  });

  const start = (t: CampaignType, seg?: string) => setOpen({ type: t, segment: seg });
  const [tab, setTab] = useState<"leads" | "campaigns">("leads");
  const qTab = useQuery("tab");
  useEffect(() => { if (qTab === "campaigns" || qTab === "leads") setTab(qTab); }, [qTab]);

  // Scheduled campaigns go out once their time comes (simulated, while the page is open or the next time it opens).
  const due = data.campaigns.filter((c) => c.status === "scheduled" && c.sendAt && new Date(c.sendAt).getTime() <= Date.now()).map((c) => c.id).join();
  useEffect(() => {
    if (!due) return;
    update((d) => {
      d.campaigns.forEach((c, i) => {
        if (c.status !== "scheduled" || !c.sendAt || new Date(c.sendAt).getTime() > Date.now()) return;
        const seg = segments(d).find((s) => s.key === c.segment) ?? segments(d)[0];
        const r = reach(d, seg.members(d), c.channels, c.id);
        d.campaigns[i] = { ...c, ...simulateSend(d, c, r.recipients, new Date(c.sendAt)), audience: r.recipients.length, status: "sent", simulated: true };
        d.activity.unshift({ at: c.sendAt, text: `Scheduled campaign "${c.name}" sent to ${r.recipients.length}`, module: "CRM" });
      });
    });
  }, [due, update]);

  return (
    <div className="page stack s16">
      <PageHead title="Growth" sub="Every lead answered in a minute, then worked by text and email campaigns until they book. See who became a patient and the revenue each campaign brought in. Consent, opt-outs and quiet hours are enforced for you.">
        <div className="seg" role="tablist" aria-label="Growth"><button role="tab" aria-selected={tab === "leads"} className={tab === "leads" ? "on" : ""} onClick={() => setTab("leads")}>Leads</button><button role="tab" aria-selected={tab === "campaigns"} className={tab === "campaigns" ? "on" : ""} onClick={() => setTab("campaigns")}>Campaigns</button></div>
        {tab === "campaigns" && <button className="btn cta" onClick={() => start("custom")}>New campaign</button>}
      </PageHead>
      {tab === "leads" ? <LeadsView who={who} onPatientCampaigns={() => setTab("campaigns")} /> : <>
      <div className="grid g4">
        <Kpi label="Booked from campaigns" value={String(booked)} delta="Last 30 days" up trend={bookedWeeks} bars />
        <Kpi label="Campaign revenue" value={money(rev)} delta={`Visits booked within ${ATTRIBUTION_DAYS} days of a message`} up trend={trendTo("camprev", rev, Math.max(200, rev * 0.3), 8, 0, 1)} />
        <Kpi label={`Lapsed ${who}`} value={String(lapsed.length)} delta={`~${money(lapsed.length * avgVisit)} in visits to win back`} trend={trendTo("lapsed", lapsed.length, Math.max(3, lapsed.length * 0.4), 8, 0, -0.4).map((v) => Math.max(0, v))} trendTone="ok" />
        <Kpi label="Can be reached" value={`${Math.round((consented.length / Math.max(1, data.patients.length)) * 100)}%`} delta={`Marketing consent. ${optSms + optEmail} opted out`} trend={trendTo("reach", Math.round((consented.length / Math.max(1, data.patients.length)) * 100), 3, 8, 0, 0.9).map((v) => Math.min(100, v))} />
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Campaign funnel</h2><span className="tiny muted">All campaigns with results</span></div>
          {(() => {
            const t = withResults.reduce((a, c) => ({ aud: a.aud + c.audience, del: a.del + (c.stats?.delivered ?? 0), op: a.op + (c.stats?.opened ?? 0), cl: a.cl + (c.stats?.clicked ?? 0), bk: a.bk + (c.stats?.booked ?? 0) }), { aud: 0, del: 0, op: 0, cl: 0, bk: 0 });
            const pct = (n: number) => (t.aud ? `${Math.round((n / t.aud) * 100)}% of audience` : "");
            return <BarList fmt={(v) => v.toLocaleString("en-US")} max={Math.max(1, t.aud)} rows={[
              { label: "Sent", value: t.aud, color: "var(--ariya-pastel-blue)" },
              { label: "Delivered", value: t.del, note: pct(t.del), color: "var(--ariya-pastel-blue)" },
              { label: "Opened", value: t.op, note: pct(t.op), color: "var(--ariya-pastel-lavender)" },
              { label: "Tapped the link", value: t.cl, note: pct(t.cl), color: "var(--ariya-pastel-lavender)" },
              { label: "Booked a visit", value: t.bk, note: pct(t.bk), color: "var(--ariya-blue)" },
            ]} />;
          })()}
        </div>
        <div className="card">
          <div className="ch"><h2>Where bookings come from</h2><span className="tiny muted">Past and next 14 days</span></div>
          <BarList share fmt={(v) => String(v)} rows={(() => {
            const m: Record<string, number> = {};
            data.appointments.filter((a) => Math.abs(new Date(a.start).getTime() - Date.now()) < 14 * 86400000 && a.status !== "cancelled").forEach((a) => (m[a.source] = (m[a.source] ?? 0) + 1));
            const camp = data.campaigns.flatMap((c) => c.bookings ?? []).filter((b) => Math.abs(new Date(b.at).getTime() - Date.now()) < 14 * 86400000).length;
            if (camp) m["Campaigns"] = camp;
            return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v, color: k.startsWith("Arrow") || k.startsWith("Partner") || k === "Campaigns" ? "var(--ariya-blue)" : "var(--ariya-pastel-blue)" }));
          })()} />
          <p className="tiny muted" style={{ marginTop: 10 }}>Dark bars are bookings made by AI agents and campaigns.</p>
        </div>
      </div>

      <div className="card">
        <div className="ch"><h2>Start a campaign</h2><span className="tiny muted">Audiences fill themselves from the chart, schedule and payments</span></div>
        <div className="grid g3 camp-types">
          {TYPES.filter((t) => t.key !== "custom").map((t) => {
            const seg = segs.find((s) => s.key === t.segment)!;
            const n = reach(data, seg.members(data), ["sms", "email"]).recipients.length;
            const blurb = t.key === "recall" ? `Due for ${playbook(data).recall.service}.` : t.key === "seasonal" ? `${playbook(data).seasonal.name}.` : t.blurb;
            return (
              <button key={t.key} className="camp-type" onClick={() => start(t.key)}>
                <span className="tico t-ok" aria-hidden="true"><Icon name={TYPE_ICON[t.key]} size={16} /></span>
                <span style={{ display: "flex", flexDirection: "column", gap: 2, textAlign: "left" }}>
                  <span className="b small">{t.name}</span>
                  <span className="tiny muted">{blurb}</span>
                  <span className="tiny">{n} {n === 1 ? "person" : "people"} can get it</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="split">
        <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Campaigns">
          <div className="ch" style={{ padding: "16px 18px 4px" }}><h2>Campaigns</h2></div>
          {data.campaigns.length ? (
            <table className="t resp">
              <thead><tr><th>Campaign</th><th>Channels</th><th>Audience</th><th>Status</th><th className="right">Booked</th><th className="right">Revenue</th></tr></thead>
              <tbody>
                {data.campaigns.map((c) => {
                  const t = typeDef(c.type ?? inferType(c));
                  return (
                    <tr key={c.id} className="click" onClick={() => setOpen(c)}>
                      <td><div className="b">{c.name}</div><div className="tiny muted">{t.name}{c.goal ? ` · ${c.goal}` : ""}</div></td>
                      <td>{c.channels.map(channelLabel).join(" + ")}{c.followUp ? <div className="tiny muted">+ follow-up</div> : null}</td>
                      <td>{c.status === "draft" || c.status === "scheduled" ? (() => { const sg = segs.find((x) => x.key === c.segment); return sg ? reach(data, sg.members(data), c.channels, c.id).recipients.length : c.audience; })() : c.audience}</td>
                      <td><span className={`pill ${STATUS_TONE[c.status]}`}>{statusText(c)}</span></td>
                      <td className="right">{t.key === "review" ? (c.stats?.clicked != null ? `${c.stats.clicked} taps` : "-") : c.stats?.booked ?? "-"}</td>
                      <td className="right">{c.stats && t.books ? money(c.stats.revenue) : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <EmptyState icon="send" art="send" title="No campaigns yet" hint="Start with a recall or a win-back above." />}
        </div>
        <div className="stack s16">
          <div className="card">
            <h2>Smart audiences</h2>
            <p className="muted small" style={{ marginBottom: 8 }}>Built from the chart, schedule and payments. Always up to date.</p>
            <div className="list">
              {segs.map((s) => {
                const n = s.members(data).length;
                const t = TYPES.find((x) => x.segment === s.key)?.key ?? "custom";
                return (
                  <div key={s.key} className="row sb">
                    <div><div className="b small">{s.name}</div><div className="tiny muted">{n} {who}</div></div>
                    <button className="btn sm" disabled={!n} onClick={() => start(t, s.key)}>Reach out</button>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card">
            <h2>Consent and opt-outs</h2>
            <div className="list small" style={{ marginTop: 8 }}>
              <div className="row sb"><span>Marketing consent on file</span><b>{consented.length} of {data.patients.length}</b></div>
              <div className="row sb"><span>Replied STOP to texts</span><b>{optSms}</b></div>
              <div className="row sb"><span>Unsubscribed from email</span><b>{optEmail}</b></div>
            </div>
            <ul className="tiny muted camp-rules">
              <li>Only people with marketing consent are included. Everyone else is left out automatically.</li>
              <li>Every text ends with Reply STOP and every email has an unsubscribe link. Opt-outs apply to all future campaigns right away.</li>
              <li>Texts only go out between 8 AM and 9 PM. Nobody gets more than one campaign every {CAP_DAYS} days.</li>
              <li>Messages are checked for diagnoses and other health details before they can be sent.</li>
            </ul>
          </div>
        </div>
      </div>

      </>}

      {open && <CampaignDrawer init={open} onClose={() => setOpen(null)} onSave={(c, how, reviewUrl) => {
        let msg = "Campaign saved";
        update((d) => {
          if (reviewUrl !== undefined) d.reviewUrl = reviewUrl || undefined;
          const res = { ...c };
          if (how === "send" || how === "active") {
            const seg = segments(d).find((s) => s.key === res.segment)!;
            const r = reach(d, seg.members(d), res.channels, res.id);
            const q = quietAdjust(new Date());
            if (how === "send" && q.moved && res.channels.some((ch) => ch !== "email")) {
              res.status = "scheduled"; res.sendAt = q.at.toISOString(); res.audience = r.recipients.length;
              msg = `It's quiet hours, so this goes out at ${time(res.sendAt)} ${date(res.sendAt, { weekday: "long" })}`;
            } else {
              Object.assign(res, simulateSend(d, res, r.recipients, new Date()), { audience: r.recipients.length, status: how === "active" ? "active" : "sent", simulated: true });
              d.activity.unshift({ at: new Date().toISOString(), text: `Campaign "${res.name}" sent to ${res.audience}`, module: "CRM" });
              msg = how === "active" ? `Turned on. ${res.audience} people got it now, and new people get it as they join (simulated)` : `Sent to ${res.audience} (simulated, nothing left the app)`;
            }
          } else if (how === "schedule") msg = `Scheduled for ${date(res.sendAt!, { weekday: "short", month: "short", day: "numeric" })}, ${time(res.sendAt!)}`;
          else if (how === "pause") msg = "Paused. Nobody new will get it";
          const i = d.campaigns.findIndex((x) => x.id === res.id);
          if (i >= 0) d.campaigns[i] = res; else d.campaigns.unshift(res);
        });
        toast(msg);
        setOpen(null);
      }} />}
    </div>
  );
}

type How = "draft" | "schedule" | "send" | "active" | "pause";

function CampaignDrawer({ init, onClose, onSave }: { init: Campaign | Draft; onClose: () => void; onSave: (c: Campaign, how: How, reviewUrl?: string) => void }) {
  const { data, specialty } = useStore();
  const isSaved = "id" in init && !!init.id;
  const segs = useMemo(() => segments(data), [data]);
  const [type, setType] = useState<CampaignType>(init.type ?? inferType(init as Campaign));
  const def = typeDef(type);
  const segKey = segs.find((s) => s.key === init.segment)?.key ?? def.segment;
  const [seg, setSeg] = useState(segKey);
  const segment = segs.find((s) => s.key === seg) ?? segs[0];
  const tpl0 = template(data, type, init.service);
  const [name, setName] = useState(init.name ?? (type === "seasonal" ? playbook(data).seasonal.name : type === "custom" ? segment.name : def.name));
  const [goal, setGoal] = useState(init.goal ?? def.goal);
  const [service, setService] = useState(init.service ?? playbook(data).launch.service);
  const [channels, setChannels] = useState<Channel[]>(init.channels ?? (type === "review" ? ["sms"] : ["sms", "email"]));
  const [message, setMessage] = useState(init.message ?? tpl0.sms);
  const [subject, setSubject] = useState(init.subject ?? tpl0.subject);
  const [emailBody, setEmailBody] = useState(init.emailBody ?? tpl0.email);
  const [sendAt, setSendAt] = useState(() => {
    const d = init.sendAt ? new Date(init.sendAt) : (() => { const x = new Date(Date.now() + 86400000); x.setHours(10, 0, 0, 0); return x; })();
    const off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 16);
  });
  const [followUp, setFollowUp] = useState(!!init.followUp);
  const [reviewUrl, setReviewUrl] = useState(data.reviewUrl ?? "");
  const [busy, setBusy] = useState<"" | "sms" | "email">("");
  const [live, setLive] = useState<boolean | null>(null);
  const hasResults = init.status === "sent" || init.status === "active";
  const readOnly = hasResults;
  const camp = init as Campaign;

  const r = useMemo(() => reach(data, segment.members(data), channels, isSaved ? camp.id : undefined), [data, segment, channels, isSaved, camp.id]);
  const audience = readOnly ? camp.audience : r.recipients.length;

  function pickType(t: CampaignType) {
    const d = typeDef(t);
    const tp = template(data, t, service);
    setType(t); setSeg(d.segment); setGoal(d.goal);
    setName(t === "seasonal" ? playbook(data).seasonal.name : t === "custom" ? segs.find((s) => s.key === d.segment)!.name : d.name);
    setMessage(tp.sms); setSubject(tp.subject); setEmailBody(tp.email);
    setChannels(t === "review" ? ["sms"] : ["sms", "email"]);
  }

  async function write(ch: "sms" | "email") {
    setBusy(ch);
    const res = await callAi({ mode: "campaign", practice: data.practice, segment: segment.name, goal, kind: data.kind, type, channel: ch, service: type === "launch" ? service : undefined });
    setLive(res.live);
    const tp = template(data, type, service);
    const text = res.live && res.text ? res.text : null;
    if (ch === "sms") setMessage(text ?? tp.sms);
    else if (text) {
      const m = text.match(/^Subject:\s*(.+)\n+([\s\S]*)$/i);
      if (m) { setSubject(m[1].trim()); setEmailBody(m[2].trim()); } else setEmailBody(text);
    } else { setSubject(tp.subject); setEmailBody(tp.email); }
    setBusy("");
  }

  const sample = r.recipients[0] ?? segment.members(data)[0];
  const link = shortLink("book", sample?.id ?? "p1", specialty);
  const review = reviewUrl.trim() || reviewLink(data);
  const sms = channels.some((c) => c !== "email");
  const email = channels.includes("email");
  const smsText = smsFinal(message);
  const segmentsCount = Math.ceil(fill(smsText, sample, link, review).length / 160);
  const allText = `${sms ? message : ""} ${email ? `${subject} ${emailBody}` : ""}`;
  const checks = [
    { ok: audience > 0 || readOnly, t: `${audience} with marketing consent will get it` },
    { ok: !SENSITIVE.test(allText), t: "No diagnoses or health details" },
    { ok: !sms || new RegExp(data.practice.split(" ")[0], "i").test(message), t: "Text names the practice" },
    { ok: true, t: sms ? "Reply STOP is added to every text" : "Unsubscribe link is added to every email" },
    { ok: !sms || segmentsCount <= 2, t: `Text is ${segmentsCount} SMS segment${segmentsCount === 1 ? "" : "s"}` },
    { ok: true, t: "Texts wait for 8 AM to 9 PM" },
  ];
  const canSend = (!sms || !!message.trim()) && (!email || (!!subject.trim() && !!emailBody.trim())) && channels.length > 0 && checks.slice(0, 3).every((c) => c.ok);

  const build = (status: Campaign["status"], extra: Partial<Campaign> = {}): Campaign => ({
    ...(isSaved ? camp : {}), id: isSaved ? camp.id : uid("cmp"), type, name, goal, segment: seg, audience, channels, status,
    message, subject, emailBody, service: type === "launch" ? service : undefined,
    followUp: followUp && def.books ? { afterDays: 5, channel: channels.includes("email") && !channels.includes("sms") ? "sms" : "email" } : undefined,
    ...extra,
  } as Campaign);
  const alwaysOn = type === "review" || type === "recall";

  return (
    <Drawer title={isSaved ? name : "New campaign"} onClose={onClose} footer={readOnly ? (
      init.status === "active" ? <div className="row sb"><span className="tiny muted">New people in the audience get it automatically.</span><button className="btn" onClick={() => onSave({ ...camp, status: "draft" }, "pause")}>Pause</button></div> : null
    ) : (
      <div className="row sb wrap">
        <button className="btn" onClick={() => onSave(build("draft"), "draft", type === "review" ? reviewUrl.trim() : undefined)}>Save draft</button>
        <div className="row wrap">
          {alwaysOn && <button className="btn" disabled={!canSend} onClick={() => onSave(build("active"), "active", type === "review" ? reviewUrl.trim() : undefined)}>Keep it on</button>}
          <button className="btn" disabled={!canSend} onClick={() => onSave(build("scheduled", { sendAt: quietAdjust(new Date(sendAt)).at.toISOString() }), "schedule", type === "review" ? reviewUrl.trim() : undefined)}>Schedule</button>
          <button className="btn cta" disabled={!canSend} onClick={() => onSave(build("sent"), "send", type === "review" ? reviewUrl.trim() : undefined)}>Send now</button>
        </div>
      </div>
    )}>
      <div className="stack s16">
        {hasResults && camp.stats && <Results c={camp} data={data} />}

        {!isSaved && (
          <div className="field"><span>Type</span>
            <div className="seg" role="radiogroup" aria-label="Campaign type">
              {TYPES.map((t) => <button key={t.key} role="radio" aria-checked={type === t.key} className={type === t.key ? "on" : ""} onClick={() => pickType(t.key)}>{t.name}</button>)}
            </div>
          </div>
        )}
        <label className="field"><span>Name</span><input className="in" value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} /></label>
        <label className="field"><span>Audience</span>
          <select className="in" value={seg} onChange={(e) => setSeg(e.target.value)} disabled={readOnly}>
            {segs.map((s) => <option key={s.key} value={s.key}>{s.name} ({s.members(data).length})</option>)}
          </select>
        </label>
        {type === "launch" && <label className="field"><span>What&apos;s new</span><input className="in" value={service} onChange={(e) => setService(e.target.value)} disabled={readOnly} /></label>}
        {type === "review" && !readOnly && <label className="field"><span>Review link</span><input className="in" value={reviewUrl} onChange={(e) => setReviewUrl(e.target.value)} placeholder={reviewLink({ ...data, reviewUrl: undefined })} /><span className="tiny muted">Your Google or Yelp review page. Everyone gets the same link and nothing is offered in exchange.</span></label>}
        <label className="field"><span>Goal</span><input className="in" value={goal} onChange={(e) => setGoal(e.target.value)} disabled={readOnly} /></label>
        <div className="field"><span>Channels</span>
          <div className="row wrap">{(["sms", "email", "whatsapp", "portal"] as Channel[]).map((c) => <label key={c} className="row small"><input type="checkbox" disabled={readOnly} checked={channels.includes(c)} onChange={() => setChannels((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} /> {channelLabel(c)}</label>)}</div>
        </div>

        {!readOnly && (
          <div className="card soft camp-reach">
            <div className="b small">{audience} of {r.members.length} will get it{Object.keys(r.byChannel).length ? `: ${Object.entries(r.byChannel).map(([c, n]) => `${n} by ${channelLabel(c as Channel).toLowerCase()}`).join(", ")}` : ""}</div>
            <div className="tiny muted">
              Left out: {r.excluded.noConsent} without marketing consent, {r.excluded.optedOut} opted out, {r.excluded.recent} contacted in the last {CAP_DAYS} days{r.excluded.noContact ? `, ${r.excluded.noContact} without contact details` : ""}.
            </div>
          </div>
        )}

        {sms && (
          <div className="field">
            <span className="row sb">Text message <span className="row"><LiveTag live={live} />{!readOnly && <button className="btn sm peri" onClick={() => write("sms")} disabled={!!busy}>{busy === "sms" ? <span className="dots">Writing</span> : "Write with AI"}</button>}</span></span>
            <textarea className="in" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} disabled={readOnly} placeholder="Hi {first}, …  Use {first}, {pet}, {link} and {review}." />
            <span className="tiny muted">Preview for {sample ? (sample.pet ? sample.pet.owner : sample.name) : "a patient"}</span>
            <div className="bubble" style={{ background: "var(--peri3)" }}>{fill(smsText, sample, link, review)}</div>
          </div>
        )}
        {email && (
          <div className="field">
            <span className="row sb">Email {!readOnly && <button className="btn sm peri" onClick={() => write("email")} disabled={!!busy}>{busy === "email" ? <span className="dots">Writing</span> : "Write with AI"}</button>}</span>
            <input className="in" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={readOnly} aria-label="Subject" placeholder="Subject" />
            <textarea className="in" rows={6} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} disabled={readOnly} aria-label="Email body" />
            <div className="card camp-email">
              <div className="b small">{fill(subject, sample, link, review)}</div>
              <div className="small" style={{ whiteSpace: "pre-wrap", marginTop: 6 }}>{fill(emailBody, sample, link, review)}</div>
              <div className="tiny muted" style={{ marginTop: 10, borderTop: "1px solid var(--line)", paddingTop: 8 }}>{emailFooter(data)}</div>
            </div>
          </div>
        )}

        {!readOnly && (
          <>
            <label className="field"><span>Send at (if scheduled)</span><input className="in" type="datetime-local" value={sendAt} onChange={(e) => setSendAt(e.target.value)} /></label>
            {def.books && <label className="row small"><input type="checkbox" checked={followUp} onChange={() => setFollowUp((x) => !x)} /> Follow up after 5 days with anyone who hasn&apos;t booked, on the other channel</label>}
          </>
        )}

        <div><h4 style={{ marginBottom: 6 }}>Checks</h4>{checks.map((c) => <div key={c.t} className="small row"><span className={c.ok ? "up" : "down"}>{c.ok ? "✓" : "✕"}</span> {c.t}</div>)}</div>

        {!readOnly && r.recipients.length > 0 && (
          <div><h4 style={{ marginBottom: 6 }}>Recipients ({audience})</h4>
            <div className="list">{r.recipients.slice(0, 8).map((p) => <Link key={p.id} href={`/patients/${p.id}`} className="row small"><Avatar name={p.name} patient={p} /> {p.name}</Link>)}</div>
            {r.recipients.length > 8 && <div className="tiny muted">+{r.recipients.length - 8} more</div>}
          </div>
        )}
      </div>
    </Drawer>
  );
}

function Results({ c, data }: { c: Campaign; data: PracticeData }) {
  const s = c.stats!;
  const def = typeDef(c.type);
  const name = (id: string) => data.patients.find((p) => p.id === id);
  return (
    <div className="stack s12">
      {c.simulated && <div className="tiny muted">Sample results. Sending is simulated in this demo; with texting and email connected, these fill in from real deliveries and bookings.</div>}
      <div className="grid g3 camp-kpis">
        <Kpi label="Delivered" value={String(s.delivered)} delta={c.sentAt ? `${c.status === "active" ? "Since" : "Sent"} ${date(c.sentAt)}` : undefined} />
        <Kpi label="Opened" value={String(s.opened)} delta={s.delivered ? `${Math.round((s.opened / s.delivered) * 100)}%` : undefined} />
        <Kpi label={def.books ? "Tapped the link" : "Opened the review page"} value={String(s.clicked ?? "-")} />
        {def.books ? <Kpi label="Booked" value={String(s.booked)} up delta={s.delivered ? `${Math.round((s.booked / s.delivered) * 100)}% of delivered` : undefined} /> : <Kpi label="Booked again" value={String(s.booked)} delta="Within 30 days" />}
        {def.books ? <Kpi label="Revenue" value={money(s.revenue)} up delta={`Booked within ${ATTRIBUTION_DAYS} days`} /> : <Kpi label="Sent to" value={String(c.audience)} delta="People seen in the last 7 days" />}
        <Kpi label="Opted out" value={String(s.optOuts ?? 0)} delta="Never messaged again" />
      </div>
      {c.followUp && <div className="tiny muted">Follow-up by {channelLabel(c.followUp.channel).toLowerCase()} goes to anyone who hasn&apos;t booked {c.followUp.afterDays} days after the first message.</div>}
      {!!c.bookings?.length && (
        <div><h4 style={{ marginBottom: 6 }}>Visits booked from this campaign</h4>
          <div className="list">{c.bookings.map((b) => {
            const p = name(b.patientId);
            return (
              <div key={b.patientId + b.at} className="row sb small">
                <span className="row">{p && <Avatar name={p.name} patient={p} />}{p ? <Link href={`/patients/${p.id}`}>{p.name}</Link> : "Patient"}</span>
                <span className="muted">{b.type} · {date(b.at)}</span>
                <b>{money(b.amount)}</b>
              </div>
            );
          })}</div>
        </div>
      )}
    </div>
  );
}

