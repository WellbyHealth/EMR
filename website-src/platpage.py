"""The platform overview page (/platform), laid out in the flow of Rogo's platform page (Dec 19, Yaniv: "I love this flow
and formatting for the general product overview page, including the integration wheel"). Arrow's own sans, the three
brand colours (white, paper #F5F4F2, navy #0E1A2F) and only claims that are true today. Styles live in platform.css."""
import askus
from html import escape as E
from devices import desk, focus, SHOTS_V

ARW = ('<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5" '
       'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>')

def go(label, href, cls=""):
    return f'<a class="po-go {cls}" href="{href}">{E(label)}<i>{ARW}</i></a>'

def shot(name, alt, x=0.0, y=0.0, z=1.8, l=12):
    """A crop of a real Arrow screen, peeking in from the card's lower right like Rogo's product vignettes."""
    return (f'<img class="po-crop" src="/img/app/{name}-web-1600.webp?v={SHOTS_V}" srcset="/img/app/{name}-web-960.webp?v={SHOTS_V} 960w, '
            f'/img/app/{name}-web-1600.webp?v={SHOTS_V} 1600w, /img/app/{name}-web-2400.webp?v={SHOTS_V} 2400w" '
            f'sizes="(max-width: 739px) 180vw, 1100px" width="1600" height="1012" style="--x:{x};--y:{y};--z:{z};--l:{l}%" alt="Arrow: {E(alt)}" loading="lazy" decoding="async">')

# Dec 20 (Yaniv: "this should be the phone"): the AI receptionist row shows Anna on a call on an iPhone, captured from
# the live call player on /platform/ai-receptionist, instead of a crop of the inbox.
def phone():
    return ('<img class="po-phone" src="/img/app/call-phone.webp?v=1" width="342" height="698" loading="lazy" decoding="async" '
            'alt="Anna, the AI receptionist, on a call for Maple Family Health, with the caller\'s words shown as she speaks">')

# (title, line, link, vignette)
ROWS = [
    ("AI EHR", "The scribe listens to the visit and drafts the note, codes and orders, and the clinician reviews and signs them.",
     "/platform/ehr", lambda: focus("ehr", "(max-width: 739px) 80vw, 460px", "po-focus")),
    ("Revenue cycle", "Arrow checks eligibility, suggests codes, scrubs each claim before it goes out and works denials until they are paid.",
     "/platform/rcm", lambda: focus("rcm", "(max-width: 739px) 80vw, 460px", "po-focus")),
    ("Patient CRM", "New leads get a reply within a minute and follow-up texts and emails until they book, and you can see what each campaign earns.",
     "/platform/crm", lambda: focus("crm", "(max-width: 739px) 80vw, 460px", "po-focus")),
    ("AI receptionist", "Anna answers your practice line day and night, books and moves visits on the live schedule and sends urgent calls to your team.",
     "/platform/ai-receptionist", lambda: phone()),
    ("Prescribing and dispensing", "Prescriptions, supplement protocols and product orders go out from the chart, and the patient checks out in the same visit.",
     "/platform/dispensing", lambda: shot("pharmacy", "the pharmacy screen, with prescriptions and dispensing orders", .05, .09, 1.8)),
    ("Patient payments", "Copays at check-in, cards on file, payment links and memberships are all posted to the visit they belong to.",
     "/platform/payments", lambda: shot("lpay", "the patient payment page, with the balance due and the payment history", .325, .02, 2.4, 10)),
    ("Finance", "Vendor bills, approvals, purchasing and inventory sit next to your revenue, so you can see what the practice earns and spends in one place.",
     "/platform/finance", lambda: shot("finance", "the finance screen, with cash on hand, the next payroll and bank accounts", .05, .09, 1.8)),
    ("Ask Anna", "Ask a question about a patient, the schedule or the money in plain words, and Anna answers from your practice's own records.",
     "/platform/ai-assistant", lambda: shot("ask", "Ask Anna answering which claims were denied and how to fix them", .595, 0, 2.0, 9)),
]

SEC = [
    ("HIPAA compliant", '<path d="M16 3 5 7v8c0 7 4.7 12 11 14 6.3-2 11-7 11-14V7z"/><path d="m11 16 3.5 3.5L21 13"/>'),
    ("BAA with every practice", '<path d="M9 3h10l6 6v20H9z"/><path d="M19 3v6h6M13 16h8M13 21h8"/>'),
    ("Encrypted hosting", '<rect x="7" y="14" width="18" height="14" rx="2"/><path d="M11 14v-4a5 5 0 0 1 10 0v4"/>'),
    ("Audit logs and role-based access", '<path d="M6 8h20M6 16h20M6 24h12"/><circle cx="24" cy="24" r="3"/>'),
]

AI = [
    ("Notes in your format", "Each specialty starts with its own templates, and the scribe fills in the sections your clinicians already use.",
     '<path d="M8 4h12l6 6v18H8z"/><path d="M12 14h10M12 19h10M12 24h6"/>'),
    ("Answers from your own records", "Anna answers questions about your patients, schedule and books from the records in your Arrow workspace.",
     '<circle cx="15" cy="15" r="8"/><path d="m21 21 6 6"/>'),
    ("A person signs off", "A clinician reviews and signs every note, code and order before it is final.",
     '<path d="M5 24c4-1 6-6 9-6s2 5 5 5 3-3 5-3h3"/><path d="M5 28h22"/>'),
]

# The wheel: white tiles with each partner's logo, turning slowly around the heading. Partners whose logo file we
# don't have yet (no src) show their name in text until one is added to /img. Status for every one of them is on
# /integrations: some are live, some in testing and the rest planned.
WHEEL = [("Zocdoc", "zocdoc"), ("OpenEvidence", "openevidence"),
         ("Gusto", "gusto"), ("DoseSpot", "dosespot"), ("Fullscript", "fullscript"),
         ("Stripe", "stripe"), ("Photon Health", "photon-health"),
         ("Quest Diagnostics", "quest-diagnostics"), ("Stedi", "stedi"),
         ("Labcorp", "labcorp"), ("Chase", "chase"),
         ("Surescripts", "surescripts"), ("Intuit QuickBooks", "quickbooks"),
         ("Ramp", "ramp"), ("Xero", "xero"), ("Google", "google"),
         ("Brex", "brex"), ("Microsoft", "microsoft"),
         ("American Express", "american-express"), ("ADP", "adp"),
         ("Rippling", "rippling"), ("Paychex", "paychex")]
WHEEL_MEDICAL = ["Zocdoc", "OpenEvidence", "DoseSpot", "Fullscript", "Photon Health", "Surescripts",
                 "Quest Diagnostics", "Labcorp", "Stedi"]
WHEEL_BUSINESS = ["Gusto", "Stripe", "Chase", "Intuit QuickBooks", "Ramp", "Xero", "Google", "Brex", "Microsoft",
                  "American Express", "ADP", "Rippling", "Paychex"]
# Dec 20 (Yaniv: "use the same exact integration wheel aesthetic as rogo"): square tiles that turn with the ring, a soft
# fade on the lower right, and the name of the tile passing three o'clock written beside it. Each tile is the partner's
# app icon, fetched once from Brandfetch (Yaniv approved the credits) and kept in /img/integrations/icons as 128px WebP,
# so nothing is loaded from Brandfetch's CDN. Fullscript has no icon there, so its tile is the leaf from its own logo.
def icon(slug):
    return f"/img/integrations/icons/{slug}.webp"

def wheel(dialog=True):
    n = len(WHEEL)
    def tile(nm, dom):
        return f'<img src="{icon(dom)}" alt="{E(nm)}" width="64" height="64" loading="lazy" decoding="async">'
    # Dec 19, Yaniv: "i like that plus in the wheel" (the dashed + tile from the /integrations Ask us banner). One more
    # place on the ring is a dashed + tile that opens the Request an integration form (askus.py).
    n += 1
    # Dec 21, Yaniv ("make it same order on our website", the investor deck's integrations slide): the + sits at three
    # o'clock, the clinical connections run counterclockwise from it across the top, and the business tools run
    # clockwise from it into the fade at the bottom. Spacing stays even (360/n degrees).
    step, by = 360 / n, dict(WHEEL)
    angle = {nm: 90 - (i + 1) * step for i, nm in enumerate(WHEEL_MEDICAL)}
    angle.update({nm: 90 + (i + 1) * step for i, nm in enumerate(WHEEL_BUSINESS)})
    assert sorted(angle) == sorted(by), "WHEEL_MEDICAL + WHEEL_BUSINESS must list every WHEEL entry once"
    plus = (f'<li style="--a:90.00deg"><button class="po-plus" type="button" data-ib-open aria-haspopup="dialog" '
            f'aria-label="Request an integration"><b></b></button></li>')
    tiles = "".join(f'<li style="--a:{angle[nm] % 360:.2f}deg" data-n="{E(nm)}"><span>{tile(nm, by[nm])}</span></li>'
                    for nm in WHEEL_MEDICAL + WHEEL_BUSINESS) + plus
    return (f'<section class="po-wheel" aria-labelledby="po-wh"><div class="po-rw"><ul class="po-ring" aria-label="Tools Arrow connects to or plans to connect to">{tiles}</ul></div><p class="po-lab" aria-hidden="true"></p>'
            f'<div class="po-wc"><h2 id="po-wh">Arrow connects to the tools your practice already uses</h2>'
            f'<p>Some of these connections are live, some are in testing and others are planned. The integrations page shows where each one stands.</p>'
            f'{go("View integrations", "/integrations")}</div>'
            # the tile nearest three o'clock gets its name written beside it, as the ring turns
            '<script>(function(){var w=document.querySelector(".po-wheel");if(!w)return;var r=w.querySelector(".po-ring"),l=w.querySelector(".po-lab"),'
            'li=[].slice.call(r.querySelectorAll("li[data-n]")),n=r.querySelectorAll("li").length,cur="";'
            'function ang(){var m=getComputedStyle(r).transform;if(!m||m==="none")return 0;var v=m.slice(7,-1).split(",");return Math.atan2(+v[1],+v[0])*180/Math.PI}'
            'function tick(){var a=ang(),best=null,bd=999;li.forEach(function(e){var d=((parseFloat(e.style.getPropertyValue("--a"))+a-90)%360+540)%360-180;d=Math.abs(d);if(d<bd){bd=d;best=e}});'
            'var t=best&&bd<360/n/2?best.getAttribute("data-n"):"";if(t!==cur){cur=t;l.textContent=t;l.classList.toggle("on",!!t)}}'
            'setInterval(tick,200);tick()})();</script></section>' + (askus.dialog() if dialog else ""))

def closer_inner(dialog=True):
    """The integrations wheel and the big "Run your practice on Arrow" link that end /platform."""
    return (wheel(dialog) + f'<section class="po-end"><a href="/demo" class="po-endl"><span>Run your practice</span><i aria-hidden="true">{ARW}</i><span>on Arrow</span></a></section>'
            '<script>(function(){var e=document.querySelector(".po-end");if(!e)return;if(!("IntersectionObserver"in window)){e.classList.add("in");return}var o=new IntersectionObserver(function(x){x.forEach(function(i){if(i.isIntersecting){e.classList.add("in");o.disconnect()}})},{threshold:.6});o.observe(e)})();</script>')

# Dec 20 (Yaniv: "put this before every q&a on all pages"): every other page with a questions section gets the same
# wheel and closing link just above its questions, in a full-width band (build.page adds it, with platform.css).
def closer(dialog=True):
    return f'<div class="po po-close">{closer_inner(dialog)}</div>'

# Dec 20 (Yaniv: "the first dashboard of the product page should be the patient home dashboard with the scribe and their
# name at the top"): the hero shows Renata Rossi's visit with the scribe recording, instead of the owner's dashboard.
def body():
    rows = "".join(
        f'<article class="po-row{" po-flip" if i % 2 else ""}"><div class="po-card">{vis()}</div>'
        f'<div class="po-txt"><h3>{E(t)}</h3><p>{E(d)}</p>{go("Learn more", href, "po-sm")}</div></article>'
        for i, (t, d, href, vis) in enumerate(ROWS))
    sec = "".join(f'<li><svg viewBox="0 0 32 32" aria-hidden="true">{ic}</svg><span>{E(t)}</span></li>' for t, ic in SEC)
    ai = "".join(f'<li><svg viewBox="0 0 32 32" aria-hidden="true">{ic}</svg><h3>{E(t)}</h3><p>{E(d)}</p></li>' for t, d, ic in AI)
    return f'''<div class="po">
<section class="po-hero"><p class="po-eye">Platform overview</p>
<h1 class="po-h1">Built for the real work of running a practice</h1>
<p class="po-sub">Arrow is one system for the chart, billing, phones, patient messages and the books, with AI handling the admin around each visit.</p>
{go("Book a demo", "/demo")}</section>
<div class="po-panel"><div class="po-pin">{desk("rec_hl", "(max-width: 739px) 92vw, (max-width: 1200px) 86vw, 1120px", "Renata Rossi's visit, with her name, allergies and insurance at the top and the AI scribe recording and writing the visit note", eager=True)}</div></div>
<section class="po-os"><h2 class="po-h2">The operating system for medical practices</h2>{rows}</section>
<section class="po-sec"><div class="po-si"><div><h2>Security built for patient data</h2>
<p>Arrow is HIPAA compliant, and we sign a Business Associate Agreement with every practice. Each workspace has encrypted hosting, role-based access, an audit log and two-step sign-in.</p>
{go("How we protect patient data", "/security", "po-inv")}</div><ul>{sec}</ul></div></section>
<section class="po-ai"><h2 class="po-h2">AI built around how your practice works</h2><ul>{ai}</ul></section>
{closer_inner()}
</div>'''
