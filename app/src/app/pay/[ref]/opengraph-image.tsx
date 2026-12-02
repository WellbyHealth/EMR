import { linkCopy } from "@/lib/link-meta";
import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Pay your balance";

export default async function Image({ params }: { params: Promise<{ ref: string }> }) {
  const c = linkCopy("pay", (await params).ref);
  return ogImage({ eyebrow: c.practice ?? "Patient app", title: c.title, sub: c.sub, cta: c.cta });
}
