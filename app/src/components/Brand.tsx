// ARIYA brand marks: a pastel (sky, lavender, pink) rounded-square icon with a dark ink single-storey "a",
// and the lowercase "ariya" wordmark. Vectors from the brand kit (ariya-site/brand, source website-src/brand.py).
// No hooks here, so these render in server components and in share-card images too.

export const A_PATH = "M520 21C658 21 773 -39 839 -159H842V0H1089V-1056H842V-909H838C773 -1021 655 -1077 518 -1077C247 -1077 63 -854 63 -529C63 -200 244 21 520 21ZM579 -190C423 -190 318 -310 318 -529C318 -747 423 -868 579 -868C744 -868 852 -734 852 -529C852 -323 744 -190 579 -190Z";
export const WORD_PATH = A_PATH + "M1303 0H1555V-598C1555 -763 1648 -846 1768 -846C1818 -846 1868 -841 1887 -838V-1062C1867 -1064 1839 -1066 1805 -1066C1669 -1066 1588 -1002 1549 -881H1546V-1056H1303ZM2022 0H2274V-1056H2022ZM2148 -1213C2234 -1213 2299 -1275 2299 -1357C2299 -1438 2234 -1500 2148 -1500C2062 -1500 1997 -1438 1997 -1357C1997 -1275 2062 -1213 2148 -1213ZM2507 418H2672C2825 418 2929 339 2992 174L3464 -1056H3200L3007 -506C2980 -428 2955 -350 2931 -272C2907 -350 2881 -428 2855 -506L2661 -1056H2394L2801 -6L2762 96C2732 179 2700 213 2632 213H2507ZM3992 21C4130 21 4245 -39 4311 -159H4314V0H4561V-1056H4314V-909H4310C4245 -1021 4127 -1077 3990 -1077C3719 -1077 3535 -854 3535 -529C3535 -200 3716 21 3992 21ZM4051 -190C3895 -190 3790 -310 3790 -529C3790 -747 3895 -868 4051 -868C4216 -868 4324 -734 4324 -529C4324 -323 4216 -190 4051 -190Z";
export const BRAND = { ink: "#1C2340", cream: "#EDF2FB", paper: "#F6F8FC", sky: "#9DB8FF", lavender: "#C9B6F5", pink: "#FFB8D2" };
/** Same blend as a CSS background, for places that can't use SVG gradients. */
export const BRAND_GRADIENT = `linear-gradient(135deg, ${BRAND.sky} 0%, ${BRAND.lavender} 55%, ${BRAND.pink} 100%)`;

export function BrandIcon({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="ariya-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BRAND.sky} /><stop offset=".55" stopColor={BRAND.lavender} /><stop offset="1" stopColor={BRAND.pink} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#ariya-tile)" />
      <path fill={BRAND.ink} transform="translate(14.89 47.69) scale(0.02971)" d={A_PATH} />
    </svg>
  );
}

/** The lowercase "ariya" wordmark. Height is the full glyph box (descender included). */
export function Wordmark({ height = 24, color = BRAND.ink }: { height?: number; color?: string }) {
  return (
    <svg height={height} width={(height * 4498) / 1918} viewBox="63 -1500 4498 1918" aria-hidden="true">
      <path fill={color} d={WORD_PATH} />
    </svg>
  );
}

/** Icon + wordmark lockup, proportioned like the site (34px icon next to a 27px-tall wordmark). */
export function BrandLogo({ size = 30, color }: { size?: number; color?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.26) }} aria-label="ariya" role="img">
      <BrandIcon size={size} />
      <Wordmark height={Math.round(size * 0.79)} color={color} />
    </span>
  );
}
