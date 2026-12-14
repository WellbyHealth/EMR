// Anatomy maps for procedure charting: a face (front, with the expression muscles shown softly), a body (front
// and back), both feet (top and sole, for podiatry), both eyes and lids (eye care) and a dog and a cat from each side (veterinary), generated for Arrow in FLORA as medical illustrations of no one in particular. Points are drawn over them.
import type { ProcMapKind } from "@/lib/types";
import { MAP_SIZE } from "@/lib/procedures";

const ART: Partial<Record<ProcMapKind, string>> = { face: "/anatomy/face.webp", "body-front": "/anatomy/body-front.webp", "body-back": "/anatomy/body-back.webp", "feet-dorsal": "/anatomy/feet-dorsal.webp", "feet-plantar": "/anatomy/feet-plantar.webp",
  eyes: "/anatomy/eyes.webp", "dog-left": "/anatomy/dog-left.webp", "dog-right": "/anatomy/dog-right.webp", "cat-left": "/anatomy/cat-left.webp", "cat-right": "/anatomy/cat-right.webp",
};

/** The diagram for a map. For a patient photo, the photo itself is the art. */
export function AnatomyArt({ kind, photo }: { kind: ProcMapKind; photo?: string }) {
  const [w, h] = MAP_SIZE[kind];
  if (kind === "photo") return photo ? <image href={photo} x="0" y="0" width={w} height={h} preserveAspectRatio="xMidYMid slice" /> : <rect width={w} height={h} className="an-blank" />;
  // On a front view the patient's right is on the viewer's left; on a back view it's on the viewer's right. The feet
  // are drawn as the clinician faces them, top from above and soles from the foot of the table, right foot on the left.
  const sides = kind === "body-back" ? ["L", "R"] : ["R", "L"];
  // A side view of an animal shows one side, named in the map's tab, so it has no L and R marks.
  if (/^(dog|cat)-/.test(kind)) return <image href={ART[kind]} x="0" y="0" width={w} height={h} preserveAspectRatio="none" />;
  return (
    <g>
      <image href={ART[kind]} x="0" y="0" width={w} height={h} preserveAspectRatio="none" />
      <text x="12" y={h - 12} className="an-lr" aria-hidden="true">{sides[0]}</text>
      <text x={w - 12} y={h - 12} className="an-lr" textAnchor="end" aria-hidden="true">{sides[1]}</text>
    </g>
  );
}

/** Sample before and after photos are generated images of a fictional patient, kept in /public/anatomy. */
export const photoSrc = (src: string) => (src.startsWith("sample:") ? `/anatomy/${src.slice(7)}.webp` : src);
