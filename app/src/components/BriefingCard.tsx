"use client";

import { ModulePill } from "./Tone";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { callAi } from "@/lib/ai-client";
import { briefingFacts, needsYou } from "@/lib/briefing";
import { Icon } from "./Icon";
import { snapshot } from "@/lib/snapshot";
import type { Briefing } from "@/lib/types";
import { LiveTag } from "./ui";

/**
 * The one queue on Today (Dec 18 simplify plan): the AI briefing ranks what needs you, with the reason on each row,
 * and the rest of the open to-dos fold underneath with a checkbox each, instead of a second "Needs you" card.
 * The briefing is generated once a day per practice and cached with the practice data.
 */
export type TodayRole = "clinician" | "front" | "billing" | "owner";
/** Which to-dos each role sees, by the module Anna tags them with. The owner sees everything. */
const ROLE_FIT: Record<TodayRole, RegExp> = {
  clinician: /inbox|note|result|lab|pharm|rx|surg|case|imaging|chart|care|visit/i,
  front: /inbox|schedul|eligib|payment|intake|fax|referral|check|crm/i,
  billing: /bill|claim|payment|eligib|financ|rcm|idr|cod|payout/i,
  owner: /./,
};

export function BriefingCard({ role = "owner" }: { role?: TodayRole }) {
  const { data, update, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const started = useRef(false);
  const day = new Date().toDateString();
  const b = data.briefing?.day === day ? data.briefing : null;

  const run = useCallback(async () => {
    setBusy(true);
    const owner = data.providers[0].name;
    const facts = briefingFacts(data);
    const r = await callAi({ mode: "brief", practice: data.practice, owner, snapshot: snapshot(data), facts });
    const j = (r.json ?? null) as Omit<Briefing, "day" | "live"> | null;
    const fallbackItems = [...facts].sort((a, c) => c.weight - a.weight).slice(0, 5).map(({ weight: _w, ...x }) => x);
    const next: Briefing = {
      day,
      live: r.live && !!j,
      headline: j?.headline ?? `Here's what needs you today at ${data.practice}.`,
      items: (j?.items?.length ? j.items : fallbackItems).filter((x) => x.href?.startsWith("/")).slice(0, 6),
    };
    update((d) => { d.briefing = next; });
    setBusy(false);
  }, [data, day, update]);

  useEffect(() => {
    if (!b && !started.current) { started.current = true; run(); }
  }, [b, run]);

  // Everything else that's open, minus what the ranked list already links to.
  const shownHrefs = new Set((b?.items ?? []).map((x) => x.href.split("?")[0]));
  const fit = (m: string) => ROLE_FIT[role].test(m);
  const items = (b?.items ?? []).filter((it) => fit(it.module) || /^urgent/i.test(it.title));
  const rest = needsYou(data).filter((t) => fit(t.module)).filter((t) => !shownHrefs.has(t.href.split("?")[0]) || t.id.startsWith("camp-"))
    .map((t) => ({ ...t, done: !!data.tasks.find((x) => x.id === t.id)?.done })).sort((a, c) => Number(a.done) - Number(c.done));

  return (
    <div className="card brief ai-edge">
      <div className="ch">
        <div className="row"><h2 className="brief-t">Needs you</h2><span className="ai-chip">Ranked by Anna</span>{b && <LiveTag live={b.live} />}</div>
        <button className="btn sm ghost" onClick={run} disabled={busy}>{busy ? <span className="dots">Refreshing</span> : "Refresh"}</button>
      </div>
      {!b ? (
        <div className="brief-skel" aria-busy="true">
          <div className="muted small"><span className="dots">Arrow is reading your schedule, inbox, claims and books</span></div>
          {/* Placeholder rows hold the card's final height so the page doesn't jump when the briefing arrives. */}
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="sk" aria-hidden="true" />)}
        </div>
      ) : (
        <>
          <p className="brief-h">{b.headline}</p>
          {items.length === 0 && <p className="small muted">Nothing for you here right now. Anna will add anything new as it comes in.</p>}
          <ol className="brief-list rows-in">
            {items.map((it, i) => (
              <li key={i}>
                <Link href={it.href}>
                  <span className={`n ${/^urgent/i.test(it.title) ? "urgent" : ""}`} aria-label={/^urgent/i.test(it.title) ? "Urgent" : undefined}>{/^urgent/i.test(it.title) ? "!" : i + 1}</span>
                  <span className="grow"><span className="b">{it.title}</span><span className="small muted"> {it.detail}</span></span>
                  <ModulePill m={it.module} />
                </Link>
              </li>
            ))}
          </ol>
          {rest.length > 0 && (
            <>
              <button className="fold" aria-expanded={more} onClick={() => setMore((v) => !v)}>
                <Icon name="chevron" className={`ico ${more ? "flip" : ""}`} /> {more ? "Hide" : "Show"} {rest.filter((t) => !t.done).length} more to do
              </button>
              {more && (
                <div className="list">
                  {rest.map((t) => (
                    <div key={t.id} className="row needs-row">
                      <input type="checkbox" checked={t.done} onChange={() => {
                        const flip = () => update((d) => { const x = d.tasks.find((y) => y.id === t.id); if (x) x.done = !x.done; else d.tasks.push({ id: t.id, text: t.text, module: t.module, href: t.href, done: true }); });
                        flip();
                        if (!t.done) toast("Marked done", { label: "Undo", run: flip });
                      }} aria-label={`Mark done: ${t.text}`} />
                      <Link href={t.href} className="grow" style={{ textDecoration: t.done ? "line-through" : "none", opacity: t.done ? 0.5 : 1 }}>{t.text}</Link>
                      <ModulePill m={t.module} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
