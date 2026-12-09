"use client";

import { date, time } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { VisitNote } from "@/lib/types";
import { Icon } from "./Icon";

/** The note's audit trail: who drafted, edited, signed and addended it. Older notes get one built from what's on them. */
export function noteHistory(n: VisitNote, provider: string) {
  if (n.history?.length) return n.history;
  const out: { at: string; by: string; what: string }[] = [];
  if (n.aiDrafted) out.push({ at: n.date, by: "Arrow scribe", what: "Drafted the note from the visit conversation" });
  if (n.signed) out.push({ at: n.signedAt ?? n.date, by: n.signedBy ?? provider, what: "Reviewed and signed. The note is now locked." });
  (n.addenda ?? []).forEach((a) => out.push({ at: a.at, by: a.by, what: "Added an addendum. The signed note was not changed." }));
  return out;
}

/** Who can see the note, and its history, shown above the note body. */
export function NoteMeta({ n }: { n: VisitNote }) {
  const { data } = useStore();
  const prov = data.providers.find((x) => x.id === n.providerId)?.name ?? "";
  const hist = noteHistory(n, prov);
  return (
    <div>
      <div className="nx-meta">
        {n.private
          ? <span className="pill peri"><Icon name="shield" size={12} /> Private psychotherapy note · never shared with the patient or in record releases</span>
          : n.signed ? <span className="pill ok"><Icon name="phoneapp" size={12} /> Shared with the {data.kind === "vet" ? "owner" : "patient"} in their app</span>
          : <span className="pill"><Icon name="clock" size={12} /> Shared once signed</span>}
      </div>
      <details>
        <summary className="tiny muted" style={{ cursor: "pointer" }}>Note history ({hist.length})</summary>
        <ol className="nx-hist">
          {hist.map((h, i) => <li key={i}><time dateTime={h.at}>{date(h.at, { month: "short", day: "numeric" })}, {time(h.at)}</time>{h.by}: {h.what}</li>)}
        </ol>
      </details>
    </div>
  );
}
