"""Real Arrow app screens, on their own (screen, mscreen) or in Apple's product bezels
(iMac 24", Studio Display, MacBook Pro 14", iPad Pro 13", iPhone 18 Pro) for a few key spots.

capture_app.cjs captures the screens from the Arrow app with its built-in fictional sample data;
capture_app.py composites them into the bezels in website-src/bezels/ and writes website/img/app/.
Each image is a finished device with the screen inside, on a transparent background.
"""
import os
from html import escape as E

# capture viewport and the widths written to /img/app/<name>-<kind>-<w>.webp
# composited image size and the widths written to /img/app/<name>-<kind>-<w>.webp
# Bump when the app screens are recaptured: images are cached for a week, so new captures need new URLs.
SHOTS_V = "20261208a"
KIND = {"d": (3664, 2245, (1600, 960)), "t": (2936, 2249, (1200, 720)), "m": (1318, 2717, (900, 600, 390)),
        "i": (4718, 3976, (1400, 900)), "s": (5357, 4115, (1400, 900)),
        "web": (3024, 1912, (2400, 1600, 960)), "mob": (1206, 2436, (900, 600, 390))}
DEVICE = {"d": "MacBook Pro", "t": "iPad Pro", "m": "iPhone", "i": "iMac", "s": "Studio Display"}

ALT = {
    "today": "the Today dashboard with the morning briefing, collections and the day's schedule",
    "chart": "a patient record with the visit, message and payment timeline",
    "visit": "the visit workspace with the drafted note and the items the scribe found, each waiting to be confirmed",
    "schedule": "the provider schedule with visits booked by staff and AI agents",
    "calls": "the inbox's Calls and voicemail tab with an urgent call routed to nursing",
    "inbox": "the unified inbox with patient and internal tabs, templates and a drafted reply",
    "rcm": "the claims board, from prior auth to paid, with AI fixes for denials",
    "crm": "patient campaigns with smart segments and results",
    "pharmacy": "prescriptions and dispensary orders",
    "finance": "bank balances, payroll and vendor bills waiting for approval",
    "owner": "the owner view with revenue, cash flow and payer mix",
    "surgery": "the surgery case board with rooms, surgeons, block use and each case's stage",
    "ask": "Ask Anna answering a question about denied claims",
    "results": "lab results waiting for review, with abnormal values flagged",
    "reminders": "the reminder sequence builder with a preview of each text on a phone",
    "book": "the patient app booking screen: pick a provider, then a day and time",
}

# Practice type of the page being built (set by build.py for specialty pages). When the app was captured in that
# type (files named <screen>--<type>-<kind>-<w>.webp), those screens are used, so the sidebar and sample patients fit.
PRACTICE = [None]
_IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "img", "app")

def screen_img(name, kind, sizes, eager=False):
    w, h, ws = KIND[kind]
    base = name
    if PRACTICE[0] and os.path.exists(os.path.join(_IMG, f"{name}--{PRACTICE[0]}-{kind}-{ws[0]}.webp")):
        name = f"{name}--{PRACTICE[0]}"
    srcset = ", ".join(f"/img/app/{name}-{kind}-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img src="/img/app/{name}-{kind}-{ws[0]}.webp?v={SHOTS_V}" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="Arrow{" on " + DEVICE[kind] if kind in DEVICE else ""}: {E(ALT[base])}" {load} decoding="async">')

def laptop(name, sizes="(max-width: 900px) 92vw, 760px", cls="", eager=False):
    return f'<div class="dv dv-lap {cls}">{screen_img(name, "d", sizes, eager)}</div>'

def tablet(name, sizes="(max-width: 900px) 90vw, 620px", cls=""):
    return f'<div class="dv dv-tab {cls}">{screen_img(name, "t", sizes)}</div>'

def phone(name, sizes="(max-width: 600px) 60vw, 240px", cls=""):
    return f'<div class="dv dv-ph {cls}">{screen_img(name, "m", sizes)}</div>'

def imac(name, sizes="(max-width: 900px) 60vw, 560px", cls="", eager=False):
    return f'<div class="dv dv-imac {cls}">{screen_img(name, "i", sizes, eager)}</div>'

def studio(name, sizes="(max-width: 860px) 86vw, 560px", cls=""):
    return f'<div class="dv dv-studio {cls}">{screen_img(name, "s", sizes)}</div>'

def screen(name, sizes="(max-width: 900px) 92vw, 760px", cls=""):
    """The Arrow desktop screen on its own, no device."""
    # Phones get the app's own phone layout instead of the desktop screen shrunk to an unreadable size.
    w, h, ws = KIND["mob"]
    mob = ", ".join(f"/img/app/{name}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    return (f'<div class="shot {cls}"><picture><source media="(max-width: 600px)" srcset="{mob}" sizes="80vw" width="{w}" height="{h}">'
            f'{screen_img(name, "web", sizes)}</picture></div>')

def mscreen(name, sizes="(max-width: 600px) 70vw, 260px", cls=""):
    """The Arrow phone screen on its own, no device."""
    return f'<div class="shot shot-m {cls}">{screen_img(name, "m", sizes)}</div>'

# Watercolors behind product windows (Dec 8, Yaniv: "more Israel and SoCal watercolors, brighter/pastel").
# Sixteen FLORA paintings in one high-key pastel watercolor style, eight from Israel and eight from Southern California.
# Shown untouched: no tint, fade or color overlay. 3:2 originals at website/img/land/<name>-{960,1800,2400}.webp.
ISRAEL = ["il-galilee", "il-almond", "il-jaffa", "il-ramon", "il-deadsea", "il-hula", "il-roshhanikra", "il-carmel"]
SOCAL = ["ca-malibu", "ca-laguna", "ca-lajolla", "ca-santabarbara", "ca-joshua", "ca-palmsprings", "ca-poppies", "ca-torrey"]
# Rotation alternates Israel and SoCal so neighbouring panels never repeat a region.
LANDS = [x for pair in zip(ISRAEL, SOCAL) for x in pair]
# Older art names (the soft-focus photo set and the golden-hour paintings) map onto the pastel watercolors.
REMAP = {"bloom": "il-galilee", "ridge": "il-almond", "clouds": "ca-santabarbara", "meadow": "ca-poppies", "bluff": "ca-malibu",
         "bigsur": "ca-malibu", "carmel": "il-carmel", "galilee": "il-galilee", "judean": "il-almond", "valley": "il-hula",
         "wine": "ca-santabarbara", "yosemite": "ca-joshua", "napa": "ca-santabarbara", "redwoods": "il-carmel", "tahoe": "il-hula",
         "poppies": "ca-poppies", "cypress": "ca-lajolla", "hills": "il-almond", "coast": "il-jaffa", "sierra": "il-ramon",
         "desert": "ca-joshua", "dusk": "ca-torrey"}
def land(name, sizes="(max-width: 900px) 100vw, 1200px", eager=False):
    if isinstance(name, int): name = LANDS[name % len(LANDS)]
    name = REMAP.get(name, name)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    big = f", /img/land/{name}-2400.webp 2400w" if os.path.exists(os.path.join(_IMG, "..", "land", f"{name}-2400.webp")) else ""
    return (f'<img class="ph-bg" src="/img/land/{name}-960.webp" srcset="/img/land/{name}-960.webp 960w, /img/land/{name}-1800.webp 1800w{big}" '
            f'sizes="{sizes}" width="1800" height="{1200 if name in LANDS else 1237}" alt="" {load} decoding="async">')
