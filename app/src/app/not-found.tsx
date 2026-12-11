import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="page">
      <div className="card">
        <EmptyState icon="search" art="search" title="We couldn't find that page"
          hint="The link may be old, or the record belongs to another practice type in this demo."
          action={<div className="row wrap" style={{ justifyContent: "center" }}><Link className="btn cta" href="/">Go to Today</Link><Link className="btn" href="/patients">Patients</Link></div>} />
      </div>
    </div>
  );
}
