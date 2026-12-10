// Arrow AI brand marks (Dec 2026): the A mark (BrandIcon, since Dec 9; the old two-blue arrowhead stays below as MarkShapes for reference) and the "ARROW" wordmark in Montserrat Medium caps with a crossbar-less arrowhead A. Vectors from the brand kit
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
/** "ARROW" wordmark outlines (Montserrat Medium caps, tracked +70, arrowhead A; font units). */
export const WORD_PATH = "M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0ZM907 0L907 -700L1180 -700Q1316 -700 1394 -636Q1472 -571 1472 -456Q1472 -380 1437 -326Q1402 -271 1337 -242Q1272 -213 1180 -213L962 -213L1007 -259L1007 0ZM1375 0L1197 -254L1304 -254L1484 0ZM1007 -249L962 -298L1177 -298Q1273 -298 1322 -340Q1372 -381 1372 -456Q1372 -531 1322 -572Q1273 -613 1177 -613L962 -613L1007 -663ZM1704 0L1704 -700L1977 -700Q2113 -700 2191 -636Q2269 -571 2269 -456Q2269 -380 2234 -326Q2199 -271 2134 -242Q2069 -213 1977 -213L1759 -213L1804 -259L1804 0ZM2172 0L1994 -254L2101 -254L2281 0ZM1804 -249L1759 -298L1974 -298Q2070 -298 2120 -340Q2169 -381 2169 -456Q2169 -531 2120 -572Q2070 -613 1974 -613L1759 -613L1804 -663ZM2817 8Q2737 8 2668 -19Q2600 -46 2550 -94Q2500 -143 2472 -208Q2444 -273 2444 -350Q2444 -427 2472 -492Q2500 -557 2550 -606Q2600 -654 2668 -681Q2736 -708 2817 -708Q2897 -708 2964 -682Q3032 -655 3082 -606Q3133 -558 3160 -493Q3188 -428 3188 -350Q3188 -272 3160 -207Q3133 -142 3082 -94Q3032 -45 2964 -18Q2897 8 2817 8ZM2817 -81Q2875 -81 2924 -101Q2974 -121 3010 -158Q3047 -194 3068 -243Q3088 -292 3088 -350Q3088 -408 3068 -457Q3047 -506 3010 -542Q2974 -579 2924 -599Q2875 -619 2817 -619Q2758 -619 2708 -599Q2659 -579 2622 -542Q2585 -506 2564 -457Q2544 -408 2544 -350Q2544 -292 2564 -243Q2585 -194 2622 -158Q2659 -121 2708 -101Q2758 -81 2817 -81ZM3550 0L3316 -700L3419 -700L3634 -54L3582 -54L3805 -700L3897 -700L4115 -54L4065 -54L4283 -700L4378 -700L4144 0L4039 0L3835 -599L3862 -599L3657 0Z";
/** Wordmark box: 901 units tall, capitals centred vertically so it lines up with the icon. */
export const WORD_VIEWBOX = "-1 -800 4379 901";
export const WORD_RATIO = 4379 / 901;
export const BRAND = { mark: "#3E5BD8", tile: "#5B7BF0", ink: "#1C2340", cream: "#EDF2FB", paper: "#F6F8FC", sky: "#9DB8FF", lavender: "#C9B6F5", pink: "#FFB8D2" };
/** The whole mark as a standalone SVG document (favicon, share cards, anywhere a React SVG can't go). */
export const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-81.5 -797.5 895 895"><path fill="#1C2340" d="M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0Z"/></svg>`;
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

/** The mark since Dec 9: the wordmark's crossbar-less A on its own. Its own box is 734 x 700 (x -1..733, y -700..0). */
export const A_PATH = "M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0Z";
/** A square box that centres the A at its real ratio, filling 82% of the width. Same as FAVICON_VB in brand.py. */
export const A_ICON_VIEWBOX = "-81.5 -797.5 895 895";

/** The mark: the A, navy ink (white in dark mode through the .logo rule), never squeezed out of its own ratio. */
export function BrandIcon({ size = 32, title, color = BRAND.ink }: { size?: number; title?: string; uid?: string; color?: string }) {
  return (
    <svg width={size} height={size} viewBox={A_ICON_VIEWBOX} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path fill={color} d={A_PATH} />
    </svg>
  );
}

/** The "ARROW" wordmark. Height is the full 901-unit box; the capitals take about 78% of it. */
export function Wordmark({ height = 24, color = BRAND.ink }: { height?: number; color?: string }) {
  return (
    <svg height={height} width={height * WORD_RATIO} viewBox={WORD_VIEWBOX} aria-hidden="true">
      <path fill={color} d={WORD_PATH} />
    </svg>
  );
}

/** The logo: the ARROW wordmark on its own. The A mark (BrandIcon) is for the favicon, app icons and the collapsed sidebar. */
export function BrandLogo({ size = 30, color }: { size?: number; color?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center" }} aria-label="Arrow AI" role="img">
      <Wordmark height={Math.round(size * 0.79)} color={color} />
    </span>
  );
}
