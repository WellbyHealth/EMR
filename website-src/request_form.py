"""A plain demo-request form that works with no JavaScript, for people and for AI agents acting for them.

It posts straight to /api/lead as an ordinary HTML form. The API answers a form post with a plain confirmation page
(and JSON clients with JSON), so a browser agent, a text-only agent or a person with scripts off can all finish it.
The Book a demo dialog (book.py) stays the main path for people; this is the dependable one.
"""
from html import escape as E

from content import SPECIALTIES

CAL_LINK = "https://runonarrow.com/demo"  # our own booker, same as api/_mail.js (it follows the closed dates in api/booking.js)

def _f(id_, label, inp, hint="", full=True):
    h = f'<small class="muted" id="{id_}-hint">{hint}</small>' if hint else ""
    return f'<div class="field{" full" if full else ""}"><label for="{id_}">{label}</label>{inp}{h}</div>'

def request_form(site="", p="rq"):
    """The form. `site` marks which site sent it (\"surgery\" on surgery.runonarrow.com)."""
    opts = "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    hidden = '<input type="hidden" name="type" value="demo"><input type="hidden" name="via" value="request-form">'
    if site: hidden += f'<input type="hidden" name="site" value="{E(site)}">'
    fields = "".join([
        _f(f"{p}-first", "First name", f'<input id="{p}-first" name="first" required autocomplete="given-name">', full=False),
        _f(f"{p}-last", "Last name", f'<input id="{p}-last" name="last" required autocomplete="family-name">', full=False),
        _f(f"{p}-email", "Work email", f'<input id="{p}-email" name="email" type="email" required autocomplete="email" inputmode="email" spellcheck="false">'),
        _f(f"{p}-practice", "Practice name or website", f'<input id="{p}-practice" name="practice" required autocomplete="organization" placeholder="Lakeside Dermatology, or lakesidederm.com">'),
        _f(f"{p}-spec", "Specialty", f'<select id="{p}-spec" name="specialty" required><option value="">Choose one</option>{opts}<option value="other">Something else</option></select>'),
        _f(f"{p}-phone", 'Phone <span class="muted">(optional)</span>', f'<input id="{p}-phone" name="phone" type="tel" autocomplete="tel">', full=False),
        _f(f"{p}-prov", 'Clinicians <span class="muted">(optional)</span>', f'<input id="{p}-prov" name="providers" inputmode="numeric" placeholder="e.g. 4">', full=False),
        _f(f"{p}-times", 'Times that work <span class="muted">(optional)</span>',
           f'<textarea id="{p}-times" name="preferred_times" rows="3" aria-describedby="{p}-times-hint" placeholder="e.g. Wed Jan 20, 10 am to noon Eastern; or any weekday afternoon"></textarea>',
           "A few days and times, with your time zone. We confirm one by email within one business day."),
        _f(f"{p}-cur", "Systems you use today", f'<input id="{p}-cur" name="current" required placeholder="EHR and billing, e.g. athenahealth, Kareo">'),
        _f(f"{p}-src", 'How did you hear about us? <span class="muted">(optional)</span>', f'<input id="{p}-src" name="source" placeholder="Facebook, a colleague, Google…">'),
        _f(f"{p}-notes", 'Anything we should know <span class="muted">(optional)</span>', f'<textarea id="{p}-notes" name="notes" rows="3"></textarea>'),
    ])
    return f'''<div class="formcard"><form class="stack" action="/api/lead" method="post" accept-charset="utf-8" aria-label="Request a demo">
<div hidden><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></div>{hidden}
<div class="fgrid">{fields}</div>
<button class="btn btn-cta" type="submit">Request my demo</button>
<p class="muted">30 minutes on Google Meet with a product expert. By sending this you agree to our <a href="/privacy">Privacy Policy</a>.</p>
</form></div>'''

def request_body(site="", lead_line=""):
    lead_line = lead_line or "Fill in this short form and we'll confirm a time by email. It works without JavaScript, so assistants and AI agents booking for someone can use it too."
    return f'''<section class="phead formpage"><div class="wrap" style="align-items:start">
<div class="stack"><h1 class="form-h1">Request a demo</h1><p class="lead">{lead_line}</p>
<p>Rather pick a slot yourself? <a href="/demo">Open our booking calendar</a>.</p>
<p class="muted">Agents and developers: the same request can be sent as JSON to <code>/api/lead</code>. See <a href="/openapi.json">the API description</a>.</p></div>
{request_form(site)}
</div></section>'''

# schema.org: booking a demo is an action an agent can take on this site.
def reserve_action_ld(site_url):
    return {"@context": "https://schema.org", "@type": "Service", "@id": site_url + "/demo#service", "name": "Arrow AI product demo",
            "description": "A free 30-minute live walkthrough of Arrow AI on Google Meet with a product expert.",
            "provider": {"@id": "https://runonarrow.com/#org"}, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
            "potentialAction": [
                {"@type": "ReserveAction", "name": "Request a demo",
                 "target": {"@type": "EntryPoint", "urlTemplate": site_url + "/api/lead", "httpMethod": "POST",
                            "encodingType": "application/json", "contentType": "application/json",
                            "actionPlatform": ["https://schema.org/DesktopWebPlatform", "https://schema.org/MobileWebPlatform"]},
                 "result": {"@type": "Reservation", "name": "Arrow AI demo request"}},
                {"@type": "ReserveAction", "name": "Request a demo (web form)", "target": site_url + "/demo/request"},
                {"@type": "ScheduleAction", "name": "Pick a demo time", "target": CAL_LINK},
            ]}
