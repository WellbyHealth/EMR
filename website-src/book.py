"""Book-a-demo booker: one small window with Arrow's Google Calendar booking page, open times visible right away.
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

def booker(p="bk", inline=False):
    """One small window: a slim Arrow title bar over Google's booking page, live from the first moment.
    The visitor clicks an open time, adds name and email in Google's short form, and books.
    p prefixes the ids so the /demo page and the dialog can share a page."""
    close = "" if inline else f'<button type="button" class="bk-x" data-bk-close aria-label="Close">{CLOSE}</button>'
    return f'''<div class="bk-card">
<div class="bk-bar"><div class="bk-logo">{word_svg("bk-wm")}<span class="sr">Arrow</span></div>
<h2 class="bk-h" id="{p}-title" tabindex="-1">Book a demo</h2>
<p class="bk-sub" id="{p}-desc"><span>{CLOCK}30 min</span><span>{VIDEO}Google Meet</span><span class="bk-tzw">{GLOBE}<span data-bk-tz>Your local time</span></span></p>{close}</div>
<div class="bk-calwrap"><div class="bkn" data-bk-native hidden></div><div class="bk-load" data-bk-load aria-hidden="true"><span class="bk-spin"></span>Loading open times\u2026</div><iframe data-bk-cal data-src="{CAL_EMBED}" title="Open demo times, by Google Calendar" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
<p class="bk-calalt" data-bk-alt>Pick a time, then add your name and email. Calendar not loading? <a href="{CAL_LINK}" target="_blank" rel="noopener">Open it in a new tab</a>.</p>
</div>'''

def book_modal():
    """The dialog's markup, shipped inert inside a <template> on every page."""
    return f'<template id="bk-tpl"><div class="bk" id="bk" role="dialog" aria-modal="true" aria-labelledby="bk-title" aria-describedby="bk-desc"><div class="bk-scrim" data-bk-close></div>{booker("bk")}</div></template>'

def book_inline():
    """The same booker, laid out in the /demo page instead of a dialog."""
    return f'<div class="bk bk-inline" data-bk-inline>{booker("bkp", inline=True)}</div>'
