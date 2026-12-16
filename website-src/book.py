"""Book-a-demo booker: Arrow's Google Calendar booking page, open times visible right away, with optional details beside it.
Every "Book a demo" link opens it as a dialog; the /demo page shows the same booker inline (assets/book.js wires
both). Google's own page asks for name and email after a time is picked, and sends the invite and Meet link. When the
visitor also gives a work email here, the details go to /api/lead (Lightfield, plus the team@ email)."""
import html
from content import SPECIALTIES
from brand import word_svg

E = lambda s: html.escape(str(s), quote=True)

# Arrow's Google Calendar appointment schedule ("Arrow AI Demo"). CAL_LINK is the short link
# Google gives out; CAL_EMBED is the same page in its embeddable form.
CAL_LINK = "https://calendar.app.google/VtLWgHyG8BKoxRLBA"
CAL_EMBED = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1bKcvzU-IDw3U2bSGVfmYVwTJ6Uqs2Bhsy63B7Vd07FcaljEO0Wm08CAhrK_Xu6022HJoJqRb5?gv=true"

def _icon(d):
    return f'<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="{d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'

CLOCK = _icon("M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM10 6v4l2.5 1.6")
VIDEO = _icon("M3 6.5A1.5 1.5 0 0 1 4.5 5h7A1.5 1.5 0 0 1 13 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 13.5v-7ZM13 9l4-2.5v7L13 11")
GLOBE = _icon("M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM2.5 10h15M10 2.5c2 2 3 4.6 3 7.5s-1 5.5-3 7.5c-2-2-3-4.6-3-7.5s1-5.5 3-7.5Z")
CLOSE = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'

def _field(id_, label, inp, req=False, full=False):
    opt = "" if req else ' <span class="bk-opt">(optional)</span>'
    return f'<div class="bk-f{" bk-full" if full else ""}"><label for="{id_}">{E(label)}{opt}</label>{inp}<p class="bk-err" id="{id_}-err" hidden></p></div>'

def booker(p="bk", inline=False):
    """One window: Arrow's Google Calendar booking page, open and live from the first moment, with a short
    intro on the left and three optional questions under it (stacked on phones: intro, calendar, questions).
    Nothing is required and nothing shows an error before the visitor types. p prefixes the ids so the /demo
    page and the dialog can share a page."""
    specs = ('<option value="">Choose one</option>' + "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
             + '<option value="other">Something else</option>')
    inp = lambda f, name, extra="": f'<input id="{p}-{f}" name="{name}" {extra}>'
    fields = (
        _field(f"{p}-email", "Work email", inp("email", "email", 'type="email" autocomplete="email" inputmode="email" spellcheck="false" placeholder="name@practice.com"'), full=True)
        + _field(f"{p}-practice", "Practice name", inp("practice", "practice", 'autocomplete="organization"'), full=True)
        + _field(f"{p}-spec", "Specialty", f'<select id="{p}-spec" name="specialty" data-bk-spec>{specs}</select>', full=True)
    )
    title = "Your demo" if inline else "Book a demo"
    close = "" if inline else f'<button type="button" class="bk-x" data-bk-close aria-label="Close">{CLOSE}</button>'
    return f'''<div class="bk-card">{close}
<div class="bk-head"><div class="bk-logo">{word_svg("bk-wm")}<span class="sr">Arrow</span></div>
<h2 class="bk-h" id="{p}-title" tabindex="-1">{title}</h2>
<p class="bk-sub" id="{p}-desc">A live look at Arrow, set up around how your practice runs.</p>
<ul class="bk-meta"><li>{CLOCK}30 minutes</li><li>{VIDEO}Google Meet</li><li>{GLOBE}<span data-bk-tz>Your local time</span></li></ul>
<ol class="bk-steps"><li><span><b>Pick an open time</b> on the calendar.</span></li><li><span><b>Add your name and email.</b> Google sends the invite and Meet link.</span></li></ol></div>
<form class="bk-form" novalidate aria-labelledby="{p}-opt-h"><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<h3 class="bk-opt-h" id="{p}-opt-h">Tailor your demo <span class="bk-opt">(optional)</span></h3>
<p class="bk-opt-p">Tell us about your practice and we\u2019ll set the demo up around it.</p>
<div class="bk-grid">{fields}</div>
<p class="bk-legal">By booking you agree to our <a href="/privacy">Privacy Policy</a>.</p>
</form>
<div class="bk-calcol"><div class="bk-calwrap"><div class="bk-load" data-bk-load aria-hidden="true"><span class="bk-spin"></span>Loading open times\u2026</div><iframe data-bk-cal data-src="{CAL_EMBED}" title="Open demo times, by Google Calendar" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
<p class="bk-calalt">Calendar not loading? <a href="{CAL_LINK}" target="_blank" rel="noopener">Open it in a new tab</a>.</p></div>
</div>'''

def book_modal():
    """The dialog's markup, shipped inert inside a <template> on every page."""
    return f'<template id="bk-tpl"><div class="bk" id="bk" role="dialog" aria-modal="true" aria-labelledby="bk-title" aria-describedby="bk-desc"><div class="bk-scrim" data-bk-close></div>{booker("bk")}</div></template>'

def book_inline():
    """The same booker, laid out in the /demo page instead of a dialog."""
    return f'<div class="bk bk-inline" data-bk-inline>{booker("bkp", inline=True)}</div>'
