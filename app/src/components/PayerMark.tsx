/* eslint-disable @next/next/no-img-element */
/**
 * A payer's official logo in place of its name, where Arrow has the owner's artwork (brand/marks/payers/).
 * Resize only: never recolor or redraw. Aetna is violet on light and white on dark, with clear space equal to the
 * heart's height; UnitedHealthcare is the stacked logo, blue on light and white on dark. Other payers stay as text.
 */
type Mark = { light: string; dark: string; alt: string; w: number; h: number; scale: number };

const MARKS: { test: RegExp; mark: Mark }[] = [
  { test: /^aetna\b/i, mark: { light: "/payers/aetna.png", dark: "/payers/aetna-white.png", alt: "Aetna", w: 480, h: 95, scale: 1 } },
  { test: /^(unitedhealthcare|uhc)\b/i, mark: { light: "/payers/uhc.svg", dark: "/payers/uhc-white.svg", alt: "UnitedHealthcare", w: 594, h: 186, scale: 1.7 } },
];

export function payerMark(payer: string | undefined) {
  if (!payer) return null;
  const hit = MARKS.find((m) => m.test.test(payer.trim()));
  return hit ? { ...hit.mark, rest: payer.trim().replace(hit.test, "").trim() } : null;
}

/** size: the Aetna logo's height in px; the stacked UnitedHealthcare logo is drawn taller so both read at the same weight. */
export function PayerMark({ payer, size = 14, className = "" }: { payer: string | undefined; size?: number; className?: string }) {
  const m = payerMark(payer);
  if (!m) return <>{payer}</>;
  const h = Math.round(size * m.scale);
  return (
    <span className={`payer-mark ${className}`} title={payer}>
      <picture>
        <source srcSet={m.dark} media="(prefers-color-scheme: dark)" />
        <img src={m.light} alt={m.alt} width={Math.round((m.w / m.h) * h)} height={h} style={{ height: h, width: "auto" }} />
      </picture>
      {m.rest && <span className="payer-plan">{m.rest}</span>}
    </span>
  );
}
