"""Painted-valley scene for the calm design: one lit house under one roof, at first light.
Original SVG artwork drawn in code. Brushy edges come from a turbulence displacement,
paper grain from a fractal-noise overlay. Used behind the hero devices and the closing CTA."""
import random


def _grass(r, n, y0, y1, w=1600):
    out = []
    for _ in range(n):
        x = r.uniform(-10, w + 10)
        y = r.uniform(y0, y1)
        h = r.uniform(6, 18) * (0.6 + (y - y0) / max(1, y1 - y0))
        lean = r.uniform(-9, 9)
        out.append(f"M{x:.0f} {y:.0f}q{lean / 2:.1f} {-h / 2:.1f} {lean:.1f} {-h:.1f}")
    return "".join(out)


PAL = {
    "dawn": ("#ffffff", "#eef3fb", "#f6e6d6", "#f4cfae", "#fff6e4", "#ffe9c9"),
    "day":  ("#caf1fe", "#d9f4fd", "#eef6f0", "#f6efdf", "#ffffff", "#fff8e6"),
    "dusk": ("#e9e4f6", "#f3dfe3", "#f6cdb6", "#f2b48e", "#ffe4c4", "#ffcf9e"),
}

def valley(uid="v", house=True, h=700, mood="dawn"):
    """Return an inline SVG string. uid keeps gradient and filter ids unique per page."""
    r = random.Random(uid)
    p = PAL[mood]
    g1 = _grass(r, 260, 560, 700)
    g2 = _grass(r, 160, 610, 700)
    house_svg = ""
    if house:
        house_svg = f'''<g transform="translate(372 452)">
<ellipse cx="34" cy="44" rx="74" ry="9" fill="#3f4c35" opacity=".35"/>
<rect x="0" y="16" width="68" height="30" fill="#efe3cf"/><rect x="0" y="16" width="68" height="30" fill="url(#{uid}w)"/>
<path d="M-8 18 L34 -10 L76 18 Z" fill="#46506b"/><path d="M34 -10 L76 18 L70 18 L34 -4 Z" fill="#5d6886"/>
<rect x="46" y="-6" width="7" height="12" fill="#46506b"/>
<rect x="9" y="25" width="12" height="11" fill="#ffd391"/><rect x="40" y="27" width="10" height="19" fill="#8a6a4a"/>
<circle cx="15" cy="30" r="22" fill="url(#{uid}lit)"/>
</g>
<g fill="#4d5c3f" opacity=".9"><path d="M312 498c4-26 9-44 13-44s9 18 13 44z"/><path d="M462 500c3-20 7-34 10-34s7 14 10 34z"/><path d="M482 502c3-15 6-26 8-26s5 11 8 26z"/></g>'''
    return f'''<svg viewBox="0 0 1600 {h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="{uid}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p[0]}"/><stop offset=".38" stop-color="{p[1]}"/><stop offset=".6" stop-color="{p[2]}"/><stop offset=".72" stop-color="{p[3]}"/></linearGradient>
<radialGradient id="{uid}sun" cx="1150" cy="430" r="340" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{p[4]}"/><stop offset=".25" stop-color="{p[5]}" stop-opacity=".85"/><stop offset="1" stop-color="{p[5]}" stop-opacity="0"/></radialGradient>
<linearGradient id="{uid}m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8c2d8"/><stop offset="1" stop-color="#d9c9c0"/></linearGradient>
<linearGradient id="{uid}m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f8eae"/><stop offset="1" stop-color="#a3a2ae"/></linearGradient>
<linearGradient id="{uid}h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6ad8a"/><stop offset="1" stop-color="#7b8763"/></linearGradient>
<linearGradient id="{uid}h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7f56"/><stop offset="1" stop-color="#46553a"/></linearGradient>
<linearGradient id="{uid}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#b79f86" stop-opacity=".45"/></linearGradient>
<linearGradient id="{uid}mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff7ee" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="{uid}lit"><stop offset="0" stop-color="#ffd391" stop-opacity=".55"/><stop offset="1" stop-color="#ffd391" stop-opacity="0"/></radialGradient>
<filter id="{uid}b" color-interpolation-filters="sRGB" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".006 .018" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
<filter id="{uid}g"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .17  0 0 0 0 .12  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
</defs>
<rect width="1600" height="{h}" fill="url(#{uid}s)"/>
<rect width="1600" height="{h}" fill="url(#{uid}sun)"/>
<g filter="url(#{uid}b)">
<path d="M-20 430 L90 372 L170 398 L262 330 L360 392 L452 356 L560 404 L700 344 L812 396 L930 360 L1040 404 L1180 352 L1290 396 L1400 340 L1520 392 L1640 370 V520 H-20Z" fill="url(#{uid}m1)" opacity=".85"/>
<path d="M-20 470 Q120 418 250 446 T520 432 T820 452 T1120 428 T1400 448 T1640 430 V560 H-20Z" fill="url(#{uid}m2)" opacity=".7"/>
<rect x="0" y="410" width="1600" height="90" fill="url(#{uid}mist)"/>
<path d="M-20 506 Q180 462 400 490 Q560 510 760 486 Q980 458 1200 492 Q1420 520 1640 482 V640 H-20Z" fill="url(#{uid}h1)"/>
<path d="M-20 586 Q260 544 560 572 Q860 598 1140 560 Q1400 528 1640 566 V{h + 40} H-20Z" fill="url(#{uid}h2)"/>
</g>
<path d="M980 520 Q1060 512 1180 522 Q1100 530 980 520Z" fill="#c9d2df" opacity=".7"/>
{house_svg}
<path d="{g1}" stroke="#3c4a31" stroke-width="1.4" fill="none" opacity=".28" stroke-linecap="round"/>
<path d="{g2}" stroke="#8f9b6c" stroke-width="1.2" fill="none" opacity=".32" stroke-linecap="round"/>
<rect width="1600" height="{h}" filter="url(#{uid}g)" fill="#000"/>
</svg>'''
