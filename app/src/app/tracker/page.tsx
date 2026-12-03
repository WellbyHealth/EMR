"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { time } from "@/lib/format";
import { STAGE_FAMILY, STAGE_STYLE } from "@/lib/asc";
import type { CaseStage } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { BrandLogo } from "@/components/Brand";

const ORDER: CaseStage[] = ["pre-op", "in-or", "pacu", "discharged", "transferred"];

/** The lobby screen. Families find their four-digit code; no names or procedures are shown. */
export default function Tracker() {
  const { data } = useStore();
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []);
  const now = Date.now();

  if (!data.asc) {
    return (
      <div className="tracker">
        <div className="tr-empty"><p>The family board is for surgery centers.</p><Link className="btn" href="/surgery">Back</Link></div>
      </div>
    );
  }
  const today = new Date().toDateString();
  const rows = data.asc.cases
    .filter((c) => new Date(c.start).toDateString() === today && c.stage !== "booked")
    .filter((c) => c.stage !== "discharged" || now - new Date(c.times.discharged ?? c.start).getTime() < 45 * 60000)
    .sort((a, b) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage) || a.start.localeCompare(b.start));
  const surgeon = (id: string) => data.providers.find((p) => p.id === id)?.name ?? "";
  const since = (at?: string) => (at ? `Since ${time(at)}` : "");

  return (
    <div className="tracker">
      <header className="tr-head">
        <BrandLogo size={30} />
        <div className="grow">
          <h1>{data.practice}</h1>
          <p>Find the four-digit code on the card you were given at check-in. Names are never shown on this screen.</p>
        </div>
        <div className="tr-clock" aria-label="Current time">{time(new Date().toISOString())}</div>
      </header>
      <ul className="tr-legend" aria-label="What each status means">
        {ORDER.slice(0, 4).map((s) => <li key={s} className={`tr-st s-${s}`}><Icon name={STAGE_STYLE[s].icon} size={16} /> {STAGE_FAMILY[s]}</li>)}
      </ul>
      {rows.length === 0 ? <p className="tr-none">No patients in the building right now.</p> : (
        <table className="tr-table">
          <thead><tr><th scope="col">Code</th><th scope="col">Status</th><th scope="col">Surgeon</th><th scope="col">Updated</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="tr-code">{c.code}</td>
                <td><span className={`tr-st s-${c.stage}`}><Icon name={STAGE_STYLE[c.stage].icon} size={18} /> {c.stage === "transferred" ? "Please see the front desk" : STAGE_FAMILY[c.stage]}</span></td>
                <td>{surgeon(c.surgeonId)}</td>
                <td>{since(c.times[c.stage])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <footer className="tr-foot">Updates every 30 seconds. Sample data. <Link href="/surgery" className="ul">Staff view</Link></footer>
    </div>
  );
}
