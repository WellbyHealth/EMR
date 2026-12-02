import { linkMetadata } from "@/lib/link-meta";

export const metadata = linkMetadata("p");

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
