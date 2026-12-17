"""Book-a-demo booker: one small window, Arrow's brand panel beside the open times, visible right away.
Every "Book a demo" link opens it as a dialog; the /demo page shows the same window inline (assets/book.js wires
both). The visitor clicks a time and Google's own short form asks for name and email, then sends the invite and the
Meet link; Google Calendar notifies the team of every booking."""
import html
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

CHECKS = _icon("M5 10.5l3 3 7-7")

# Dec 17 (Yaniv, with ona.health's two-panel booking window as the reference: "use best in class research on conversions"):
# a brand panel on the left that answers "what am I signing up for" (30 min, Meet, time zone, what you get), and the
# booking steps on the right. Time first (the low-commitment step, and what Yaniv asked for: see what's open right away),
# then a short details step: three required fields, the rest optional, plus "Add guests" so the visitor can bring the
# colleagues who decide with them.
WHY = ("A live walkthrough on your own workflows", "Your data migrated for you, free", "Live on your date, with training for every role")

def booker(p="bk", inline=False):
    """One small window: Arrow's brand panel, then the booking steps (Arrow's picker on /api/booking, or Google's
    booking page until that is switched on). p prefixes the ids so the /demo page and the dialog can share a page."""
    close = "" if inline else f'<button type="button" class="bk-x" data-bk-close aria-label="Close">{CLOSE}</button>'
    why = "".join(f"<li>{CHECKS}{E(w)}</li>" for w in WHY)
    return f'''<div class="bk-card">
<aside class="bk-side"><div class="bk-logo">{word_svg("bk-wm")}<span class="sr">Arrow</span></div>
<p class="bk-eye">Book a demo</p><h2 class="bk-h fh" id="{p}-title" tabindex="-1">See your practice run on Arrow</h2>
<ul class="bk-meta" id="{p}-desc"><li>{CLOCK}30 min</li><li>{VIDEO}Google Meet</li><li class="bk-tzw">{GLOBE}<span data-bk-tz>Your local time</span></li></ul>
<ul class="bk-why">{why}</ul></aside>
<section class="bk-main"><div class="bk-top"><p class="bk-steps" data-bk-steps hidden><span class="bk-pips" aria-hidden="true"><i></i><i></i></span><span data-bk-stepl>Step 1 of 2</span></p>{close}</div>
<div class="bk-calwrap"><div class="bkn" data-bk-native hidden></div><div class="bk-load" data-bk-load aria-hidden="true"><span class="bk-spin"></span>Loading open times\u2026</div><iframe data-bk-cal data-src="{CAL_EMBED}" title="Open demo times, by Google Calendar" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
<div class="bk-foot" data-bk-alt><p class="bk-calalt">Pick a time, then add a few details about your practice. Calendar not loading? <a href="{CAL_LINK}" target="_blank" rel="noopener">Open it in a new tab</a>.</p></div></section>
</div>'''

def book_modal():
    """The dialog's markup, shipped inert inside a <template> on every page."""
    return f'<template id="bk-tpl"><div class="bk" id="bk" role="dialog" aria-modal="true" aria-labelledby="bk-title" aria-describedby="bk-desc"><div class="bk-scrim" data-bk-close></div>{booker("bk")}</div></template>'

def book_inline():
    """The same booker, laid out in the /demo page instead of a dialog."""
    return f'<div class="bk bk-inline" data-bk-inline>{booker("bkp", inline=True)}</div>'
