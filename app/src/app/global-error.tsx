"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import NextError from "next/error";

/** Catches errors in the root layout, where the route-level error.tsx cannot. */
export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);
  return (
    <html>
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
