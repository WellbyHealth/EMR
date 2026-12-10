/* eslint-disable @next/next/no-img-element */
import { brandIcon } from "@/lib/brands";

/**
 * A third-party brand's own icon from Brandfetch, shown beside its name the way iOS lists show an app icon:
 * a small continuous-corner square with a hairline edge. Renders nothing for names with no known brand.
 */
export function BrandIcon({ name, size = 20, className = "" }: { name: string | undefined | null; size?: number; className?: string }) {
  const b = brandIcon(name);
  if (!b) return null;
  const r = Math.round(size * 0.24);
  return (
    <span className={`brand-ico ${className}`} aria-hidden="true" style={{ width: size, height: size, borderRadius: r }}>
      <img src={b.src} alt="" width={size} height={size} loading="lazy" decoding="async" style={b.zoom !== 1 ? { transform: `scale(${b.zoom})` } : undefined} />
    </span>
  );
}

/** The name with its brand icon in front, kept on one line with the text. Plain text when the brand is unknown. */
export function BrandName({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  if (!brandIcon(name)) return <>{name}</>;
  return <span className={`brand-name ${className}`}><BrandIcon name={name} size={size} /><span>{name}</span></span>;
}
