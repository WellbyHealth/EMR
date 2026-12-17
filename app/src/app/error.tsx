"use client";

import { useEffect } from "react";
import Link from "next/link";
import posthog from "posthog-js";
import { EmptyState } from "@/components/ui";

/** Friendly recovery screen when a page fails, instead of the framework's default error. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);
  return (
    <div className="page">
      <div className="card">
        <EmptyState icon="alert" art="error" title="Something went wrong on this screen"
          hint="Your sample practice is safe. Try again, or go back to Today. If it keeps happening, reset the sample data under Integrations."
          action={<div className="row wrap" style={{ justifyContent: "center" }}><button className="btn cta" onClick={reset}>Try again</button><Link className="btn" href="/">Go to Today</Link></div>} />
      </div>
    </div>
  );
}
