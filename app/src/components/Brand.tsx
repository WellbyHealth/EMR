// Arrow AI brand marks, calm Fernand-style system (Dec 2026): a flat upward arrowhead with a notched base and
// rounded corners, folded down its spine into two blues, and the "Arrow" wordmark in Inter Display SemiBold. Vectors from the brand kit
// (source of truth: website-src/brand.py). No hooks here, so these render in server components and in share-card images too.

/** The mark's rounded silhouette, in a 64x64 box. Same as SIL_D in brand.py. */
export const MARK_SIL_PATH = "M29.68 6.99Q32.00 2.00 34.32 6.99L56.47 54.56Q59.00 60.00 53.59 57.40L35.15 48.52Q32.00 47.00 28.85 48.52L10.41 57.40Q5.00 60.00 7.53 54.56Z";
/** The two planes: lit left, action-blue right. Same as FACETS in brand.py. */
export const MARK_FACETS = [
  { d: "M32 2L32 47L5 60Z", fill: "#5B7BF0" },
  { d: "M32 2L59 60L32 47Z", fill: "#3E5BD8" },
] as const;
/** Kept for older imports: the silhouette doubles as the single-colour mark. */
export const MARK_FILL_PATH = MARK_SIL_PATH;
/** "Arrow" wordmark outlines (Inter Display SemiBold, font units). */
export const WORD_PATH = "M13 0H297L419 -356H997L1116 0H1407L877 -1490H545ZM493 -573 565 -783C610 -920 655 -1063 711 -1251C767 -1063 811 -920 855 -783L925 -573ZM1532 0H1784V-598C1784 -763 1877 -846 1997 -846C2047 -846 2097 -841 2116 -838V-1062C2096 -1064 2068 -1066 2034 -1066C1898 -1066 1817 -1002 1778 -881H1775V-1056H1532ZM2272 0H2524V-598C2524 -763 2617 -846 2737 -846C2787 -846 2837 -841 2856 -838V-1062C2836 -1064 2808 -1066 2774 -1066C2638 -1066 2557 -1002 2518 -881H2515V-1056H2272ZM3460 24C3771 24 3981 -199 3981 -527C3981 -855 3771 -1080 3460 -1080C3149 -1080 2939 -855 2939 -527C2939 -199 3149 24 3460 24ZM3460 -187C3297 -187 3194 -316 3194 -527C3194 -739 3298 -869 3460 -869C3621 -869 3725 -738 3725 -527C3725 -317 3622 -187 3460 -187ZM4356 0H4616L4746 -440C4775 -538 4801 -641 4827 -744C4854 -641 4880 -538 4908 -440L5036 0H5298L5625 -1056H5357L5248 -655C5215 -530 5184 -396 5154 -265C5121 -396 5089 -530 5055 -655L4944 -1056H4711L4599 -655C4564 -529 4532 -394 4499 -263C4467 -394 4437 -529 4404 -655L4295 -1056H4030Z";
/** Wordmark box: 1918 units tall, capitals centred vertically so it lines up with the icon. */
export const WORD_VIEWBOX = "13 -1692 5612 1918";
export const WORD_RATIO = 5612 / 1918;
export const BRAND = { mark: "#3E5BD8", tile: "#5B7BF0", ink: "#1C2340", cream: "#EDF2FB", paper: "#F6F8FC", sky: "#9DB8FF", lavender: "#C9B6F5", pink: "#FFB8D2" };
/** The whole mark as a standalone SVG document (favicon, share cards, anywhere a React SVG can't go). */
export const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="cf"><path d="M29.68 6.99Q32.00 2.00 34.32 6.99L56.47 54.56Q59.00 60.00 53.59 57.40L35.15 48.52Q32.00 47.00 28.85 48.52L10.41 57.40Q5.00 60.00 7.53 54.56Z"/></clipPath></defs><g clip-path="url(#cf)"><path fill="#5B7BF0" d="M32 2L32 47L5 60Z"/><path fill="#3E5BD8" d="M32 2L59 60L32 47Z"/></g></svg>`;
/** Same blend as a CSS background, for places that can't use SVG gradients. */
export const BRAND_GRADIENT = `linear-gradient(135deg, ${BRAND.sky} 0%, ${BRAND.lavender} 55%, ${BRAND.pink} 100%)`;

/** The mark's SVG children for a 0 0 64 64 box. uid keeps the clip id unique on a page. */
export function MarkShapes({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <clipPath id={`${uid}c`}><path d={MARK_SIL_PATH} /></clipPath>
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        {MARK_FACETS.map((f, i) => <path key={i} fill={f.fill} d={f.d} />)}
      </g>
    </>
  );
}

/** The mark. Ids are keyed by size so the sidebar's two copies (one hidden) never share a clip path; pass uid if two
 *  same-size marks can be on screen with the first one hidden. */
export function BrandIcon({ size = 32, title, uid }: { size?: number; title?: string; uid?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <MarkShapes uid={uid ?? `am${size}`} />
    </svg>
  );
}

/** The "Arrow" wordmark. Height is the full 1918-unit box; the capitals take about 78% of it. */
export function Wordmark({ height = 24, color = BRAND.ink }: { height?: number; color?: string }) {
  return (
    <svg height={height} width={height * WORD_RATIO} viewBox={WORD_VIEWBOX} aria-hidden="true">
      <path fill={color} d={WORD_PATH} />
    </svg>
  );
}

/** Icon + wordmark lockup, proportioned like the site (34px icon next to a 27px-tall wordmark). */
export function BrandLogo({ size = 30, color }: { size?: number; color?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.26) }} aria-label="Arrow AI" role="img">
      <BrandIcon size={size} uid={`al${size}`} />
      <Wordmark height={Math.round(size * 0.79)} color={color} />
    </span>
  );
}
