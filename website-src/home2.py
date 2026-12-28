"""Home page, Dec 18 rebuild (Yaniv: "Build similar strong and clear home page for web", with ona.health as the
reference). One promise in the hero with one app window, then the three layers of the platform (EMR, RCM, CRM) with a
short paragraph and a picture each, then plain grouped lists of the rest of the product and the practices it serves.
Arrow's own words and brand; the copy follows docs/copy-style.md."""
import html
from devices import screen_img, land, hl_ring

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
OUT = '<svg class="h2-go" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11l6-6M6 5h5v5"/></svg>'
CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6"/><path d="M5.2 8.2l1.9 1.9 3.8-4"/></svg>'
PHONE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.6 2.5H3.8a1.2 1.2 0 0 0-1.2 1.3c.5 5.2 4.4 9.1 9.6 9.6a1.2 1.2 0 0 0 1.3-1.2v-1.8l-2.6-1-1.2 1.2a7.8 7.8 0 0 1-3.9-3.9l1.2-1.2z"/></svg>'

# Small line icons for the list rows (16px grid, stroked).
ICON = {
    "phone": '<path d="M5.6 2.5H3.8a1.2 1.2 0 0 0-1.2 1.3c.5 5.2 4.4 9.1 9.6 9.6a1.2 1.2 0 0 0 1.3-1.2v-1.8l-2.6-1-1.2 1.2a7.8 7.8 0 0 1-3.9-3.9l1.2-1.2z"/>',
    "chat": '<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>',
    "note": '<path d="M4 2.5h6l2 2v9H4z"/><path d="M6 7h4M6 9.5h4"/>',
    "mic": '<rect x="6" y="2.5" width="4" height="7" rx="2"/><path d="M4 8a4 4 0 0 0 8 0M8 12v1.5"/>',
    "rx": '<rect x="3" y="6" width="10" height="4" rx="2" transform="rotate(-35 8 8)"/><path d="M6.6 5.9l2.8 4"/>',
    "spark": '<path d="M8 2.5l1.3 3.7L13 7.5l-3.7 1.3L8 12.5l-1.3-3.7L3 7.5l3.7-1.3z"/>',
    "claim": '<path d="M4 2.5h8v11l-2-1.2-2 1.2-2-1.2-2 1.2z"/><path d="M6 6h4M6 8.5h3"/>',
    "card": '<rect x="2.5" y="4" width="11" height="8" rx="1.5"/><path d="M2.5 7h11"/>',
    "chart": '<path d="M2.5 13.5h11M4.5 11V8M8 11V5M11.5 11V7"/>',
    "split": '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5V8l4 3.5"/>',
    "steth": '<path d="M4 2.5v4a3 3 0 0 0 6 0v-4"/><path d="M7 9.5v1a3 3 0 0 0 6 0V9"/><circle cx="13" cy="8" r="1"/>',
    "leaf": '<path d="M3 13c0-6 4-9.5 10-10-.5 6-4 10-10 10z"/><path d="M3 13l5-5"/>',
    "build": '<path d="M2.5 13.5h11M4 13.5V5l4-2.5L12 5v8.5"/><path d="M7 13.5v-3h2v3"/>',
}
def ico(k):
    return f'<svg class="h2-ic" viewBox="0 0 16 16" aria-hidden="true">{ICON[k]}</svg>'


def hero(h1, sub, eyebrow):
    trust = "".join(f"<li>{CHECK}{t}</li>" for t in ["HIPAA compliant", "Free data migration", "A signed BAA"])
    return f'''<section class="h2-hero" aria-label="Arrow">
<div class="h2-hc"><p class="h2-eye">{E(eyebrow)}</p><h1 class="h2-h1">{E(h1)}</h1><p class="h2-sub">{E(sub)}</p>
<p class="h2-btns"><a class="h2-b h2-go1" href="/demo">Book a demo{ARROW}</a></p>
<ul class="h2-trust">{trust}</ul></div>
<div class="h2-stage">{land("bluff", "(max-width: 900px) 100vw, 1400px", eager=True)}<div class="h2-win"><div class="h2-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
{screen_img("patient", "web", "(max-width: 900px) 94vw, 1180px", eager=True)}</div></div>
</section>'''


LAYERS = [
    ("EMR", "Electronic medical record", "/platform/ehr", "overview", "bloom",
     "Each patient has one chart with their history, medications, labs and visits. The AI scribe drafts the note while you "
     "talk and suggests the codes, and nothing is filed until you confirm it."),
    ("RCM", "Revenue cycle management", "/platform/rcm", "rcm", "meadow",
     "When you sign the note, the claim is already built. Arrow checks eligibility and coding before it goes out, posts the "
     "payment when it comes back, and drafts a fix for every denial."),
    ("CRM", "Patient relationships", "/platform/crm", "crm", "clouds",
     "Calls, texts, email and portal messages arrive in one inbox. The AI receptionist answers the phone, books into your "
     "schedule, and sends recalls and review requests after the visit."),
]


# Dec 22 (Yaniv: "Our EMR rcm CRM was better with this dashboards"): on phones each layer shows its real desktop dashboard
# on the navy panel, cropped past the app's sidebar and running off the right edge so the names and numbers can be read.
# key: (left and top of the crop, as shares of the screen, phone sentence)
PHONE_LAYERS = {
    "EMR": (.157, .118, "The AI scribe drafts the note and codes while you talk, and nothing is filed until you confirm it."),
    "RCM": (.155, .068, "Arrow builds the claim from the signed note, posts the payment, and drafts a fix for every denial."),
    "CRM": (.146, .066, "The AI receptionist answers the phone, and every call, text and email arrives in one inbox."),
}


def dash_card(k, scr):
    from devices import ALT, SHOTS_V
    x, y, _ = PHONE_LAYERS[k]
    src = f"/img/app/{scr}-web"
    return (f'<div class="dcard"><div class="dc-win" style="--x:{x};--y:{y}"><img src="{src}-1600.webp?v={SHOTS_V}" srcset="{src}-1600.webp?v={SHOTS_V} 1600w, {src}-2400.webp?v={SHOTS_V} 2400w" '
            f'sizes="1010px" width="1600" height="1012" alt="Arrow: {E(ALT[scr])}" loading="lazy" decoding="async"></div></div>')


def layers(h2=None, lede=None, was=None):
    """Dec 20, Yaniv ("go back to this three layered stack", ona.health's "One stack, three layers" as the reference):
    the heading and the three layers sit on the left as a list, one open at a time, and the open layer's app window
    sits on its photo on the right. home.js ([data-lys]) moves to the next layer every few seconds until someone picks
    one, and not at all with reduced motion. Without script the first layer stays open and the others still open on tap.
    Dec 20 (later), Yaniv: "it should also work with scroll". home.js now drives the layers from the scroll position:
    on wider screens the section pins while you scroll through the three layers, and on phones the app image stays at
    the top while the layers scroll past it. Tapping a layer scrolls to it.
    Dec 20 (Yaniv: "This is broken", iPhone screenshot): the image held under the menu covered the layer headings on
    phones. At 900px and below (list mode) nothing sticks: each layer shows its own app window above its text.
    Dec 24 (Yaniv: /replace-your-stack should "show in the EMR, CRM, RCM flow we have on the home page"): that page passes
    its own heading and line, and was = {layer: [tools it replaces]}, shown struck out under the layer's paragraph."""
    h2 = h2 or "Arrow is built <span>in three layers.</span>"
    lede = lede or "Your EMR, revenue cycle and patient CRM share one record, so a visit goes from the first call to the paid claim without anyone retyping it."
    gone = lambda k: f'<div class="rsg-was ly-was"><p class="rsg-t">Replaces</p><ul>{"".join(f"<li>{E(t)}</li>" for t in was[k])}</ul></div>' if was else ""
    items = "".join(f'''<li class="ly-i{" on" if i == 0 else ""}">{dash_card(k, scr)}<h3><button type="button" class="ly-b" id="ly-b{i}" aria-expanded="{"true" if i == 0 else "false"}" aria-controls="ly-p{i}" data-i="{i}"><b>{E(k)}</b><span>{E(name)}</span></button></h3>
<div class="ly-d" id="ly-p{i}" role="region" aria-labelledby="ly-b{i}"{"" if i == 0 else " hidden"}><p class="ly-pd">{E(p)}</p><p class="ly-pm">{E(PHONE_LAYERS[k][2])}</p>{gone(k)}<a class="h2-more" href="{u}">See the {E(k)}{ARROW}</a></div></li>''' for i, (k, name, u, scr, ph, p) in enumerate(LAYERS))
    shots = "".join(f'''<div class="ly-s{" on" if i == 0 else ""}" data-i="{i}"{"" if i == 0 else " aria-hidden=\"true\""}>{land(ph, "(max-width: 900px) 100vw, 900px")}<div class="h2-win ly-win">{screen_img(scr + "_l", "web", "(max-width: 900px) 92vw, 720px")}</div></div>''' for i, (k, name, u, scr, ph, p) in enumerate(LAYERS))
    return f'''<section class="h2-sec ly" aria-labelledby="ly-h" data-lys><div class="ly-g">
<div class="ly-l"><h2 id="ly-h">{h2}</h2>
<p class="ly-lede">{E(lede)}</p>
<ol class="ly-list">{items}</ol></div>
<div class="ly-r">{shots}</div></div></section>'''


def rows_list(groups, cls=""):
    cols = ""
    for head, items in groups:
        lis = "".join(f'<li><a href="{u}">{ico(i)}<span>{E(n)}</span>{OUT}</a></li>' for n, u, i in items)
        cols += f'<div class="h2-g"><p class="h2-gh">{E(head)}</p><ul>{lis}</ul></div>'
    return f'<div class="h2-gs{cls}">{cols}</div>'


def platform_list(count):
    groups = [
        ("Front desk", [("AI receptionist", "/platform/ai-receptionist", "phone"), ("Patient inbox and CRM", "/platform/crm", "chat")]),
        ("Clinical", [("Charting and the EMR", "/platform/ehr", "note"), ("AI scribe", "/ai-scribe", "mic"),
                      ("E-prescribing and supplements", "/platform/dispensing", "rx"), ("Ask Anna", "/platform/ai-assistant", "spark")]),
        ("Revenue and the business", [("Claims and denials", "/platform/rcm", "claim"), ("Payments", "/platform/payments", "card"),
                                      ("Finance", "/platform/finance", "chart"), ("Physician payouts", "/features/physician-payouts", "split")]),
    ]
    return f'''<section class="h2-sec h2-plat" aria-labelledby="h2-ph"><div class="h2-w">
<div class="h2-head h2-head-l"><p class="h2-kick">The full platform</p><h2 id="h2-ph">The rest of the practice runs in Arrow too.</h2>
<p>Every part below is included in the same subscription and shares the same patient record and login.</p></div>
{rows_list(groups)}
<p class="h2-all"><a href="/features">See all {count} features{ARROW}</a></p></div></section>'''


def practices_list(n_spec):
    sp = lambda k, n, i: (n, f"/specialties/{k}", i)
    groups = [
        ("Conventional care", [sp("primary-care", "Primary care", "steth"), sp("pediatrics", "Pediatrics", "steth"),
                               sp("behavioral-health", "Behavioral health", "chat"), sp("dermatology", "Dermatology", "spark")]),
        ("Integrative and cash-pay", [sp("functional-medicine", "Functional medicine", "leaf"), sp("concierge-dpc", "Concierge and DPC", "phone"),
                                      sp("med-spa", "Med spa", "spark"), sp("weight-loss", "Weight loss", "chart")]),
        ("Groups and surgery", [("Ortho and dental groups", "/dental-groups", "build"), sp("asc", "Surgery centers", "build"),
                                sp("urgent-care", "Urgent care", "steth")]),
    ]
    return f'''<section class="h2-sec h2-prac" aria-labelledby="h2-sh"><div class="h2-w">
<div class="h2-head h2-head-l"><p class="h2-kick">Who it's for</p><h2 id="h2-sh">Arrow is set up for your kind of practice.</h2>
<p>Each specialty starts with its own templates, codes and visit types, so you don't build them from scratch.</p></div>
{rows_list(groups)}
<p class="h2-all"><a href="/specialties">See all {n_spec} specialties{ARROW}</a></p></div></section>'''


# Dec 20, Yaniv ("then I want this section after the 3", ona.health's "Everything you need to grow your practice"):
# a list of features on the left; the picked one shows its heading, a short paragraph and its real app screen on the
# right. Text comes from features.GROUPS and features.MENU, so it stays true to what's in the app.
# (feature id in features.GROUPS, heading, screen, photo)
TABS = [
    ("scribe", "The note is drafted while you talk with the patient", "rec_hl", "bloom"),
    ("chart", "One chart with the whole patient on it", "overview_hl", "clouds"),
    ("ai-receptionist", "An AI receptionist that answers every call", "calls_hl", "meadow"),
    ("inbox", "Calls, texts and email in one thread per patient", "thread_hl", "ridge"),
    ("scheduling", "Online booking that only offers open slots", "schedule_hl", "bluff"),
    ("e-prescribing", "Prescriptions and refills from the note", "pharmacy_hl", "bloom"),
    ("video-visits", "Video visits with the chart beside the call", "video_hl", "clouds"),
    ("payments", "Copays, cards on file and payment links", "payments_hl", "meadow"),
    ("claims", "Claims built from the signed note", "rcm_hl", "ridge"),
]
TAB_EXTRA = {"e-prescribing": " Arrow sends the prescription through DoseSpot, and the patient's pharmacy fills it."}


def hl_fit(scr):
    from devices import live_bars
    r = hl_ring(scr) + live_bars(scr + "-h")
    return f'<span class="hl-fit">{r}</span>' if r else ""

def phone_screen(scr):
    """Dec 21: on phones a feature shows the app's own phone screen, large enough to read, instead of the desktop one."""
    from devices import ALT, SHOTS_V, live_bars
    n = scr.replace("_hl", "")
    return (f'<div class="ftb-ph"><img src="/img/app/{n}-mob-600.webp?v={SHOTS_V}" srcset="/img/app/{n}-mob-600.webp?v={SHOTS_V} 600w, /img/app/{n}-mob-900.webp?v={SHOTS_V} 900w" '
            f'sizes="76vw" width="900" height="1957" alt="Arrow on a phone: {E(ALT[n])}" loading="lazy" decoding="async">'
            + (f'<span class="lv-fit">{b}</span>' if (b := live_bars(n + "-m")) else "") + '</div>')

def tabs():
    import features as F
    by = {fid: (name, desc, icon) for g in F.GROUPS for fid, name, desc, icon, _u in g[5]}
    btns, panes = "", ""
    for i, (fid, h, scr, ph) in enumerate(TABS):
        name, desc, icon = by[fid]
        on = i == 0
        btns += (f'<li><button type="button" role="tab" class="ftb-t{" on" if on else ""}" id="ftb-t{i}" aria-selected="{"true" if on else "false"}" '
                 f'aria-controls="ftb-p{i}" tabindex="{0 if on else -1}">{F._svg(icon, 20)}<span><b>{E(name)}</b><small>{E(desc + TAB_EXTRA.get(fid, ""))}</small></span></button></li>')
        panes += (f'<div class="ftb-p" role="tabpanel" id="ftb-p{i}" aria-labelledby="ftb-t{i}"{"" if on else " hidden"}>'
                  f'<h3>{E(h)}</h3><p>{E(desc + TAB_EXTRA.get(fid, ""))}</p>'
                  f'<div class="ftb-shot">{land(ph, "(max-width: 900px) 100vw, 860px")}<div class="h2-win ftb-win">{screen_img(scr, "web", "(max-width: 900px) 92vw, 800px")}{hl_fit(scr)}</div>{phone_screen(scr)}</div></div>')
    return f'''<section class="h2-sec ftb" aria-labelledby="ftb-h" data-ftb><div class="h2-w">
<h2 id="ftb-h" class="ftb-h">Everything you need <span>to run your practice.</span></h2>
<div class="ftb-g"><ul class="ftb-l" role="tablist" aria-label="Arrow features">{btns}</ul><div class="ftb-r">{panes}</div></div></div></section>'''


# Dec 20 (later), Yaniv: "make this 6 sections". The home page splits "In the exam room" in two so the list sits in an
# even grid. (title, group on /features for See all, feature ids in that order, the five shown first)
FL_GROUPS = [
    ("Before the visit", "front-desk", None, ["ai-receptionist", "inbox", "scheduling", "intake", "eligibility"]),
    ("In the exam room", "clinical", ["scribe", "chart", "templates", "rooming", "problem-list", "med-rec", "code-status",
                                      "signed-notes", "video-visits", "ask-anna"], ["scribe", "chart", "templates", "video-visits", "ask-anna"]),
    ("Orders and procedures", "clinical", ["e-prescribing", "labs", "imaging", "referrals", "procedures", "surgery"],
     ["e-prescribing", "labs", "imaging", "referrals", "procedures"]),
    ("Between visits", "engagement", None, ["patient-links", "care-plans", "recalls", "drafted-replies", "ccm"]),
    ("Getting paid", "revenue", None, ["payments", "claims", "denials", "coding", "memberships"]),
    ("Running the practice", "operations", None, ["briefing", "tasks", "reports", "inventory", "team"]),
]


def full_list():
    """Dec 20, Yaniv ("I like the full list", ona.health's "The full platform"): every feature by where it sits in the
    practice's day. Each row links to its place on /features.
    Dec 20 (later), Yaniv: "Maybe only first most important 5 of each then see all", then "make this 6 sections".
    Six groups in a grid, five features each, and a See all link to the group on /features.
    Dec 22, Yaniv ("our feature set too"): phones list every feature in each group, one row each (.fl-x are the ones past
    the first five)."""
    import features as F
    by = {it[0]: it for g in F.GROUPS for it in g[-1]}
    gall = {g[0]: [it[0] for it in g[-1]] for g in F.GROUPS}
    def cell(title, gid, ids, top):
        ids = ids or gall[gid]
        rows = "".join(f'<li{"" if fid in top else ' class="fl-x"'}><a href="/features#{fid}">{F._svg(by[fid][3], 19)}<span><b>{E(by[fid][1])}</b><small>{E(F.MENU.get(fid, ""))}</small></span>{OUT}</a></li>' for fid in [*top, *[i for i in ids if i not in top]])
        more = f'<a class="fl-more h2-more" href="/features#{gid}" aria-label="See all {len(ids)} features in {E(title)}">See all {len(ids)}{ARROW}</a>' if len(ids) > len(top) else ""
        return f'<div class="fl-g"><p class="fl-gh"><span>{E(title)}</span><span>{len(ids):02d}</span></p><ul>{rows}</ul>{more}</div>'
    assert sum(len(ids or gall[gid]) for _t, gid, ids, _p in FL_GROUPS) == F.COUNT, "every feature belongs to one home group"
    cells = "".join(cell(*g) for g in FL_GROUPS)
    return f'''<section class="h2-sec fl" aria-labelledby="fl-h"><div class="h2-w">
<div class="fl-head"><div><p class="h2-kick">The full platform</p><h2 id="fl-h">All {F.COUNT} features run in one app, with one login.</h2></div>
<a class="h2-b h2-go1 fl-cta" href="/demo">Book a demo{ARROW}</a></div>
<div class="fl-cols">{cells}</div></div></section>'''


# Dec 20, Yaniv: "put a ribbon on the home page of all the integrations". The partner logos we have files for, the
# same set as the /platform wheel, moving slowly in one line under the hero. The line above says plainly that only
# some are live, and links to /integrations, where each one's status is listed.
# (name, file under /img, width, height, display height in px)
RIBBON = [
    # Dec 20 (Yaniv: "start with medical integrations and scroll through them before all the other vendors").
    # Dec 20 (Yaniv: "if you don't have logo put them off home page for now"): DoseSpot, Stedi, Fullscript and
    # OpenEvidence come back once real logo files are in /img.
    # Dec 20 (Brandfetch reconnected): DoseSpot, Fullscript and OpenEvidence are back with their real logos. Brandfetch
    # has no Stedi wordmark (only its square app icon), so Stedi stays off this line of wordmarks.
    ("DoseSpot", "integrations/dosespot.png", 1725, 411, 28), ("Surescripts", "integrations/surescripts.svg", 182, 48, 22),
    ("Quest Diagnostics", "integrations/quest.png", 206, 67, 30), ("Labcorp", "integrations/labcorp.svg", 196, 52, 22),
    ("Fullscript", "integrations/fullscript.svg", 309, 51, 21), ("OpenEvidence", "integrations/openevidence.svg", 175.51, 31.508, 22),
    ("Zocdoc", "integrations/zocdoc.svg", 195.3, 75, 30),
    # Dec 20 (Yaniv: "prioritize healthcare integrations, not things like brex"): the ribbon is the clinical partners,
    # then only payments and calendars. Payroll, cards and accounting stay on /integrations and the /platform wheel.
    ("Stripe", "integrations/stripe.svg", 468, 222.5, 34), ("Google Calendar", "integrations/google.svg", 139.9, 44, 22),
    ("Microsoft 365", "integrations/microsoft.svg", 604, 129, 19),
]


def ribbon():
    def row(hidden):
        # Each logo is drawn in Arrow navy through its own shape (a CSS mask), so the ribbon keeps to the three brand colours.
        # Partners with no logo file yet (DoseSpot, Stedi) show their name in navy until one is added to /img.
        lis = "".join((f'<li><i style="--m:url(/img/{src}?v=20261209b);width:{round(h * w / hh)}px;height:{h}px"{"" if hidden else f' role="img" aria-label="{E(n)}"'}></i></li>'
                       if src else f'<li><em>{E(n)}</em></li>') for n, src, w, hh, h in RIBBON)
        return f'<ul class="rb-row"{" aria-hidden=\"true\"" if hidden else " aria-label=\"Tools Arrow connects to or plans to connect to\""}>{lis}</ul>'
    return f'''<section class="rb" aria-labelledby="rb-h"><div class="h2-w"><p class="rb-h" id="rb-h">Arrow connects to the tools your practice already uses. <a href="/integrations">View integrations{ARROW}</a></p></div>
<div class="rb-track"><div class="rb-move">{row(False)}{row(True)}</div></div></section>'''


# Dec 21 (later), Yaniv: "dont say it's built ai-native ... point is just look how quickly we heard your feedback and
# iterate". The section now leads with how fast Arrow ships what practices ask for. Earlier note: show that Arrow
# iterates fast and does with AI agents
# the claim work that athenahealth and ModMed staff with people. Every figure comes from git history
# (releases.app_stats: merged pull requests that changed the app's code) and every timeline line from
# releases.RELEASES, so nothing here is invented. Arrow's own layout: stats and a dated timeline on the left, what
# AI-native means for a practice on the right.
AI_NATIVE = [
    ("note", "Codes checked against the patient's plan while the note is drafted",
     "The scribe reads the patient's insurance plan and the payer's rules as it writes, and asks the clinician about "
     "anything the claim will need before the note is signed.", "/blog/payer-aware-ai-scribe"),
    ("claim", "Claims sent and denials worked by AI agents",
     "Arrow builds the claim from the signed note, scrubs it and sends it through Stedi. When a denial comes back, it "
     "sorts it by reason and drafts the appeal, and the IDR desk prepares out-of-network disputes.", "/platform/rcm"),
    ("chat", "Patients' own AI assistants can book visits with you",
     "Assistants such as ChatGPT, Gemini and Siri can find open times and book through Arrow's booking API, within "
     "your rules for visit types, deposits and new-patient intake. Arrow's own agents book by phone and text too.", "/platform/ai-receptionist"),
    ("split", "New connections added in weeks",
     "Claims run through Stedi, prescriptions through DoseSpot and lab orders to Quest and Labcorp, all over their "
     "APIs, so each new connection is a short project for our team.", "/integrations"),
    ("spark", "Nothing to install, and every update reaches you the day it ships",
     "Arrow runs in the cloud on HIPAA-eligible hosting, with a BAA signed for every practice.", "/security"),
]

def ai_native():
    import datetime
    from releases import RELEASES, app_stats
    st = app_stats()
    d = lambda s: datetime.date.fromisoformat(s).strftime("%b %-d")
    tl = "".join(f'<li><time datetime="{day}">{d(day)}</time><p>{E(t)}</p></li>' for day, _g, t, _n in RELEASES[:6])
    rows = "".join(f'<li><a class="an-i" href="{u}">{ico(k)}<span><b>{E(h)}</b><span>{E(p)}</span></span></a></li>'
                   for k, h, p, u in AI_NATIVE)
    since = st["since"].strftime("%B %-d")
    return f'''<section class="h2-sec an" aria-labelledby="an-h"><div class="h2-w">
<div class="h2-head h2-head-l"><p class="h2-kick">How we build</p><h2 id="an-h">Tell us what your practice needs, <span>and we&rsquo;ll usually ship it within days.</span></h2>
<p>We update Arrow almost every day. The numbers and dates below come straight from our release history.</p></div>
<div class="an-g"><div class="an-l">
<div class="an-st"><p><b>{st["count"]}</b><span>updates to the Arrow app since {since}</span></p><p><b>{st["ship_days"]} of {st["span"]}</b><span>days with at least one update</span></p></div>
<div class="an-tl"><p class="an-tlh">Recent changes in the app</p><ol>{tl}</ol><a class="h2-more" href="/releases">All release notes{ARROW}</a></div>
</div><ul class="an-list">{rows}</ul></div></div></section>'''
