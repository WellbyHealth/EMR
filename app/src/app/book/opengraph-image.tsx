import { linkCopy } from "@/lib/link-meta";
import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Book a visit";

export default function Image() {
  const c = linkCopy("book");
  return ogImage({ eyebrow: "Patient app", title: c.title, sub: c.sub, cta: c.cta });
}
