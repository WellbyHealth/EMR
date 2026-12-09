/* eslint-disable @next/next/no-img-element */
// The sample practice's own logo (Dec 9): FLORA-generated marks kept in website-src/practice_art, which the site
// build copies to public/practices/<slug>.webp (the drawn .svg stays beside it as the fallback). Decorative: the practice name always sits next to it.
export const practiceSlug = (name: string) => name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function PracticeLogo({ name, size = 32, className = "" }: { name: string; size?: number; className?: string }) {
  return <img className={`pr-logo ${className}`.trim()} src={`/practices/${practiceSlug(name)}.webp`} alt="" width={size} height={size} style={{ width: size, height: size }} />;
}
