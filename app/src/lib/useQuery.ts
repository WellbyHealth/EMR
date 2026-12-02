"use client";

import { useEffect, useState } from "react";

/** Reads a query param after mount (avoids Suspense boundaries for client-only pages). */
export function useQuery(key: string): string | null {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    setV(new URLSearchParams(window.location.search).get(key));
  }, [key]);
  return v;
}
