"""Real ARIYA app screens shown in Apple's product bezels (MacBook Pro 14", iPad Pro 13", iPhone 18 Pro).

capture_app.cjs captures the screens from the ARIYA app with its built-in fictional sample data;
capture_app.py composites them into the bezels in website-src/bezels/ and writes website/img/app/.
Each image is a finished device with the screen inside, on a transparent background.
"""
from html import escape as E

# capture viewport and the widths written to /img/app/<name>-<kind>-<w>.webp
# composited image size and the widths written to /img/app/<name>-<kind>-<w>.webp
KIND = {"d": (3664, 2245, (1600, 960)), "t": (2936, 2249, (1200, 720)), "m": (1318, 2717, (600, 390))}
DEVICE = {"d": "MacBook Pro", "t": "iPad Pro", "m": "iPhone"}

ALT = {
    "today": "the Today dashboard with the morning briefing, collections and the day's schedule",
    "chart": "a patient record with the visit, message and payment timeline",
    "visit": "the ambient AI scribe with the visit transcript and the drafted note and codes",
    "schedule": "the provider schedule with visits booked by staff and AI agents",
    "inbox": "the unified inbox with texts, calls and portal messages and a drafted reply",
    "rcm": "the claims board, from prior auth to paid, with AI fixes for denials",
    "crm": "patient campaigns with smart segments and results",
    "pharmacy": "prescriptions and dispensary orders",
    "finance": "bank balances, payroll and vendor bills waiting for approval",
    "owner": "the owner view with revenue, cash flow and payer mix",
    "ask": "Ask ARIYA answering a question about denied claims",
}

def screen_img(name, kind, sizes, eager=False):
    w, h, ws = KIND[kind]
    srcset = ", ".join(f"/img/app/{name}-{kind}-{x}.webp {x}w" for x in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img src="/img/app/{name}-{kind}-{ws[0]}.webp" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="ARIYA on {DEVICE[kind]}: {E(ALT[name])}" {load} decoding="async">')

def laptop(name, sizes="(max-width: 900px) 92vw, 760px", cls="", eager=False):
    return f'<div class="dv dv-lap {cls}">{screen_img(name, "d", sizes, eager)}</div>'

def tablet(name, sizes="(max-width: 900px) 90vw, 620px", cls=""):
    return f'<div class="dv dv-tab {cls}">{screen_img(name, "t", sizes)}</div>'

def phone(name, sizes="(max-width: 600px) 60vw, 240px", cls=""):
    return f'<div class="dv dv-ph {cls}">{screen_img(name, "m", sizes)}</div>'
