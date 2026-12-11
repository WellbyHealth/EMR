// Arrow's own anatomy line art: a face (front) and a body (front and back), drawn as simple outlines in the app's
// colors so they sit quietly under the points. All shapes are original; no photos of people.
import type { ProcMapKind } from "@/lib/types";
import { MAP_SIZE } from "@/lib/procedures";

/** Draw shapes twice: once as a thick outline, then filled on top, so overlapping parts read as one silhouette. */
function Union({ children }: { children: React.ReactNode }) {
  return (
    <>
      <g className="an-out">{children}</g>
      <g className="an-fill">{children}</g>
    </>
  );
}

function Face() {
  return (
    <g>
      <Union>
        <path d="M118 322 L112 392 L208 392 L202 322 Z" />
        <path d="M60 158 C42 148 34 172 40 194 C45 214 56 226 68 224 Z" />
        <path d="M260 158 C278 148 286 172 280 194 C275 214 264 226 252 224 Z" />
        <path d="M160 38 C232 38 264 96 264 168 C264 226 250 272 222 306 C204 330 184 344 160 346 C136 344 116 330 98 306 C70 272 56 226 56 168 C56 96 88 38 160 38 Z" />
      </Union>
      <g className="an-detail">
        <path d="M30 400 C60 392 92 388 112 384 M290 400 C260 392 228 388 208 384" />
        <path d="M82 118 C98 66 222 66 238 118" className="an-faint" />
        <path d="M100 150 C114 140 134 139 148 146 M172 146 C186 139 206 140 220 150" className="an-brow" />
        <path d="M102 174 C114 164 134 164 146 174 C134 181 114 181 102 174 Z M174 174 C186 164 206 164 218 174 C206 181 186 181 174 174 Z" />
        <circle cx="124" cy="173" r="5.5" className="an-iris" /><circle cx="196" cy="173" r="5.5" className="an-iris" />
        <path d="M153 176 C151 198 142 212 144 223 C146 231 153 232 160 234 C167 232 174 231 176 223 C178 212 169 198 167 176" />
        <path d="M148 226 C151 229 155 229 157 227 M163 227 C165 229 169 229 172 226" className="an-faint" />
        <path d="M130 268 C142 259 152 257 160 262 C168 257 178 259 190 268 C176 272 144 272 130 268 Z M130 268 C144 285 176 285 190 268" />
        <path d="M140 228 C128 244 124 258 127 270 M180 228 C192 244 196 258 193 270" className="an-faint" />
        <path d="M128 300 C140 312 180 312 192 300" className="an-faint" />
        <path d="M66 176 C60 182 60 194 66 200 M254 176 C260 182 260 194 254 200" className="an-faint" />
      </g>
    </g>
  );
}

/** Body silhouette shared by the front and back views; limbs are round-capped strokes. */
function Body({ back }: { back?: boolean }) {
  const limbs: [number, number, number, number, number][] = [
    // x1, y1, x2, y2, width (viewer's left side; mirrored for the other)
    [76, 102, 58, 190, 22], [58, 190, 46, 268, 18], [92, 292, 92, 398, 34], [92, 398, 90, 488, 24],
  ];
  const mx = (x: number) => 240 - x;
  return (
    <g>
      <g className="an-out">
        {limbs.flatMap(([a, b, c, d2, w], i) => [
          <line key={`l${i}`} x1={a} y1={b} x2={c} y2={d2} style={{ strokeWidth: w + 3 }} />,
          <line key={`r${i}`} x1={mx(a)} y1={b} x2={mx(c)} y2={d2} style={{ strokeWidth: w + 3 }} />,
        ])}
        <ellipse cx="120" cy="44" rx="23" ry="27" /><rect x="108" y="64" width="24" height="26" rx="7" />
        <path d="M78 92 C92 83 148 83 162 92 C173 98 177 112 175 130 L168 200 C166 226 172 248 176 270 C178 286 174 298 166 304 L74 304 C66 298 62 286 64 270 C68 248 74 226 72 200 L65 130 C63 112 67 98 78 92 Z" />
        <ellipse cx="42" cy="288" rx="10" ry="15" /><ellipse cx="198" cy="288" rx="10" ry="15" />
        <ellipse cx="88" cy="504" rx="14" ry="8" /><ellipse cx="152" cy="504" rx="14" ry="8" />
      </g>
      <g className="an-fill-s">
        {limbs.flatMap(([a, b, c, d2, w], i) => [
          <line key={`l${i}`} x1={a} y1={b} x2={c} y2={d2} style={{ strokeWidth: w }} />,
          <line key={`r${i}`} x1={mx(a)} y1={b} x2={mx(c)} y2={d2} style={{ strokeWidth: w }} />,
        ])}
      </g>
      <g className="an-fill">
        <ellipse cx="120" cy="44" rx="23" ry="27" /><rect x="108" y="64" width="24" height="26" rx="7" />
        <path d="M78 92 C92 83 148 83 162 92 C173 98 177 112 175 130 L168 200 C166 226 172 248 176 270 C178 286 174 298 166 304 L74 304 C66 298 62 286 64 270 C68 248 74 226 72 200 L65 130 C63 112 67 98 78 92 Z" />
        <ellipse cx="42" cy="288" rx="10" ry="15" /><ellipse cx="198" cy="288" rx="10" ry="15" />
        <ellipse cx="88" cy="504" rx="14" ry="8" /><ellipse cx="152" cy="504" rx="14" ry="8" />
      </g>
      <g className="an-detail an-faint">
        {back ? (
          <>
            <path d="M120 92 L120 262" strokeDasharray="2 5" />
            <path d="M92 116 C98 132 100 150 96 164 M148 116 C142 132 140 150 144 164" />
            <path d="M120 270 L120 300 M100 300 C108 306 116 304 120 298 C124 304 132 306 140 300" />
            <path d="M84 398 C90 404 96 404 102 398 M138 398 C144 404 150 404 156 398" />
          </>
        ) : (
          <>
            <path d="M86 100 C100 106 112 104 120 100 C128 104 140 106 154 100" />
            <path d="M96 136 C104 146 116 146 120 140 C124 146 136 146 144 136" />
            <circle cx="120" cy="214" r="2" />
            <path d="M80 280 C96 292 108 300 120 302 C132 300 144 292 160 280" />
            <path d="M86 392 C90 388 96 388 100 392 M140 392 C144 388 150 388 154 392" />
          </>
        )}
      </g>
    </g>
  );
}

/** The diagram for a map. For a patient photo, the photo itself is the art. */
export function AnatomyArt({ kind, photo }: { kind: ProcMapKind; photo?: string }) {
  const [w, h] = MAP_SIZE[kind];
  if (kind === "photo") return photo ? <image href={photo} x="0" y="0" width={w} height={h} preserveAspectRatio="xMidYMid slice" /> : <rect width={w} height={h} className="an-fill" />;
  const sides = kind === "body-back" ? ["L", "R"] : ["R", "L"];
  return (
    <g>
      {kind === "face" ? <Face /> : <Body back={kind === "body-back"} />}
      <text x="10" y={h - 10} className="an-lr" aria-hidden="true">{sides[0]}</text>
      <text x={w - 10} y={h - 10} className="an-lr" textAnchor="end" aria-hidden="true">{sides[1]}</text>
    </g>
  );
}

/** Illustrated sample photos (a forehead close-up, before and after), so the demo never shows a real person. */
export function samplePhoto(name: string): string {
  const after = name.endsWith("after");
  const lines = after ? 0.07 : 0.36;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBCDB4"/><stop offset="1" stop-color="#D8AD90"/></linearGradient>
<radialGradient id="l" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="400" height="260" fill="url(#s)"/><rect width="400" height="260" fill="url(#l)"/>
<path d="M0 0 H400 V34 C330 22 270 40 200 30 C130 40 70 22 0 34 Z" fill="#6B4A36" opacity=".9"/>
<g fill="none" stroke="#8A5A44" stroke-linecap="round" stroke-opacity="${lines}" stroke-width="2.2">
<path d="M70 88 C140 74 260 74 330 88"/><path d="M60 112 C140 98 260 98 340 112"/><path d="M76 136 C150 124 250 124 324 136"/><path d="M96 158 C160 150 240 150 304 158"/>
<path d="M188 186 C186 198 186 210 190 222" stroke-width="2.6"/><path d="M212 186 C214 198 214 210 210 222" stroke-width="2.6"/></g>
<g fill="none" stroke="#5B3C2C" stroke-linecap="round" stroke-width="11"><path d="M60 206 C100 184 140 180 172 192"/><path d="M228 192 C260 180 300 184 340 206"/></g>
<path d="M40 260 C90 236 150 232 180 246 M220 246 C250 232 310 236 360 260" fill="none" stroke="#B98468" stroke-width="3" opacity=".6"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const photoSrc = (src: string) => (src.startsWith("sample:") ? samplePhoto(src.slice(7)) : src);
