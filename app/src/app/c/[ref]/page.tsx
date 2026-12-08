import type { Metadata } from "next";
import { decodeRef } from "@/lib/links";
import { SPECIALTIES } from "@/lib/specialties";
import { CompanionRoute } from "./CompanionRoute";

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { specialty } = decodeRef((await params).ref);
  const practice = specialty ? SPECIALTIES[specialty].practice : "Your practice";
  const title = `${practice} · Follow along on your call`;
  const description = "A secure link from Anna, your practice's assistant. Check coverage, pick a time and book while you talk.";
  return { title: { absolute: title }, description, robots: { index: false, follow: false }, openGraph: { title, description, type: "website", siteName: practice }, twitter: { card: "summary", title, description } };
}

export default async function Page({ params }: Props) {
  const { ref } = await params;
  return <CompanionRoute refId={ref} />;
}
