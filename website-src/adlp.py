"""Pieces for the pages Arrow's ads link to (Dec 17, Yaniv: every ad landing page should make booking a demo easy
and say what Arrow does in that page's own context).

- proof(): three true facts under the hero buttons, close to the first "Book a demo".
- cta_row(): a short booking row placed after each major section, so the next step is never a long scroll away.
- scribe_page(): /ai-scribe, the landing page for the "AI scribe" ad group (searches like "ai medical scribe" and
  "ambient clinical documentation"), which used to land on the general EHR page.

Every "Book a demo" link here goes to /demo, which book.js opens as the instant-times booking window.
Copy follows docs/copy-style.md. Only facts that are live today: no quotes, logos or numbers we can't show."""
import html

E = html.escape

def _chk():
    import lp
    return lp.si("check", "ok")

# The default facts: the three things a buyer asks before booking, all true for every workspace today.
FACTS = ("A signed BAA with every practice", "Your data moved over for free", "$249 per clinician a month")

def proof(facts=FACTS):
    items = "".join(f"<li>{_chk()}{E(f)}</li>" for f in facts)
    return f'<ul class="ad-proof" aria-label="What every practice gets">{items}</ul>'

def cta_row(h, p, where="row"):
    """A quiet booking row: one sentence on what the walkthrough shows, then the button. where names it in analytics."""
    import lp
    return (f'<section class="ad-row" data-cta="{E(where)}"><div class="ad-rc"><div class="ad-rt"><h2>{E(h)}</h2><p>{E(p)}</p></div>'
            f'<p class="ad-rb"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">or start a free trial</a></p></div></section>')

SCRIBE_FAQ = [
    ("What is an ambient AI scribe?", "An ambient scribe listens to the visit, with the patient's consent, and drafts a structured note in your template. In Arrow it also suggests codes and queues orders, and the clinician reviews and signs everything."),
    ("Does the scribe file anything on its own?", "No. The draft note, the codes and the orders all wait for the clinician. Nothing is filed, ordered or sent until you accept it and sign."),
    ("Can I use my own templates?", "Yes. Arrow comes with templates for each specialty, and you can edit them or build your own. The scribe writes into whichever template the visit uses."),
    ("Which note formats does it write?", "SOAP, APSO, annual physical, procedure, phone, telehealth, BIRP and DAP for therapy, and SBAR for handoffs. Switch formats on the draft and the content moves into the new sections."),
    ("Do I need a separate EHR?", "No. The scribe is part of Arrow's EHR, so the signed note is already on the chart and the codes are already on the claim. If you're switching, our team moves your data for free."),
    ("What does it cost?", "The scribe is included in Arrow's $249 per clinician a month, with no per-note or per-visit fees."),
]

def scribe_page(g):
    """/ai-scribe. g is build.py's globals(), for page(), screen(), land(), scribe_demo() and the shared parts."""
    import lp, dictate, charting
    page, screen, land, ctaband = g["page"], g["screen"], g["land"], g["ctaband"]
    faq = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in SCRIBE_FAQ)
    steps = [("person", "You see the patient", "Tap record once the patient agrees. Talk the way you normally do, in the room or on a video visit."),
             ("doc", "The note is drafted in your template", "Subjective, exam, assessment and plan are filled in from what was said, with the problem list and medicines checked against the chart."),
             ("hash", "Codes and orders wait for you", "Arrow suggests the visit and diagnosis codes and queues the labs and prescriptions you talked about."),
             ("check", "You review and sign", "Edit anything, accept what's right and sign. The claim is built from the signed note, so nobody re-keys the codes.")]
    cards = "".join(f'<li class="sx-g sx-st">{lp.si(i, "bill tile")}<small>Step {n}</small><b>{E(h)}</b><span>{E(t)}</span></li>' for n, (i, h, t) in enumerate(steps, 1))
    body = f'''
<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/platform/ehr">AI EHR</a><span>/</span>AI scribe</p>
<h1 class="sx-h1">An AI medical scribe that writes the note while you talk</h1>
<p class="sx-sub">Arrow's ambient scribe listens to the visit with the patient's consent and drafts the note in your template. It's built into Arrow's EHR, so the codes go straight to the claim once you sign.</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p>
{proof(("Nothing is filed until a clinician signs", "Included in $249 per clinician a month", "A signed BAA with every practice"))}</div>
<div class="sx-stage sx-photo">{land("ridge", eager=True)}{screen("visit", "(max-width: 900px) 94vw, 1100px", "win")}</div></section>
{dictate.section()}
{cta_row("See the scribe write a visit from your specialty", "In a 30-minute walkthrough we run a sample visit in your template and show you the note, the codes and the claim it builds.", "scribe_after_demo")}
<section class="sx-sec"><div class="sx-head"><h2>What happens in a visit</h2><p>The scribe drafts and suggests. The clinician makes every call and signs.</p></div><ol class="sx-grid sx-stages">{cards}</ol></section>
{charting.section()}
{cta_row("Bring your templates to the walkthrough", "Send us a note you wrote last week and we'll show you the same visit drafted by Arrow.", "scribe_after_steps")}
<section class="sx-sec sx-faq"><h2>AI scribe questions</h2><div class="faq">{faq}</div></section>
{ctaband("See the scribe draft a note in your own template.", art="platform")}'''
    d = "Arrow's ambient AI medical scribe drafts the note in your template while you talk, suggests codes and queues orders for you to sign. Built into the EHR, included in $249 per clinician a month."
    page("/ai-scribe", f"AI medical scribe built into your EHR | {g['BRAND']}", body, d,
         ld=[g["app_ld"](f"{g['BRAND']} AI scribe", d, "/ai-scribe", ["Ambient note drafting in your template", "Code suggestions", "Orders queued for review", "Clinician signs everything"], "Ambient AI medical scribe")],
         crumbs=[("Platform", "/platform"), ("AI EHR", "/platform/ehr"), ("AI scribe", "/ai-scribe")], priority=0.9)
