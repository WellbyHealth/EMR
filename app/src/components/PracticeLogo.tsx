/* eslint-disable @next/next/no-img-element */
// The sample practice's own logo (Dec 9). The files are drawn in website-src/practices.py, which writes them to
// public/practices/<slug>.svg on every site build. Decorative: the practice name always sits next to it.
export const practiceSlug = (name: string) => name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function PracticeLogo({ name, size = 32, className = "" }: { name: string; size?: number; className?: string }) {
  return <img className={`pr-logo ${className}`.trim()} src={`/practices/${practiceSlug(name)}.svg`} alt="" width={size} height={size} style={{ width: size, height: size }} />;
}
