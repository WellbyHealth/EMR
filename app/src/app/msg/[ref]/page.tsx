import { LinkLanding } from "@/components/LinkLanding";
import { linkCopy, linkMetadata } from "@/lib/link-meta";

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props) {
  return linkMetadata("msg", (await params).ref);
}

export default async function Page({ params }: Props) {
  const { ref } = await params;
  return <LinkLanding kind="msg" refId={ref} title={linkCopy("msg", ref).title} />;
}
