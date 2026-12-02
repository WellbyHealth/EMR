import { LinkLanding } from "@/components/LinkLanding";
import { linkMetadata } from "@/lib/link-meta";

export const metadata = linkMetadata("book");

export default function Page() {
  return <LinkLanding kind="book" title="Book your visit" />;
}
