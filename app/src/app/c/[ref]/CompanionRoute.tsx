"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { decodeRef } from "@/lib/links";
import { uid } from "@/lib/format";
import { companionPath, findCall, startCall } from "@/lib/companion";
import { CallCompanion } from "@/components/CallCompanion";

/** /c/<id>.<practice>: the page Anna texts mid-call. Opened on a phone that has never seen this demo, it starts a
 *  sample new-patient booking so the link always lands somewhere real. */
export function CompanionRoute({ refId }: { refId: string }) {
  const { data, update, specialty, setSpecialty } = useStore();
  const { id, specialty: want } = decodeRef(refId);
  const [cid, setCid] = useState<string | null>(null);

  useEffect(() => { if (want && want !== specialty) setSpecialty(want); }, [want, specialty, setSpecialty]);
  useEffect(() => {
    if (want && want !== specialty) return;
    if (findCall(data, id)) { setCid(id); return; }
    if (cid && findCall(data, cid)) return;
    const nid = uid("cl");
    update((d) => { startCall(d, "book", nid); });
    setCid(nid);
    window.history.replaceState(null, "", companionPath(nid, specialty));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, specialty, want]);

  return <div className="cc-page">{cid ? <CallCompanion id={cid} /> : null}</div>;
}
