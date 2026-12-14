"""Book-a-demo dialog: a two-step sheet that every "Book a demo" link opens (assets/book.js wires it up).
Step 1: a few questions about the practice. Step 2: Arrow's Google Calendar booking page, embedded, to pick a time
(Google sends the invite and the Meet link). It posts to /api/lead like the /demo page, which stays as
the no-JavaScript fallback and the page that search results land on."""
import html
from content import SPECIALTIES
from brand import word_svg

E = lambda s: html.escape(str(s), quote=True)

# Arrow's Google Calendar appointment schedule ("Arrow AI Demo"). CAL_LINK is the short link
# Google gives out; CAL_EMBED is the same page in its embeddable form.
CAL_LINK = "https://calendar.app.google/VtLWgHyG8BKoxRLBA"
CAL_EMBED = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1bKcvzU-IDw3U2bSGVfmYVwTJ6Uqs2Bhsy63B7Vd07FcaljEO0Wm08CAhrK_Xu6022HJoJqRb5?gv=true"

# Only things the site already promises elsewhere (content.OFFERS, /switch, /security).
PERKS = ["Live walkthrough with a product expert", "Free data migration, done by our team", "Signed BAA with every workspace"]

def _icon(d):
    return f'<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="{d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'

CLOCK = _icon("M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM10 6v4l2.5 1.6")
VIDEO = _icon("M3 6.5A1.5 1.5 0 0 1 4.5 5h7A1.5 1.5 0 0 1 13 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 13.5v-7ZM13 9l4-2.5v7L13 11")
GLOBE = _icon("M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM2.5 10h15M10 2.5c2 2 3 4.6 3 7.5s-1 5.5-3 7.5c-2-2-3-4.6-3-7.5s1-5.5 3-7.5Z")
CLOSE = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'

def _field(id_, label, inp, req=False, full=False):
    opt = "" if req else ' <span class="bk-opt">(optional)</span>'
    star = '<span class="bk-req" aria-hidden="true">*</span>' if req else ""
    return f'<div class="bk-f{" bk-full" if full else ""}"><label for="{id_}">{E(label)}{star}{opt}</label>{inp}<p class="bk-err" id="{id_}-err" hidden></p></div>'

def book_modal():
    """The dialog's markup, shipped inert inside a <template> on every page."""
    specs = '<option value="">Choose one</option>' + "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    provs = "".join(f"<option>{p}</option>" for p in ["1", "2–5", "6–15", "16–50", "50+"])
    inp = lambda id_, name, extra="": f'<input id="{id_}" name="{name}" {extra}>'
    step1 = (
        _field("bk-name", "Full name", inp("bk-name", "name", 'required autocomplete="name"'), req=True)
        + _field("bk-email", "Work email", inp("bk-email", "email", 'type="email" required autocomplete="email" inputmode="email"'), req=True)
        + _field("bk-phone", "Phone", inp("bk-phone", "phone", 'type="tel" autocomplete="tel" placeholder="(555) 555-0123"'))
        + _field("bk-source", "How you heard about us", inp("bk-source", "source", 'placeholder="A colleague, search, a podcast…"'))
        + _field("bk-practice", "Practice name", inp("bk-practice", "practice", 'required autocomplete="organization"'), req=True, full=True)
        + _field("bk-spec", "Specialty", f'<select id="bk-spec" name="specialty">{specs}</select>')
        + _field("bk-prov", "Providers", f'<select id="bk-prov" name="providers">{provs}</select>')
        + _field("bk-current", "What you use today", inp("bk-current", "current", 'placeholder="EHR, billing, phones, scheduling…"'), full=True)
        + _field("bk-notes", "Anything we should know", '<textarea id="bk-notes" name="notes" rows="3" maxlength="600" placeholder="What you want to see, timing, how many locations…"></textarea>', full=True)
    )
    perks = "".join(f"<li>{E(p)}</li>" for p in PERKS)
    return f'''<template id="bk-tpl"><div class="bk" id="bk" role="dialog" aria-modal="true" aria-labelledby="bk-title" aria-describedby="bk-desc">
<div class="bk-scrim" data-bk-close></div>
<div class="bk-card">
<aside class="bk-side">
<div class="bk-logo">{word_svg("bk-wm")}<span class="sr">Arrow</span></div>
<p class="bk-pitch" id="bk-desc">A live look at Arrow, set up around how your practice runs.</p>
<ul class="bk-meta"><li>{CLOCK}30 minutes</li><li>{VIDEO}Video call, link sent by email</li><li>{GLOBE}<span data-bk-tz>Your local time</span></li></ul>
<ul class="bk-perks">{perks}</ul>
</aside>
<div class="bk-main">
<div class="bk-top"><button type="button" class="bk-x" data-bk-close aria-label="Close">{CLOSE}</button></div>
<form class="bk-form" novalidate><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<section class="bk-pane" data-bk-pane="1"><h2 class="bk-h" id="bk-title" tabindex="-1">Tell us about your practice</h2><div class="bk-grid">{step1}</div>
<label class="bk-cb"><input type="checkbox" name="callback" value="1" data-bk-callback> Call me instead, I'd rather talk first</label></section>
<section class="bk-pane bk-cal" data-bk-pane="2" hidden><h2 class="bk-h" tabindex="-1">Pick a time</h2>
<p class="bk-sub">Choose a slot below. Google Calendar sends the invite with the video link to the email you book with.</p>
<div class="bk-calwrap"><iframe data-bk-cal data-src="{CAL_EMBED}" title="Arrow demo times, by Google Calendar" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
<p class="bk-sub bk-calalt">Calendar not loading? <a href="{CAL_LINK}" target="_blank" rel="noopener">Open it in a new tab</a>.</p></section>
<section class="bk-pane bk-done" data-bk-pane="3" hidden><div class="bk-ok" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 10.5 3.2 3L15 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<h2 class="bk-h" tabindex="-1">We'll call you</h2><p class="bk-sub">Thanks, we have your details. Someone from our team will call you to find a time, or email you at <b data-bk-who></b>.</p>
<p class="bk-sub">While you wait, you can <a href="/try">click through the demo app</a>.</p></section>
<div class="bk-foot"><p class="bk-legal" data-bk-legal>By continuing you agree to our <a href="/privacy">Privacy Policy</a>.</p>
<p class="bk-err bk-err-send" data-bk-senderr role="alert" hidden></p>
<button type="submit" class="bk-go" data-bk-go><span data-bk-golabel>Next: pick a time</span>{ARROW}</button>
<button type="button" class="bk-go" data-bk-close data-bk-donebtn hidden>Done</button></div>
</form></div></div></div></template>'''
