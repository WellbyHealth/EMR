// Arrow AI brand marks: the "gem arrow" (Dec 2026), an upward arrowhead with a notched base cut into four
// soft-gradient blue planes, and the "Arrow" wordmark in Fredoka SemiBold. Vectors from the brand kit
// (source of truth: website-src/brand.py). No hooks here, so these render in server components and in share-card images too.

/** The gem arrow's rounded silhouette, in a 64x64 box. Same as SIL_D in brand.py. */
export const MARK_SIL_PATH = "M29.68 6.99Q32.00 2.00 34.32 6.99L56.47 54.56Q59.00 60.00 53.59 57.40L35.15 48.52Q32.00 47.00 28.85 48.52L10.41 57.40Q5.00 60.00 7.53 54.56Z";
/** The four planes, light to dark, each with its gradient (x1 y1 x2 y2 in the 64x64 box). Same as FACETS in brand.py. */
export const MARK_FACETS = [
  { d: "M32 2L32 33L5 60Z", from: "#B6CBFF", to: "#86A3FB", line: [24, 4, 14, 52] },
  { d: "M32 2L59 60L32 33Z", from: "#5F7FF0", to: "#4463DF", line: [36, 6, 54, 52] },
  { d: "M5 60L32 33L32 47Z", from: "#86A3FB", to: "#6283F2", line: [10, 58, 30, 40] },
  { d: "M32 33L59 60L32 47Z", from: "#4463DF", to: "#2D47BE", line: [36, 40, 56, 60] },
] as const;
/** Kept for older imports: the silhouette doubles as the single-colour mark. */
export const MARK_FILL_PATH = MARK_SIL_PATH;
/** "Arrow" wordmark outlines (Fredoka SemiBold, font units). */
export const WORD_PATH = "M688 -97Q700 -72 701.0 -54.5Q702 -37 690.5 -23.5Q679 -10 653 3Q613 22 591.0 14.5Q569 7 550 -33L354 -443L159 -33Q139 6 117.5 13.5Q96 21 56 2Q30 -10 18.5 -23.5Q7 -37 8.0 -55.5Q9 -74 22 -99L285 -646Q295 -666 314.5 -678.0Q334 -690 355 -690Q370 -690 383.0 -684.5Q396 -679 406.5 -669.0Q417 -659 424 -645ZM186 -154 248 -283H461L523 -154ZM825 9Q788 9 772.5 -1.5Q757 -12 753.5 -30.0Q750 -48 750 -67V-416Q750 -436 754.0 -453.0Q758 -470 773.5 -480.5Q789 -491 826 -491Q861 -491 876.5 -481.5Q892 -472 896.0 -459.5Q900 -447 900 -438L888 -432Q890 -436 898.5 -446.5Q907 -457 922.0 -468.5Q937 -480 958.5 -488.0Q980 -496 1008 -496Q1019 -496 1032.5 -494.5Q1046 -493 1060.5 -488.5Q1075 -484 1087.0 -476.5Q1099 -469 1106.5 -458.0Q1114 -447 1114 -431Q1114 -390 1095.0 -361.5Q1076 -333 1047 -333Q1030 -333 1023.0 -336.0Q1016 -339 1011.5 -342.0Q1007 -345 1001.0 -347.5Q995 -350 979 -350Q964 -350 950.5 -346.0Q937 -342 925.5 -333.5Q914 -325 907.5 -312.5Q901 -300 901 -285V-65Q901 -46 897.5 -28.5Q894 -11 878.0 -1.0Q862 9 825 9ZM1248 9Q1211 9 1195.5 -1.5Q1180 -12 1176.5 -30.0Q1173 -48 1173 -67V-416Q1173 -436 1177.0 -453.0Q1181 -470 1196.5 -480.5Q1212 -491 1249 -491Q1284 -491 1299.5 -481.5Q1315 -472 1319.0 -459.5Q1323 -447 1323 -438L1311 -432Q1313 -436 1321.5 -446.5Q1330 -457 1345.0 -468.5Q1360 -480 1381.5 -488.0Q1403 -496 1431 -496Q1442 -496 1455.5 -494.5Q1469 -493 1483.5 -488.5Q1498 -484 1510.0 -476.5Q1522 -469 1529.5 -458.0Q1537 -447 1537 -431Q1537 -390 1518.0 -361.5Q1499 -333 1470 -333Q1453 -333 1446.0 -336.0Q1439 -339 1434.5 -342.0Q1430 -345 1424.0 -347.5Q1418 -350 1402 -350Q1387 -350 1373.5 -346.0Q1360 -342 1348.5 -333.5Q1337 -325 1330.5 -312.5Q1324 -300 1324 -285V-65Q1324 -46 1320.5 -28.5Q1317 -11 1301.0 -1.0Q1285 9 1248 9ZM1812 17Q1765 17 1718.5 -1.5Q1672 -20 1634.0 -54.0Q1596 -88 1574.0 -135.5Q1552 -183 1552 -241Q1552 -295 1572.0 -341.5Q1592 -388 1628.0 -424.0Q1664 -460 1710.5 -480.5Q1757 -501 1810 -501Q1882 -501 1940.5 -466.5Q1999 -432 2034.0 -373.0Q2069 -314 2069 -242Q2069 -181 2046.5 -133.5Q2024 -86 1986.5 -52.0Q1949 -18 1903.5 -0.5Q1858 17 1812 17ZM1810 -134Q1834 -134 1859.0 -146.0Q1884 -158 1901.0 -182.0Q1918 -206 1918 -243Q1918 -275 1904.0 -299.0Q1890 -323 1865.5 -336.5Q1841 -350 1809 -350Q1779 -350 1755.5 -336.0Q1732 -322 1717.5 -297.5Q1703 -273 1703 -242Q1703 -206 1719.5 -181.5Q1736 -157 1761.0 -145.5Q1786 -134 1810 -134ZM2304 10Q2277 10 2262.5 0.0Q2248 -10 2241.5 -24.0Q2235 -38 2231 -48L2090 -397Q2083 -421 2083.5 -437.5Q2084 -454 2095.5 -465.5Q2107 -477 2132 -486Q2170 -502 2194.0 -495.0Q2218 -488 2230 -454L2304 -253L2370 -438Q2374 -448 2381.0 -460.5Q2388 -473 2402.5 -483.0Q2417 -493 2442 -493Q2469 -493 2484.0 -483.0Q2499 -473 2506.5 -460.0Q2514 -447 2517 -438L2583 -253L2653 -442Q2667 -479 2690.0 -492.0Q2713 -505 2751 -489Q2786 -474 2799.0 -452.0Q2812 -430 2796 -396L2655 -48Q2651 -37 2644.0 -23.0Q2637 -9 2623.0 0.5Q2609 10 2584 10Q2558 10 2544.0 1.5Q2530 -7 2522.5 -21.0Q2515 -35 2510 -49L2443 -233L2377 -49Q2370 -31 2364.0 -17.5Q2358 -4 2344.5 3.0Q2331 10 2304 10Z";
/** Wordmark box: 901 units tall, capitals centred vertically so it lines up with the icon. */
export const WORD_VIEWBOX = "8 -800 2797 901";
export const WORD_RATIO = 2797 / 901;
export const BRAND = { mark: "#4463DF", tile: "#5B7BF0", ink: "#1C2340", cream: "#EDF2FB", paper: "#F6F8FC", sky: "#9DB8FF", lavender: "#C9B6F5", pink: "#FFB8D2" };
/** The whole mark as a standalone SVG document (favicon, share cards, anywhere a React SVG can't go). */
export const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="cf"><path d="M29.68 6.99Q32.00 2.00 34.32 6.99L56.47 54.56Q59.00 60.00 53.59 57.40L35.15 48.52Q32.00 47.00 28.85 48.52L10.41 57.40Q5.00 60.00 7.53 54.56Z"/></clipPath><linearGradient id="gf0" gradientUnits="userSpaceOnUse" x1="24" y1="4" x2="14" y2="52"><stop offset="0" stop-color="#B6CBFF"/><stop offset="1" stop-color="#86A3FB"/></linearGradient><linearGradient id="gf1" gradientUnits="userSpaceOnUse" x1="36" y1="6" x2="54" y2="52"><stop offset="0" stop-color="#5F7FF0"/><stop offset="1" stop-color="#4463DF"/></linearGradient><linearGradient id="gf2" gradientUnits="userSpaceOnUse" x1="10" y1="58" x2="30" y2="40"><stop offset="0" stop-color="#86A3FB"/><stop offset="1" stop-color="#6283F2"/></linearGradient><linearGradient id="gf3" gradientUnits="userSpaceOnUse" x1="36" y1="40" x2="56" y2="60"><stop offset="0" stop-color="#4463DF"/><stop offset="1" stop-color="#2D47BE"/></linearGradient></defs><g clip-path="url(#cf)"><path fill="url(#gf0)" d="M32 2L32 33L5 60Z"/><path fill="url(#gf1)" d="M32 2L59 60L32 33Z"/><path fill="url(#gf2)" d="M5 60L32 33L32 47Z"/><path fill="url(#gf3)" d="M32 33L59 60L32 47Z"/></g></svg>`;
/** Same blend as a CSS background, for places that can't use SVG gradients. */
export const BRAND_GRADIENT = `linear-gradient(135deg, ${BRAND.sky} 0%, ${BRAND.lavender} 55%, ${BRAND.pink} 100%)`;

/** The gem arrow's SVG children for a 0 0 64 64 box. uid keeps gradient and clip ids unique on a page. */
export function MarkShapes({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <clipPath id={`${uid}c`}><path d={MARK_SIL_PATH} /></clipPath>
        {MARK_FACETS.map((f, i) => (
          <linearGradient key={i} id={`${uid}g${i}`} gradientUnits="userSpaceOnUse" x1={f.line[0]} y1={f.line[1]} x2={f.line[2]} y2={f.line[3]}>
            <stop offset="0" stopColor={f.from} />
            <stop offset="1" stopColor={f.to} />
          </linearGradient>
        ))}
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        {MARK_FACETS.map((f, i) => <path key={i} fill={`url(#${uid}g${i})`} d={f.d} />)}
      </g>
    </>
  );
}

/** The mark. Ids are keyed by size so the sidebar's two copies (one hidden) never share gradients; pass uid if two
 *  same-size marks can be on screen with the first one hidden. */
export function BrandIcon({ size = 32, title, uid }: { size?: number; title?: string; uid?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <MarkShapes uid={uid ?? `am${size}`} />
    </svg>
  );
}

/** The "Arrow" wordmark. Height is the full 901-unit box; the capitals take about 77% of it. */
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
