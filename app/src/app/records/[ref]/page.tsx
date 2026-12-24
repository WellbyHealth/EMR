import type { Metadata } from "next";
import { RecordsView } from "@/components/RecordsView";

// The link preview names nobody and says nothing about care.
export const metadata: Metadata = {
  title: { absolute: "Your records" },
  description: "Open the copy of your records you asked for.",
  referrer: "no-referrer",
};

export default async function Page({ params }: { params: Promise<{ ref: string }> }) {
  return <RecordsView refId={(await params).ref} />;
}
