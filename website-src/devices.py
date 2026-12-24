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
SHOTS_V = "20261224b"
KIND = {"d": (3664, 2245, (1600, 960)), "t": (2936, 2249, (1200, 720)), "m": (1318, 2717, (900, 600, 390)),
        "i": (4718, 3976, (1400, 900)), "s": (5357, 4115, (1400, 900)),
        "web": (3024, 1912, (2400, 1600, 960)), "mob": (1206, 2436, (900, 600, 390)),
        "mh": (1318, 2717, (1318, 900, 600))}  # iPhone at full size for retina (home tour screens only); files are <name>-m-<w>
FILE_KIND = {"mh": "m"}
# Dec 20 (Yaniv, "fix this" on the AI EHR hero): the visit capture ran its panels off the bottom mid-line, so the
# web files are cut at the blank row under "Nothing flagged" (y 1334 of 1517 at 2400w). Re-crop after a recapture.
SIZE = {("overview_l", "web"): (1100, 820), ("rcm_l", "web"): (1100, 820), ("crm_l", "web"): (1100, 820)}
DEVICE = {"d": "MacBook Pro", "t": "iPad Pro", "m": "iPhone", "mh": "iPhone", "i": "iMac", "s": "Studio Display"}

ALT = {
    "today": "the Today dashboard with the morning briefing, collections and the day's schedule",
    "chart": "a patient chart overview with the items Arrow found to add, each with a confirm and dismiss button",
    "patient": "a patient chart overview with a written summary, next steps and vitals as large values with trend lines",
    "overview": "a patient's chart, with the patient's name, age, allergies and code status at the top and today's vitals below",
    "scribe": "the ambient scribe listening in the exam room, with the conversation transcribed as the doctor and patient talk",
    "confirm": "what the scribe drafted from the visit, vitals and flagged care gaps, each waiting for the clinician to confirm",
    "visit": "the visit workspace with the drafted note and the items the scribe found, each waiting to be confirmed",
    "schedule": "the provider schedule with visits booked by staff and AI agents",
    "calls": "the inbox's Calls and voicemail tab with a new patient call the AI receptionist answered and booked",
    "callconv": "a call the AI receptionist answered, with the new patient visit it booked, the insurance check and the check-in forms it texted",
    "elig": "the week's visits checked with each payer, with the ones that would be denied listed first",
    "crm": "the unified inbox with every channel in one list and a new patient call the AI receptionist booked",
    "thread": "the unified inbox with a patient's portal message about booking her next surgery",
    "rec": "a visit with the scribe recording, the transcript filling in beside the items it found",
    "inbox": "the unified inbox with patient and internal tabs, templates and a drafted reply",
    "rcm": "the claims board, from prior auth to paid, with AI fixes for denials",
    "leads": "Leads: every inquiry with its status, follow-up and the campaign working it, plus lead campaigns with bookings and revenue",
    "crm": "Growth and CRM: campaign types, campaigns with bookings and revenue, smart audiences and consent",
    "campaign": "a sent recall campaign with delivered, opened, booked and revenue, and the visits it booked",
    "pharmacy": "prescriptions and dispensary orders",
    "finance": "bank balances, payroll and vendor bills waiting for approval",
    "owner": "the owner view with revenue, cash flow and payer mix",
    "surgery": "the surgery case board with rooms, surgeons, block use and each case's stage",
    "idr": "out-of-network disputes for a spine and ortho group, with each underpaid claim's CPT lines, plan, stage and next No Surprises Act deadline",
    "optimize": "coding review for a spine and ortho group, with each signed op note checked against the claim and the codes it supports",
    "payouts": "physician payouts for a spine and ortho group, with the month's collections split into surgery, anesthesia and ASC facility fee, and each physician's payout",
    "paystmt": "a surgeon's monthly statement by patient and CPT, with one line's formula, contract and split across the case",
    "paysplit": "how each case's money divides between surgery, anesthesia and the surgery center, with each physician's contract",
    "ask": "Ask Anna answering a question about denied claims",
    "results": "lab results waiting for review, with abnormal values flagged",
    "reminders": "the reminder sequence builder with a preview of each text on a phone",
    "book": "a booking link opened on the phone: pick a provider, then a day and time",
    "portal": "a patient link opened on the phone with the next visit, the balance due and the last visit's medicines",
    "intake": "an intake link opened on the phone: reason for the visit, medicines, insurance card photo and consent",
    "care": "chronic care management: enrolled patients, minutes this month toward each billing code, and claims ready to build",
    "imaging": "imaging results with an abnormal DEXA report open for the clinician to read and record the follow-up",
    "video": "a video visit with the patient, and the problem list, medicines and scribe beside the call",
    "team": "time and pay: who is clocked in, hours and overtime, commissions on collections, and the payroll export",
    "inventory": "inventory by lot: stock value, lots expiring soon, and the lot to use next for each item",
    "referrals": "the fax inbox with a discharge summary matched to a patient for staff to check and file",
    "lpay": "a payment link opened from a text: the balance due and one button to pay, with nothing to download",
    "lbook": "a booking link opened from a text: pick a visit type, a provider, then a day and time",
    "careplan": "a care plan link opened on the phone, with goals, targets and the patient's own steps to check off",
    "payments": "the payments screen with copays, how each was paid, and balances still owed",
    "auths": "the claims queue filtered to prior authorizations, with the request for each drafted from the chart",
    "members": "the payments screen with memberships, packages and each member's next charge",
}

# Feature close-ups (capture_feat.cjs), one per feature on the platform pages.
ALT.update({"ft-" + k: v for k, v in {
    "elig": "the week's visits checked with each payer, with the share that are clear, what would have been denied and each patient's coverage",
    "eligplan": "an eligibility check that found a Medicare Advantage plan replaced original Medicare, with a button to bill the new plan instead",
    "estimate": "a patient's $3,790 share worked out from the payer's reply, with the pay link texted and the plan's part shown",
    "coding": "a visit's diagnosis and procedure codes with the code check flagging a missing side modifier",
    "dxcheck": "a claim held for an unspecified knee diagnosis, with the specific code the note supports and a button to use it",
    "opcase": "op notes read against the claims, one with a code that was documented but not billed and one with a higher code the note supports",
    "claims": "the claims list with each payer, status, next step, age and amount billed",
    "clean": "a 94% clean claim rate beside collections and open A/R, with the reasons claims were denied",
    "denial": "an appeal letter drafted for a denied claim, ready to submit",
    "underpaid": "nine Aetna claims paid below the billed level, found in the month's revenue change, with a link to the claims",
    "idrcase": "an out-of-network dispute with its filing deadline and each CPT line's billed, paid and offer amounts",
    "oon": "an eligibility check showing a plan with no out-of-network benefits, with a button to send a self-pay quote",
    "pay": "copays taken by Tap to Pay, text link, HSA card and card on file",
    "billcall": "a call about a bill: Anna explains what the plan was billed, allowed and paid, and the patient pays the rest from a texted link",
    "balances": "patients with balances due, each with a button to text a payment link",
    "payout": "physician payouts for the month, split into surgery, anesthesia and facility fee, with each physician's payout",
    "scribe": "the note the scribe drafted, beside the items waiting for the clinician to confirm",
    "noteform": "a visit with the patient's allergies, code status, coded conditions and medicines, and the note template picker",
    "labs": "a result opened for review, with abnormal findings highlighted and the next step to choose",
    "sched": "the day's schedule by provider with open slots",
    "links": "the page a patient opens from a text link, with the next visit, the balance and buttons to book, message or pay",
    "intake": "an intake form opened from a link: reason for the visit, medicines, insurance card and consent",
    "leadlist": "every new inquiry with its source, status, follow-up and campaign",
    "leadone": "a lead from Instagram that Arrow answered a minute later with open times",
    "leadcamp": "always-on lead campaigns with the visits and revenue each one booked",
    "newcamp": "a new campaign with its channels, who will get it, who is left out for consent, and a preview of the text",
    "camp": "a sent campaign with delivered, opened, taps, opt-outs, visits booked and revenue",
    "inbox": "the inbox with a patient's portal conversation about booking the next surgery",
    "rx": "prescriptions with directions, quantity, refills, pharmacy and status",
    "recommend": "supplements picked from the catalog for a patient, with monthly autoship offered",
    "store": "the practice's product orders, autoship subscribers and catalog with prices and stock",
    "protocol": "a visit's orders with labs, supplements to recommend and the plan in the note",
    "refill": "a refill request with the active medicine, last visit and interaction checks passed, ready to send",
    "rxsafe": "a new prescription with allergy, interaction and formulary checks passed before it is sent",
    "purchasing": "reorder suggestions by stock level, with a button to create a purchase order",
    "bills": "vendor bills matched to orders, with the ones waiting for approval",
    "bank": "the bank feed with each deposit matched to the payout, remit or bill behind it",
    "payroll": "payroll runs read from Gusto, with wages, employer taxes and benefits",
    "spend": "card spend with merchant, category, cardholder and receipt",
    "pnl": "a profit and loss with payroll split into wages, taxes and benefits, and spending by category",
    "askq": "Ask Anna listing the denied claims, the reason for each and the fix",
    "agents": "Anna on a call booking a new patient while the caller confirms the visit on their phone",
    "askact": "a win-back campaign started for patients who haven't visited in six months",
    "briefing": "the morning briefing with notes to sign, results to review and denied claims to fix",
    "autom": "an appointment reminder sequence with each step switched on or off and a preview of the texts",
    "roles": "what each role can open, sign, prescribe and manage, with the sign-in rules",
    "log": "the activity log with who opened, signed, sent or changed what, and when",
}.items()})

# Practice type of the page being built (set by build.py for specialty pages). When the app was captured in that
# type (files named <screen>--<type>-<kind>-<w>.webp), those screens are used, so the sidebar and sample patients fit.
PRACTICE = [None]
_IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "img", "app")

def screen_img(name, kind, sizes, eager=False):
    w, h, ws = KIND[kind]
    w, h = SIZE.get((name, kind), (w, h))
    base = name
    if PRACTICE[0] and os.path.exists(os.path.join(_IMG, f"{name}--{PRACTICE[0]}-{kind}-{ws[0]}.webp")):
        name = f"{name}--{PRACTICE[0]}"
    fk = FILE_KIND.get(kind, kind)
    srcset = ", ".join(f"/img/app/{name}-{fk}-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img src="/img/app/{name}-{fk}-{ws[0]}.webp?v={SHOTS_V}" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="Arrow{" on " + DEVICE[kind] if kind in DEVICE else ""}: {E(ALT[base.split("--")[0].removesuffix("_hl").removesuffix("_l")])}" {load} decoding="async">')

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

# Focus panels (capture_focus.cjs): one real Arrow panel, cut to a single idea, for spots where a whole screen is too busy.
FOCUS_ALT = {
    "ehr": "Rafael Nakamura's chronic care visit, signed 4 minutes after it ended: the scribe drafted the note, the clinician confirmed it, labs were ordered and a $168 claim went to billing",
    "rcm": "Ingrid Sokol's claim, denied for coordination of benefits, fixed by Arrow and paid 7 days later with no appeal",
    "crm": "Diego Santos asked about an annual wellness visit on Instagram, Arrow texted back open times, and he was booked 11 minutes later",
}
def focus(key, sizes="(max-width: 600px) 88vw, 520px", cls=""):
    """One focus panel: a single Arrow panel shown large and calm."""
    name = f"focus-{key}"
    from PIL import Image
    try:
        w, h = Image.open(os.path.join(_IMG, f"{name}-1680.webp")).size
    except Exception:
        w, h = 1680, 1500
    srcset = ", ".join(f"/img/app/{name}-{x}.webp?v={SHOTS_V} {x}w" for x in (1680, 1120, 560))
    mob = ", ".join(f"/img/app/{name}-m-{x}.webp?v={SHOTS_V} {x}w" for x in (1080, 720))
    try:
        mw, mh = Image.open(os.path.join(_IMG, f"{name}-m-1080.webp")).size
    except Exception:
        mw, mh = 1080, 1400
    return (f'<div class="shot focus {cls}"><picture><source media="(max-width: 600px)" srcset="{mob}" sizes="92vw" width="{mw}" height="{mh}"><img src="/img/app/{name}-1120.webp?v={SHOTS_V}" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="Arrow: {E(FOCUS_ALT[key])}" loading="lazy" decoding="async"></picture></div>')

def mscreen(name, sizes="(max-width: 600px) 70vw, 260px", cls=""):
    """The Arrow phone screen on its own, no device."""
    return f'<div class="shot shot-m {cls}">{screen_img(name, "m", sizes)}</div>'

# California landscape photos behind product windows. Shown untouched: no tint, fade or color overlay.
# "dusk" (Pacific coast at dusk) is kept out of the rotation: it belongs to the "Why we built Arrow" section.
LANDS = ["bloom", "ridge", "clouds", "meadow", "bluff"]
# Older photo names map onto the pastel set so every photo panel matches the Fernand-style art.
REMAP = {"bigsur": "bluff", "napa": "meadow", "redwoods": "ridge", "tahoe": "clouds", "poppies": "bloom", "cypress": "bluff", "yosemite": "ridge", "hills": "meadow", "coast": "bluff", "sierra": "ridge", "desert": "clouds", "dusk": "meadow"}
def land(name, sizes="(max-width: 900px) 100vw, 1200px", eager=False):
    if isinstance(name, int): name = LANDS[name % len(LANDS)]
    name = REMAP.get(name, name)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    big = f", /img/land/{name}-2400.webp 2400w" if os.path.exists(os.path.join(_IMG, "..", "land", f"{name}-2400.webp")) else ""
    return (f'<img class="ph-bg" src="/img/land/{name}-960.webp" srcset="/img/land/{name}-960.webp 960w, /img/land/{name}-1800.webp 1800w{big}" '
            f'sizes="{sizes}" width="1800" height="1237" alt="" {load} decoding="async">')

def has_shot(name, kind="web"):
    """True when capture_app.py has written this capture (e.g. tooth--dental) for this kind."""
    fk = FILE_KIND.get(kind, kind)
    return os.path.exists(os.path.join(_IMG, f"{name}-{fk}-{KIND[kind][2][0]}.webp"))

def duo(name, kind, sizes, alt, eager=False, phone=False):
    """A capture in light mode, switching to its dark capture (<name>~dark) when the visitor's device is in dark mode.
    kind "d" is the MacBook Pro (no longer used on the site, Dec 12), "m" the iPhone, "web" the screen on its own.
    phone=True: on phone-width screens, show the same screen's iPhone capture instead, when there is one."""
    w, h, ws = KIND[kind]
    fk = FILE_KIND.get(kind, kind)
    src = lambda n, k=fk, xs=ws: ", ".join(f"/img/app/{n}-{k}-{x}.webp?v={SHOTS_V} {x}w" for x in xs)
    dark = f'<source media="(prefers-color-scheme: dark)" srcset="{src(name + "~dark")}" sizes="{sizes}">' if has_shot(name + "~dark", kind) else ""
    if phone and kind != "m" and has_shot(name, "m"):
        mw, mh, mws = KIND["m"]
        mq, ms = "(max-width: 600px)", "min(64vw, 300px)"
        pdark = (f'<source media="{mq} and (prefers-color-scheme: dark)" srcset="{src(name + "~dark", "m", mws)}" sizes="{ms}" width="{mw}" height="{mh}">'
                 if has_shot(name + "~dark", "m") else "")
        dark = (pdark + f'<source media="{mq}" srcset="{src(name, "m", mws)}" sizes="{ms}" width="{mw}" height="{mh}">'
                + dark.replace("<source ", f'<source width="{w}" height="{h}" ', 1))
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    dev = f" on {DEVICE[kind]}" if kind in DEVICE else ""
    return (f'<picture>{dark}<img src="/img/app/{name}-{fk}-{ws[0]}.webp?v={SHOTS_V}" srcset="{src(name)}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="Arrow{dev}: {E(alt)}" {load} decoding="async"></picture>')

_HL = None
def hl_ring(name):
    """Dec 21 (Yaniv: "maybe make it a fine blue line that has a light go around it"; then "should only be one element,
    and should feel embedded into the site / picture not put on top"): the blue line is the card's own border, drawn by
    the app in the capture (capture_app.cjs). This adds only the light that runs along that border: a band placed on
    the card's exact edge with the card's own corner radius, from hl_rects.json (fractions of the 1272px capture).
    A card that runs past the bottom of the screen stays open at the bottom."""
    global _HL
    if _HL is None:
        import json
        f = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hl_rects.json")
        _HL = json.load(open(f)) if os.path.exists(f) else {}
    r = _HL.get(name.split("--")[0])
    if not r:
        return ""
    x, y, w, h = r["x"], r["y"], r["w"], r["h"]
    open_b = y + h > 0.985
    if open_b:
        h = 1.04 - y
    # the light covers the border at 160px a second on the 1272 x 804 screen, whatever the size of the card
    t = 2 * (w * 1272 + h * 804) / 160
    size = min(14, h * 804 / 1272 * 100 * 1.4)
    return (f'<span class="hl-ring{" hl-open" if open_b else ""}" aria-hidden="true" '
            f'style="left:{x*100:.3f}%;top:{y*100:.3f}%;width:calc({w*100:.3f}% + var(--hl-w));height:calc({h*100:.3f}% + var(--hl-w));--hl-r:{r.get("r", 0)*100:.3f}cqw;--hl-t:{t:.1f}s;--hl-s:{size:.1f}cqw"></span>')

_LIVE = None
def live_bars(key):
    """Dec 22 (Yaniv: "can you add animation to the scribe red bars"): the recorder's red bars and clock, drawn over the
    scribe picture in the exact spot the app shows them (live_rects.json, written by capture_app.cjs, which leaves both
    out of the picture). site.js runs the clock; with reduced motion the bars and the clock hold still."""
    global _LIVE
    if _LIVE is None:
        import json
        f = os.path.join(os.path.dirname(os.path.abspath(__file__)), "live_rects.json")
        _LIVE = json.load(open(f)) if os.path.exists(f) else {}
    r = _LIVE.get(key)
    if not r:
        return ""
    w, t = r["wave"], r["time"]
    n = r["n"]
    bars = "".join(f'<i style="--h:{0.35 + 0.65 * abs(((i * 37) % 19) / 19 - .15):.2f};--t:{0.72 + ((i * 7) % 5) * .13:.2f}s;--d:-{((i * 53) % 17) / 10:.1f}s"></i>' for i in range(n))
    return (f'<span class="lv" aria-hidden="true" style="left:{w["x"]*100:.3f}%;top:{w["y"]*100:.3f}%;width:{w["w"]*100:.3f}%;height:{w["h"]*100:.3f}%">{bars}</span>'
            f'<span class="lv-t" aria-hidden="true" data-lv style="left:{t["x"]*100:.3f}%;top:{t["y"]*100:.3f}%;height:{t["h"]*100:.3f}%;font-size:{r["fs"]*100:.3f}cqw">1:24</span>')

def desk(name, sizes="(max-width: 900px) 92vw, 760px", alt=None, eager=False, cls=""):
    """Dec 12 (Yaniv: "avoid macbooks mostly for now when just sharing screenshots, and use desktop instead"): the Arrow
    desktop screen in a plain light app window, no Apple device around it. The window is the screen capture itself
    (2400/1600/960 wide, so it stays sharp at 2x and 3x) under a slim title bar, with a hairline and a soft shadow.
    Its dark capture (<name>~dark) is shown when the visitor's device is in dark mode, and on phones the app's own phone
    layout (<name>-mob) replaces the desktop screen, which would be too small to read there."""
    base = name.split("--")[0]
    if PRACTICE[0] and "--" not in name and has_shot(f"{name}--{PRACTICE[0]}", "web"):
        name = f"{name}--{PRACTICE[0]}"
    alt = alt or ALT[base]
    def src(n, k):
        xs = [x for x in KIND[k][2] if os.path.exists(os.path.join(_IMG, f"{n}-{k}-{x}.webp"))]
        return ", ".join(f"/img/app/{n}-{k}-{x}.webp?v={SHOTS_V} {x}w" for x in xs)
    w, h, ws = KIND["web"]
    mw, mh, _ = KIND["mob"]
    mq, ms = "(max-width: 600px)", "min(78vw, 320px)"
    s = ""
    if has_shot(name, "mob"):
        if has_shot(name + "~dark", "mob"):
            s += f'<source media="{mq} and (prefers-color-scheme: dark)" srcset="{src(name + "~dark", "mob")}" sizes="{ms}" width="{mw}" height="{mh}">'
        s += f'<source media="{mq}" srcset="{src(name, "mob")}" sizes="{ms}" width="{mw}" height="{mh}">'
    dark = has_shot(name + "~dark", "web")
    if dark:
        s += f'<source media="(prefers-color-scheme: dark)" srcset="{src(name + "~dark", "web")}" sizes="{sizes}" width="{w}" height="{h}">'
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<div class="dsk{" dsk-dk" if dark else ""} {cls}"><span class="dsk-bar" aria-hidden="true"><i></i><i></i><i></i></span>'
            f'<picture>{s}<img src="/img/app/{name}-web-1600.webp?v={SHOTS_V}" srcset="{src(name, "web")}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="Arrow: {E(alt)}" {load} decoding="async"></picture>'
            + (f'<span class="hl-fit{" hl-nomob" if has_shot(name, "mob") else ""}">{ring}</span>' if (ring := hl_ring(base) + live_bars(base + "-h")) else "")
            + '</div>')
