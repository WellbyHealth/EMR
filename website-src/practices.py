"""Logos for the sample practices (Dec 9, Yaniv: "give logos to things like Maple Family Health").

Every practice name the site uses in sample screens gets one mark: a rounded tile in the practice's own colour with a
simple white glyph for its specialty, drawn on a 24-point grid like an SF Symbol (2pt strokes, round caps). The same
set lives in Figma ("Arrow · Sample practice logos"). The practices are fictional, so the marks only need to look real,
distinct and calm. Arrow's own mark stays the brand: these sit inside product screens, never in the site chrome.

Dec 9 (later): the marks are now FLORA-generated app-icon-style logos (FLORA project "Arrow · Sample practice logos",
Gemini Nano Banana 3), one per practice in the same colour and idea as the drawn glyph below, so the set stays
consistent. practice_art/<slug>.webp holds each one at 192 px with the 22.5% corner baked in; build.py copies them to
/img/practices/<slug>.webp and app/public/practices. The drawn SVGs are still written as the fallback for any name
without art. mark() returns the <img> for a name.
"""
import os
import re
import shutil

# name: (colour, glyph). Glyph is SVG inside a 24x24 box; "F" stands for the glyph colour (white, or gold for Atelier).
P = {
    "Maple Family Health": ("#C8432B", '<path fill="F" stroke="F" stroke-width="1" d="M12 2.2l1.6 3.4 2.5-1-.7 4.1 3.7-1.3-1 2.7 2.6 1.3-4 3 .8 2.5-4.5-.9v5.2h-2v-5.2l-4.5.9.8-2.5-4-3 2.6-1.3-1-2.7 3.7 1.3-.7-4.1 2.5 1z"/>'),
    "Harbor Dental": ("#1B8A8F", '<path d="M7.6 3.6C5.3 3.6 4 5.4 4 7.8c0 2.3 1 3.8 1.6 6.3.6 2.6 1 6.3 2.6 6.3 1.5 0 1.6-3.5 2.1-5.2.4-1.2 1-1.6 1.7-1.6s1.3.4 1.7 1.6c.5 1.7.6 5.2 2.1 5.2 1.6 0 2-3.7 2.6-6.3.6-2.5 1.6-4 1.6-6.3 0-2.4-1.3-4.2-3.6-4.2-1.9 0-2.6 1-4.4 1s-2.5-1-4.4-1z"/><path d="M8.4 9.6c1.2-.9 2.4-.9 3.6 0s2.4.9 3.6 0"/>'),
    "Clearview Dermatology": ("#E0785A", '<path d="M6 16.5a6 6 0 0 1 12 0M3 16.5h18M7 20h10M12 5v2.6M5.6 8.4l1.8 1.8M18.4 8.4l-1.8 1.8"/>'),
    "Bayview Orthodontics": ("#2F6FB3", '<path d="M4 9.5q8 9 16 0"/><path d="M4.5 13.4h15"/><rect x="7.4" y="11.9" width="3" height="3" rx=".8"/><rect x="13.6" y="11.9" width="3" height="3" rx=".8"/>'),
    "Summit Orthopedics": ("#3F5F8C", '<path d="M2.5 19.5l6.5-11.5 3.6 5.8 2.4-3.4 6.5 9.1z"/><path d="M6.8 11.8l1.6 1.2 1.6-1.2"/>'),
    "Summit Endocrinology": ("#C9922E", '<circle cx="16.5" cy="6.5" r="2.4" fill="F" stroke="none"/><path d="M2.5 19.5l7-10.5 4 5.6 2-2.6 6 7.5z"/>'),
    "Juniper Health": ("#6E8B3D", '<path d="M10.6 21.6C10 15 10.4 8.5 12.8 2.8"/><path d="M10.3 18.0l-2.82 -2.54M10.3 18.0l2.82 -2.54M10.4 14.6l-2.82 -2.54M10.4 14.6l2.82 -2.54M10.8 11.2l-2.60 -2.34M10.8 11.2l2.60 -2.34M11.4 7.9l-2.23 -2.01M11.4 7.9l2.23 -2.01M12.2 4.9l-1.71 -1.54M12.2 4.9l1.71 -1.54"/><path d="M10.4 19.6c1.6-.2 3-.9 4.2-2"/><g fill="F" stroke="none"><circle cx="16.2" cy="16.2" r="1.9"/><circle cx="18.6" cy="19.2" r="1.7"/><circle cx="15" cy="20" r="1.5"/></g>'),
    "Root Integrative Health": ("#8A6B3F", '<circle cx="12" cy="12" r="8.6"/><path d="M12 6.5v11M12 12.5l-3.2 3.2M12 12.5l3.2 3.2M12 9.5L9.8 7.6M12 9.5l2.2-1.9"/>'),
    "Lakeside Surgery Center": ("#2D4E7E", '<path d="M12 3.5v8M8 7.5h8M3 15.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0M5 19.5c1.2-.9 2.3-.9 3.5 0s2.3.9 3.5 0 2.3-.9 3.5 0 2.3.9 3.5 0"/>'),
    "Lakeside Internal Medicine": ("#2F7FBF", '<path d="M7 11.5a5 5 0 0 1 10 0M3 11.5h18M4 15.5c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0M7 19.5c1-.8 2-.8 3 0s2 .8 3 0 2-.8 3 0"/>'),
    "Elm Street Family Medicine": ("#2E7D4F", '<path d="M7.2 14.5a4 4 0 0 1-1.3-7.6A5.6 5.6 0 0 1 12 3a5.6 5.6 0 0 1 6.1 3.9 4 4 0 0 1-1.3 7.6zM12 21v-8M12 15l-2.8-2.3M12 16.5l2.8-2.3M8 21h8"/>'),
    "Willow Women's Health": ("#A55A7A", '<path d="M3.5 8.2c3.4-4.6 13.6-4.6 17 0M7 5.6c-1 3.6-.8 8 .6 12.6M10.5 4.6c-.6 4.2-.4 9.2.6 14.6M14 4.7c.3 4.3.1 8.7-.8 13M17.4 6c.8 3.4.6 7.1-.4 10.4"/>'),
    "Vital Hormone Clinic": ("#E07A2E", '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><path d="M7 12h2.4l1.4-2.8 2.2 5.6 1.4-2.8H17"/>'),
    "Stride Podiatry": ("#4B54B5", '<path fill="F" stroke="none" d="M10 21.5c-2.4 0-3.7-2-3.6-4.5.1-3 1.6-4.6 1.8-7.2.2-2.4 1.5-3.8 3.4-3.8 2.5 0 3.7 1.9 3.4 4.6-.3 2.5-1.5 3.6-1.6 5.8-.1 3-1 5.1-3.4 5.1z"/><circle cx="10.4" cy="3.3" r="1.7" fill="F" stroke="none"/><circle cx="13.7" cy="3.6" r="1.25" fill="F" stroke="none"/><circle cx="16" cy="5" r="1.1" fill="F" stroke="none"/><circle cx="17.4" cy="7.1" r="1" fill="F" stroke="none"/>'),
    "Riverside Kidney Care": ("#2A93B8", '<path d="M15.4 4c2.9 0 4.9 2.9 4.9 7.6S17.9 20 15 20c-2.2 0-3.1-1.5-3.1-3.2 0-1.6 1.3-2.5 1.3-4.7s-1.3-3.1-1.3-4.7C11.9 5.6 13 4 15.4 4zM6.5 4c2.4 1.5 2.4 4 0 5.5s-2.4 4 0 5.5 2.4 3.5 0 5"/>'),
    "Ridgeline Pain Center": ("#7B4D8F", '<path opacity=".55" d="M4 11.5l3.5-4 3 3 3.5-5 6 6"/><path d="M2.5 18l5-5 3.5 3 4.5-6 6 8"/>'),
    "Restwell Sleep Center": ("#3B3F8F", '<path fill="F" stroke="none" d="M14 3.2a8.8 8.8 0 1 0 6.8 13.9A7.3 7.3 0 0 1 14 3.2z"/><path fill="F" stroke="none" d="M18.2 5.2l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>'),
    "Quickstop Urgent Care": ("#D23B3B", '<path fill="F" stroke="F" stroke-width="1" d="M12 4.5h3.8v4.7h4.7V13h-4.7v4.7H12V13H7.3V9.2H12z"/><path d="M2.5 9.5h2.5M2 12.8h3.5M3.5 16h5"/>'),
    "Little Oaks Pediatrics": ("#C77A2E", '<path fill="F" stroke="F" d="M5.5 10.2c0-3.3 2.9-5.6 6.5-5.6s6.5 2.3 6.5 5.6z"/><path d="M12 4.6c0-1.1.6-2 1.7-2.3M7 10.2c.2 5.2 2.5 9 5 10.3 2.5-1.3 4.8-5.1 5-10.3"/>'),
    "Hope Fertility Center": ("#D16C8C", '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.4" fill="F" stroke="none"/><circle cx="17.6" cy="6.4" r="1.1" fill="F" stroke="none"/>'),
    "Harborview Cardiology": ("#B8323F", '<path d="M12 20s-7.8-4.6-7.8-10.3A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7.8 2.7C19.8 15.4 12 20 12 20z"/><path d="M7.4 12.4h2.2l1.2-2 1.8 4 1.2-2h2.8"/>'),
    "Coastal ENT and Audiology": ("#178C7A", '<path d="M9 9.5a5 5 0 0 1 10 0c0 3-2.5 3.8-2.5 6.5a3 3 0 0 1-5.6 1.5"/><path d="M12 9.8a2 2 0 0 1 4 0c0 1.3-1.3 1.7-1.3 2.8M5.6 7.5c-1.3 2.4-1.3 5 0 7.5M3 5.5c-2 3.6-2 7.9 0 11.5"/>'),
    "Clearsight Eye Center": ("#2F6FD6", '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="1.2" fill="F" stroke="none"/>'),
    "Crestline Spine & Orthopedics": ("#2F5D8A", '<rect x="9.6" y="2.8" width="4.8" height="3.4" rx="1.2"/><rect x="9.2" y="7.6" width="5.6" height="3.6" rx="1.2"/><rect x="8.8" y="12.6" width="6.4" height="3.8" rx="1.2"/><rect x="8.4" y="17.8" width="7.2" height="3.4" rx="1.2"/><path d="M5 6.5c1.2.4 2.4.6 3.6.4M19 6.5c-1.2.4-2.4.6-3.6.4"/>'),
    "Riverbend Orthopedic Surgery Center": ("#2F6F8F", '<path d="M10 2.5v6.2c-1.6.4-2.6 1.4-2.6 2.6 0 1.3 1.4 2 2.6 1.4.8.6 2.4.6 3.2 0 1.2.6 2.6-.1 2.6-1.4 0-1.2-1-2.2-2.6-2.6V2.5"/><path d="M7.6 15.8h8.8M10.2 15.8v5.7M13.8 15.8v5.7"/>'),
    "Riverbend Eye Surgery Center": ("#2C7DA0", '<path d="M3 13c2.5-4.2 5.5-6.3 9-6.3s6.5 2.1 9 6.3"/><circle cx="12" cy="12.6" r="3" fill="F" stroke="none"/><path d="M3 18c3-2 6-2 9 0s6 2 9 0"/>'),
    "Clearpath Behavioral Health": ("#5E8C7A", '<path d="M8 21c0-4.2 8-4 8-8.2 0-3.6-6-3.4-6-6.8 0-1.4.9-2.4 2-2.9"/><circle cx="14.2" cy="3" r="1.2" fill="F" stroke="none"/>'),
    "Northside Counseling": ("#5677A6", '<circle cx="9" cy="12" r="5.3"/><circle cx="15" cy="12" r="5.3"/>'),
    "Cedar Family Practice": ("#24633F", '<path fill="F" stroke="F" stroke-width="1" d="M12 2.8l4.6 5.6h-2.7l4.3 5.3h-3l3.8 5.3H5l3.8-5.3h-3l4.3-5.3H7.4z"/><path d="M12 19v2.6"/>'),
    "Silver Pine Geriatrics": ("#667A8F", '<path d="M12 3v18M12 7.5L8.5 5M12 7.5L15.5 5M12 11.5L7.5 8.5M12 11.5l4.5-3M12 15.5l-5.5-3.5M12 15.5l5.5-3.5"/>'),
    "Bloomfield Allergy": ("#B2569E", '<circle cx="12" cy="6.8" r="3"/><circle cx="16.9" cy="10.4" r="3"/><circle cx="15" cy="16.2" r="3"/><circle cx="9" cy="16.2" r="3"/><circle cx="7.1" cy="10.4" r="3"/><circle cx="12" cy="11.6" r="1.6" fill="F" stroke="none"/>'),
    "Balance Weight Clinic": ("#B0874F", '<ellipse cx="12" cy="18.3" rx="6.5" ry="2.4" fill="F" stroke="none"/><ellipse cx="12" cy="12.9" rx="4.8" ry="2.1" fill="F" stroke="none"/><ellipse cx="12" cy="8.2" rx="3.2" ry="1.8" fill="F" stroke="none"/><circle cx="12" cy="4.4" r="1.3" fill="F" stroke="none"/>'),
    "Align Chiropractic": ("#5A4FCF", '<g fill="F" stroke="none"><rect x="9" y="2.5" width="6" height="2.8" rx="1.4"/><rect x="9.6" y="6.6" width="6" height="2.8" rx="1.4"/><rect x="9.8" y="10.7" width="6" height="2.8" rx="1.4"/><rect x="9.3" y="14.8" width="6" height="2.8" rx="1.4"/><rect x="8.5" y="18.9" width="6" height="2.8" rx="1.4"/></g>'),
    "Atelier Plastic Surgery": ("#1E1D22", '<path d="M6.5 20L12 4l5.5 16M8.6 14h6.8" stroke-width="1.4"/><path fill="F" stroke="none" d="M18.5 3.5l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/>', "#E3C27E"),
    "Bayview GI": ("#1F8A9E", '<path fill="F" stroke="F" stroke-width="1" d="M12.5 3.5v10.5h6.3z"/><path fill="F" stroke="none" d="M11 4.8v9.2H6.2z"/><path d="M5.5 16.4h13l-1.8 2.3H7.3zM3 21c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0"/>'),
    "Bright Voices Speech": ("#E0A21E", '<path d="M5 4.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5v-3.5H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><path d="M9 9.2v2.6M12 7.8v5.4M15 9.2v2.6"/>'),
    "Clearbreath Pulmonary": ("#3A8FD0", '<path d="M12 3v8.5M12 11.5l-2.3 2.2M12 11.5l2.3 2.2M9.4 7.4C6.4 8 4 12 4 17c0 2 1 3 2.5 3 2 0 3.4-1 3.4-3.5zM14.6 7.4C17.6 8 20 12 20 17c0 2-1 3-2.5 3-2 0-3.4-1-3.4-3.5z"/>'),
    "Drip Lab": ("#1E7BE0", '<path d="M12 3s-6 6.8-6 11a6 6 0 0 0 12 0c0-4.2-6-11-6-11z"/><path d="M9.3 14.3a2.7 2.7 0 0 0 2.7 2.7"/>'),
    "Fernwood Naturopathic": ("#3E7D4A", '<path d="M7.5 21C9 15 12.5 8.5 18 3.5"/><path d="M9 16.6l-3.6-1M9 16.6l2.6 2.4M10.6 13.2l-3.4-1.4M10.6 13.2l3.2 1.9M12.5 10l-2.9-1.7M12.5 10l3.4 1.2M14.7 7.1l-2.2-2M14.7 7.1l3.3.5"/>'),
    "Harbor Urology": ("#244E82", '<circle cx="12" cy="5" r="2"/><path d="M12 7v13M8 10.5h8M4.8 14c0 3.6 3.2 6 7.2 6s7.2-2.4 7.2-6"/>'),
    "Jade Acupuncture": ("#2E9C7E", '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.8"/><path d="M20.5 3.5L14 10"/>'),
    "Keystone Rheumatology": ("#A6513A", '<path fill="F" stroke="F" d="M8.5 3.5h7l-1.3 7.5h-4.4z"/><path d="M3.5 20.5V17a9 9 0 0 1 4-7.4M20.5 20.5V17a9 9 0 0 0-4-7.4"/>'),
    "Lumen Aesthetics": ("#B88A5A", '<path fill="F" stroke="none" d="M11 3c.7 5 2.6 6.9 7.6 7.6-5 .7-6.9 2.6-7.6 7.6-.7-5-2.6-6.9-7.6-7.6 5-.7 6.9-2.6 7.6-7.6z"/><path fill="F" stroke="none" d="M18 15.5c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9z"/>'),
    "Meridian Oncology": ("#6A4AA8", '<circle cx="12" cy="12" r="8.6"/><ellipse cx="12" cy="12" rx="3.8" ry="8.6"/><path d="M3.4 12h17.2"/>'),
    "Northline DPC": ("#22426E", '<path fill="F" stroke="none" d="M12 2.5l2.3 7.2L21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3z"/><circle cx="12" cy="12" r="1.4" fill="#22426E" stroke="none"/>'),
    "Northside PT": ("#E06A2C", '<circle cx="14.6" cy="4.4" r="1.9" fill="F" stroke="none"/><path d="M8 10.5l3.8-2.6 3 2.2 3 .7M11.8 7.9l-1.6 5.5 3.4 2.4-1.2 5M10.2 13.4l-1.7 3.2-3.5 1"/>'),
    "Nourish Nutrition": ("#4C9A3C", '<path d="M12 7.6c-1.6-1-5.6-1.4-6.6 2.6-1 4 1.6 10 4.1 10 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c2.5 0 5.1-6 4.1-10-1-4-5-3.6-6.6-2.6z"/><path fill="F" stroke="F" stroke-width="1" d="M12 7.4c0-2.1 1.1-3.8 3.6-4.2-.2 2.4-1.6 3.8-3.6 4.2z"/>'),
    "Riverbend Neurology": ("#7547B8", '<circle cx="12" cy="12" r="2.8" fill="F" stroke="none"/><path d="M12 9.2V4.2M12 5.4l-2-1.8M12 5.4l2-1.8M9.6 13.4l-4.6 3M14.4 13.4l4.6 3M9.6 10.6L5 8.6M14.4 10.6L19 8.6M12 14.8v5.4"/>'),
    "Willow Creek Animal Hospital": ("#3F8A5A", '<g fill="F" stroke="none"><path d="M12 10.2c-2.6 0-5 2.5-5 4.7 0 1.6 1.2 2.4 2.6 2.4 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.8 2.6-2.4 0-2.2-2.4-4.7-5-4.7z"/><ellipse cx="7" cy="8.6" rx="1.6" ry="2"/><ellipse cx="10" cy="5.8" rx="1.6" ry="2.1"/><ellipse cx="14" cy="5.8" rx="1.6" ry="2.1"/><ellipse cx="17" cy="8.6" rx="1.6" ry="2"/></g><path d="M4 20.5c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0"/>'),
    "Oak Street Animal Clinic": ("#8C5A33", '<path d="M3.5 11L12 4l8.5 7M6 9v11h12V9"/><g fill="F" stroke="none"><path d="M12 13.4c-1.6 0-3 1.5-3 2.8 0 1 .7 1.4 1.6 1.4.6 0 1-.3 1.4-.3s.8.3 1.4.3c.9 0 1.6-.4 1.6-1.4 0-1.3-1.4-2.8-3-2.8z"/><circle cx="9.4" cy="12.4" r=".95"/><circle cx="11.1" cy="10.9" r=".95"/><circle cx="12.9" cy="10.9" r=".95"/><circle cx="14.6" cy="12.4" r=".95"/></g>'),
}

# Spellings the site used before Dec 9, kept so a stray old name still finds its mark.
ALIAS = {"Little Oak Pediatrics": "Little Oaks Pediatrics", "Root Integrative": "Root Integrative Health",
         "Elm Street": "Elm Street Family Medicine", "Cedar Family": "Cedar Family Practice"}


def slug(name):
    name = ALIAS.get(name, name)
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("'", "")).strip("-")


def _mix(hex_, t):
    """Mix a colour toward white by t (0..1)."""
    r, g, b = (int(hex_[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02x%02x%02x" % tuple(round(c + (255 - c) * t) for c in (r, g, b))


def svg(name):
    """The mark as a standalone 64x64 SVG: a rounded tile with a soft top-to-bottom tint and the white glyph."""
    name = ALIAS.get(name, name)
    col, glyph, *fg = P[name]
    fg = fg[0] if fg else "#fff"
    top = _mix(col, .16) if col != "#1E1D22" else "#38363d"
    g = glyph.replace('"F"', f'"{fg}"')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="{name} logo">'
            f'<defs><linearGradient id="t-{slug(name)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>'
            f'<stop offset="1" stop-color="{col}"/></linearGradient></defs>'
            f'<rect width="64" height="64" rx="15" fill="url(#t-{slug(name)})"/>'
            f'<rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".14"/>'
            f'<g transform="translate(12 12) scale(1.6667)" fill="none" stroke="{fg}" stroke-width="1.75" '
            f'stroke-linecap="round" stroke-linejoin="round">{g}</g></svg>')


def has(name):
    return ALIAS.get(name, name) in P


ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), "practice_art")


def has_art(name):
    return os.path.exists(os.path.join(ART, slug(name) + ".webp"))


def src(name):
    return f"/img/practices/{slug(name)}.{'webp' if has_art(name) else 'svg'}"


def mark(name, cls="", size=32):
    """<img> of a practice's mark, decorative (the practice name always sits next to it)."""
    if not has(name): return ""
    return (f'<img class="pmk{(" " + cls) if cls else ""}" src="{src(name)}" alt="" width="{size}" height="{size}" '
            f'loading="lazy" decoding="async">')


def write_all(out):
    """Site copy in <out>/img/practices, and the same files for the Arrow app in app/public/practices."""
    app = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app", "public", "practices")
    for d in (os.path.join(out, "img", "practices"), app):
        os.makedirs(d, exist_ok=True)
        for n in P:
            open(os.path.join(d, slug(n) + ".svg"), "w").write(svg(n))
            if has_art(n):
                shutil.copyfile(os.path.join(ART, slug(n) + ".webp"), os.path.join(d, slug(n) + ".webp"))
