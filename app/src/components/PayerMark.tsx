/* eslint-disable @next/next/no-img-element */
/**
 * A payer's official logo in place of its name, from Brandfetch (brand/marks/brandfetch/). Resize only: never
 * recolor or redraw. Each uses its own light and dark files where the brand has them. Blue Cross Blue Shield has
 * only a full-color file, so in dark mode it sits on a small white chip. Medicare and other payers stay as text.
 */
type Mark = { light: string; dark: string; alt: string; w: number; h: number; scale: number; chip?: boolean };

const MARKS: { test: RegExp; mark: Mark }[] = [
  { test: /^aetna\b/i, mark: { light: "/payers/aetna.svg", dark: "/payers/aetna-white.svg", alt: "Aetna", w: 185.5, h: 36, scale: 1 } },
  { test: /^(unitedhealthcare|uhc)\b/i, mark: { light: "/payers/uhc.svg", dark: "/payers/uhc-white.svg", alt: "UnitedHealthcare", w: 451.9, h: 155.3, scale: 1.7 } },
  { test: /^cigna\b/i, mark: { light: "/payers/cigna.svg", dark: "/payers/cigna-white.svg", alt: "Cigna", w: 535.7, h: 285.5, scale: 1.9 } },
  { test: /^humana\b/i, mark: { light: "/payers/humana.svg", dark: "/payers/humana.svg", alt: "Humana", w: 117, h: 24, scale: 1 } },
  { test: /^(blue ?cross( blue ?shield)?|bcbs)\b/i, mark: { light: "/payers/bcbs.svg", dark: "/payers/bcbs.svg", alt: "Blue Cross Blue Shield", w: 216, h: 45.2, scale: 1.15, chip: true } },
];

export function payerMark(payer: string | undefined) {
  if (!payer) return null;
  const hit = MARKS.find((m) => m.test.test(payer.trim()));
  return hit ? { ...hit.mark, rest: payer.trim().replace(hit.test, "").trim() } : null;
}

/** size: the Aetna logo's height in px; stacked logos (UnitedHealthcare, Cigna) are drawn taller so all read at the same weight. */
export function PayerMark({ payer, size = 14, className = "" }: { payer: string | undefined; size?: number; className?: string }) {
  const m = payerMark(payer);
  if (!m) return <>{payer}</>;
  const h = Math.round(size * m.scale);
  return (
    <span className={`payer-mark${m.chip ? " payer-chip" : ""} ${className}`} title={payer}>
      <picture>
        <source srcSet={m.dark} media="(prefers-color-scheme: dark)" />
        <img src={m.light} alt={m.alt} width={Math.round((m.w / m.h) * h)} height={h} style={{ height: h, width: "auto" }} />
      </picture>
      {m.rest && <span className="payer-plan">{m.rest}</span>}
    </span>
  );
}
