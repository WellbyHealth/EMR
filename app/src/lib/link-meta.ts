import type { Metadata } from "next";
import { decodeRef, type LinkKind } from "./links";
import { SPECIALTIES } from "./specialties";

const COPY: Record<LinkKind, { title: string; sub: string; cta: string }> = {
  p: { title: "Your patient app", sub: "Book visits, finish check-in, message the care team and pay, all from your phone.", cta: "Open" },
  book: { title: "Book your visit", sub: "See open times and pick the one that works. It takes under a minute.", cta: "Pick a time" },
  pay: { title: "Pay your balance", sub: "Pay securely by card and get a receipt right away.", cta: "Pay now" },
  intake: { title: "Check in before your visit", sub: "Confirm your reason for visit, medications and consent so you skip the clipboard.", cta: "Start check-in" },
  msg: { title: "Message your care team", sub: "Send a question and get a reply by text or in the app.", cta: "Open messages" },
};

export function linkCopy(kind: LinkKind, ref?: string) {
  const { specialty } = decodeRef(ref);
  const practice = specialty ? SPECIALTIES[specialty].practice : null;
  const c = COPY[kind];
  const sub = specialty === "veterinary" ? c.sub.replace("care team", "vet team").replace("medications", "your pet's medications") : c.sub;
  return { ...c, sub, practice };
}

export function linkMetadata(kind: LinkKind, ref?: string): Metadata {
  const c = linkCopy(kind, ref);
  const title = c.practice ? `${c.title} · ${c.practice}` : c.title;
  return {
    title: { absolute: title },
    description: c.sub,
    openGraph: { title, description: c.sub, type: "website", siteName: c.practice ?? "ARIYA" },
    twitter: { card: "summary_large_image", title, description: c.sub },
  };
}
