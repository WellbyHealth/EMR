"use client";

import { ModulePill } from "./Tone";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { callAi } from "@/lib/ai-client";
import { briefingFacts } from "@/lib/briefing";
import { snapshot } from "@/lib/snapshot";
import type { Briefing } from "@/lib/types";
import { LiveTag } from "./ui";

/** AI morning briefing: generated once a day per practice and cached with the practice data. */
export function BriefingCard() {
  const { data, update } = useStore();
  const [busy, setBusy] = useState(false);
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

  return (
    <div className="card brief ai-edge">
      <div className="ch">
        <div className="row"><span className="ai-chip">Morning briefing</span>{b && <LiveTag live={b.live} />}</div>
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
          <ol className="brief-list rows-in">
            {b.items.map((it, i) => (
              <li key={i}>
                <Link href={it.href}>
                  <span className={`n ${/^urgent/i.test(it.title) ? "urgent" : ""}`} aria-label={/^urgent/i.test(it.title) ? "Urgent" : undefined}>{/^urgent/i.test(it.title) ? "!" : i + 1}</span>
                  <span className="grow"><span className="b">{it.title}</span><span className="small muted"> {it.detail}</span></span>
                  <ModulePill m={it.module} />
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
