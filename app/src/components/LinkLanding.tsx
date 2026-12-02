"use client";

import { useEffect } from "react";
import { portalTarget, type LinkKind } from "@/lib/links";
import { BrandLogo } from "@/components/Brand";

/** A short link's landing: the page itself carries the share preview; people are sent straight into the patient app. */
export function LinkLanding({ kind, refId, title }: { kind: LinkKind; refId?: string; title: string }) {
  const to = portalTarget(kind, refId);
  useEffect(() => { window.location.replace(to); }, [to]);
  return (
    <main className="boot" style={{ flexDirection: "column", gap: 12 }}>
      <BrandLogo size={36} />
      <p className="muted">{title}…</p>
      <a className="btn" href={to}>Continue</a>
    </main>
  );
}
