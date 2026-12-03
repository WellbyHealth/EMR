"""Generic device frames (laptop, tablet, phone) holding real ARIYA app screenshots.

The frames are drawn in CSS and deliberately generic: no notch, island, Home button, side
buttons or logos, so they don't depict any one maker's product. Screens are captured from the
ARIYA app with its built-in fictional sample data by capture_app.cjs into website/img/app/.
"""
from html import escape as E

# capture viewport and the widths written to /img/app/<name>-<kind>-<w>.webp
KIND = {"d": (1440, 900, (1600, 960)), "t": (1180, 820, (1200, 720)), "m": (390, 844, (600, 390))}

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
    big = ws[0]
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img src="/img/app/{name}-{kind}-{big}.webp" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="ARIYA app: {E(ALT[name])}" {load} decoding="async">')

def laptop(name, sizes="(max-width: 900px) 92vw, 760px", cls="", eager=False):
    return (f'<div class="dv dv-lap {cls}"><div class="dv-lid"><span class="dv-cam" aria-hidden="true"></span>'
            f'<div class="dv-scr">{screen_img(name, "d", sizes, eager)}</div></div><div class="dv-base" aria-hidden="true"></div></div>')

def tablet(name, sizes="(max-width: 900px) 90vw, 620px", cls=""):
    return (f'<div class="dv dv-tab {cls}"><div class="dv-body"><span class="dv-cam" aria-hidden="true"></span>'
            f'<div class="dv-scr">{screen_img(name, "t", sizes)}</div></div></div>')

def phone(name, sizes="(max-width: 600px) 60vw, 240px", cls=""):
    return (f'<div class="dv dv-ph {cls}"><div class="dv-body"><div class="dv-scr"><span class="dv-cam" aria-hidden="true"></span>'
            f'{screen_img(name, "m", sizes)}</div></div></div>')
