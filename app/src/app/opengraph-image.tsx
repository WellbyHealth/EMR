import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "ARIYA: your whole practice, under one roof";

export default function Image() {
  return ogImage({ eyebrow: "For practices", title: "Your whole practice, under one roof", sub: "Charting with an AI scribe, scheduling, inbox, billing, payments and growth in one app.", cta: "See the prototype" });
}
