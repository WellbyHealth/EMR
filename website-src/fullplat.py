"""The whole platform at a glance: every Arrow tool as an icon, a name and one line, grouped by where it fits in the
practice's day. Shown on the home page under the hero and on /platform.

Rules for this list:
- Only tools that are in the Arrow app today (many run on sample data until their partner connects; see the app's
  Settings > Integrations page), or ones marked soon=True, which show a "Coming soon" tag.
- Each row links to the page that covers it.
- Arrow's own wording. Icons are drawn for Arrow (24x24 line icons, see pgrid.I)."""
from html import escape as E
from pgrid import I as PI

ICON = dict(PI)
ICON.update({
 "cal": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h3M13.5 14h3M7.5 17.5h3"/>',
 "chart": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
 "template": '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 "video": '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/>',
 "or": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.5l3 2"/>',
 "spark": '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
 "leaf": '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l8-8"/>',
 "star": '<path d="M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z"/>',
 "hash": '<path d="M9 3L7 21M17 3l-2 18M4 8.5h16M3.5 15.5h16"/>',
 "repeat": '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
 "split": '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M9 5.5v13M15 5.5v13"/>',
 "tap": '<circle cx="12" cy="12" r="9.5"/><path d="M8.8 10.2a2.6 2.6 0 0 1 0 3.6M11.6 8.3a5.6 5.6 0 0 1 0 7.4M14.4 6.6a8.4 8.4 0 0 1 0 10.8"/>',
 "bill": '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
 "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
 "sync": '<path d="M20 11a8 8 0 0 0-14.3-4.9M4 13a8 8 0 0 0 14.3 4.9"/><path d="M5 3v4h4M19 21v-4h-4"/>',
 "inbox": '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
 "image": '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 16l5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="8.5" r="1.3"/>',
 "careplan": '<path d="M8 4h8v3H8z"/><path d="M16 5.5h2a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1h2"/><path d="M8.5 13l2.2 2.2 4.8-4.7"/>',
 "caretime": '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 3h4"/>',
 "journal": '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M6 3v18M9.5 8h5M9.5 11.5h5"/>',
 "fax": '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
 "referral": '<path d="M4 12h12M12 7l5 5-5 5"/><path d="M20 4v16"/>',
 "team": '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.5-3.6 3-5.6 6-5.6s5.5 2 6 5.6"/><path d="M16 5a3 3 0 0 1 0 6M18 14.6c1.7.7 2.8 2.6 3 5.4"/>',
 "lock": '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11M12 15v2"/>',
 "timesheet": '<rect x="3.5" y="4" width="17" height="17" rx="2"/><path d="M3.5 9h17M8 2.5v3M16 2.5v3"/><path d="M12 12.5v3l2 1.2"/>',
})

# (key, group name, tone) tone picks the icon tile colour from the brand's item-kind palette
GROUPS = [
 ("before", "Before the visit", "sky"),
 ("room", "In the room", "note"),
 ("between", "Between visits", "ok"),
 ("paid", "Getting paid", "bill"),
 ("ops", "Running the practice", "warn"),
]

# group: [(name, one line, icon, link, soon)]
TOOLS = {
 "before": [
  ("AI receptionist", "Answers the phone, books the visit, flags what's urgent.", "agent", "/platform/ai-receptionist", False),
  ("Chat agent", "Answers website chats and books on the spot.", "chat", "/platform/ai-assistant", False),
  ("Online booking", "Patients pick a time from your live calendar.", "booking", "/platform/ehr", False),
  ("Zocdoc and marketplaces", "Bookings from Zocdoc land on your calendar.", "booking", "/integrations", False),
  ("Scheduling", "Calendars for every provider and room, with a waitlist.", "cal", "/platform/ehr", False),
  ("Reminders", "Visits confirmed ahead and no-shows followed up.", "noshow", "/platform/crm", False),
  ("One inbox", "Texts, WhatsApp, email, calls and secure messages, per patient.", "inbox", "/platform/crm", False),
  ("Intake and consent", "Forms and signatures done on the patient's phone.", "consent", "/platform/crm", False),
  ("Eligibility checks", "Coverage confirmed before the patient walks in.", "elig", "/platform/rcm", False),
 ],
 "room": [
  ("Patient chart", "History, meds, problems and results on one timeline.", "chart", "/platform/ehr", False),
  ("Ambient scribe", "Record the visit, then review the drafted note.", "scribe", "/platform/ehr", False),
  ("Note templates", "Specialty templates you can make your own.", "template", "/platform/ehr", False),
  ("Orders and labs", "Send orders and see results flagged in the chart.", "labs", "/platform/ehr", False),
  ("E-prescribing", "Prescriptions and refill requests from the note.", "erx", "/platform/dispensing", False),
  ("Surgery centers", "Case board, chart prep and preference cards.", "or", "/specialties/asc", False),
  ("Video visits", "Telehealth that starts from the calendar.", "video", "/platform/ehr", False),
  ("Imaging orders", "Sent to the imaging center, read when the report is back.", "image", "/platform/ehr", False),
  ("Referrals and faxes", "Faxes filed to the chart, referrals tracked to the consult note.", "fax", "/platform/ehr", False),
 ],
 "between": [
  ("Patient links", "Booking, intake, notes and payments by text. Nothing to download.", "portal", "/platform/crm", False),
  ("Recalls", "Patients who are due, reached on the channel they use.", "recall", "/platform/crm", False),
  ("Drafted replies", "Arrow writes the answer, your team sends it.", "spark", "/platform/crm", False),
  ("Supplement protocols", "Plans sent from the chart and paid from a link.", "leaf", "/platform/dispensing", False),
  ("Auto-ship refills", "Repeat orders that ship on their own schedule.", "autoship", "/platform/dispensing", False),
  ("Reviews", "Happy patients asked for a review at the right time.", "star", "/platform/crm", False),
  ("Care plans and CCM", "Goals shared with the patient, care time counted toward CCM.", "careplan", "/platform/ehr", False),
 ],
 "paid": [
  ("Coding from the note", "CPT and ICD-10 suggested, with the reason shown.", "hash", "/platform/rcm", False),
  ("Claims and ERAs", "Scrubbed before they go, posted when they pay.", "claims", "/platform/rcm", False),
  ("Denials and appeals", "Each denial sorted, with the appeal drafted.", "denials", "/platform/rcm", False),
  ("Prior authorization", "Auths tracked and attached to the claim.", "pa", "/platform/rcm", False),
  ("Patient payments", "Copays, payment links and cards on file, on Stripe.", "pay", "/platform/payments", False),
  ("Memberships and packages", "Recurring plans billed every month.", "repeat", "/platform/payments", False),
  ("Superbills", "Itemized receipts for out-of-network patients.", "superbill", "/platform/rcm", False),
  ("Payment plans", "A large balance split into scheduled payments.", "split", "/platform/payments", True),
  ("Tap to Pay", "Contactless cards, phones and watches, on any iPhone or Android phone.", "tap", "/platform/payments", False),
 ],
 "ops": [
  ("Ask Anna", "Ask about patients and money, then let Anna act.", "ask", "/platform/ai-assistant", False),
  ("Morning briefing", "Today's gaps, balances and claims at risk.", "sun", "/platform/ai-assistant", False),
  ("Owner view", "Revenue, A/R and margins on one screen.", "owner", "/platform/finance", False),
  ("Vendor bills", "Read, coded and approved next to your revenue.", "bill", "/platform/finance", False),
  ("Card spend", "Ramp, Brex, Amex and bank cards by person and category.", "card", "/platform/finance", True),
  ("Payroll connection", "Payroll from Gusto in your P&L. ADP and Rippling next.", "sync", "/platform/finance", True),
  ("Stock and lots", "On-site inventory with lots and expiry dates.", "inventory", "/platform/dispensing", False),
  ("Purchase orders", "Reorders suggested when stock runs low.", "po", "/platform/finance", False),
  ("Accounting sync", "QuickBooks and Xero, kept up to date.", "sync", "/platform/finance", True),
  ("Team and timesheets", "Roles, two-step sign-in, hours, overtime and commissions.", "team", "/platform/finance", False),
 ],
}

LIVE = sum(1 for g in TOOLS.values() for t in g if not t[4])
SOON = sum(1 for g in TOOLS.values() for t in g if t[4])

def _svg(k):
    return (f'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[k]}</svg>')

CHEV = '<svg class="fp-chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>'

def section(sec="fp", h_tag="h2", head=True):
    """The full list: a heading with the count, a segmented control to show one part of the day, then grouped lists."""
    segs = '<button type="button" class="fp-seg on" data-g="all" aria-pressed="true">All</button>' + "".join(
        f'<button type="button" class="fp-seg" data-g="{k}" aria-pressed="false">{E(n)}</button>' for k, n, _ in GROUPS)
    groups = ""
    for k, n, tone in GROUPS:
        rows = ""
        for name, line, ic, href, soon in TOOLS[k]:
            badge = '<em class="fp-soon">Coming soon</em>' if soon else ""
            rows += (f'<li><a class="fp-r{" is-soon" if soon else ""}" href="{href}"><span class="fp-ic">{_svg(ic)}</span>'
                     f'<span class="fp-t"><b>{E(name)}{badge}</b><span>{E(line)}</span></span>{CHEV}</a></li>')
        live = sum(1 for t in TOOLS[k] if not t[4])
        groups += (f'<div class="fp-g fpt-{tone}" data-g="{k}"><h3 class="fp-gh"><span>{E(n)}</span><small>{live:02d}</small></h3>'
                   f'<ul class="fp-l">{rows}</ul></div>')
    top = (f'<div class="fp-head"><div><p class="eyebrow">The whole platform</p>'
           f'<{h_tag} class="fp-h">{LIVE} tools you’d otherwise buy one by one. <span class="mute">One login, one patient record.</span></{h_tag}></div>'
           f'<a class="fb fb-blue fp-cta" href="/demo">Book a demo<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a></div>') if head else ""
    return (f'<section class="{sec}" id="all-features" data-fp><div class="fp-w">{top}'
            f'<div class="fp-segs" role="group" aria-label="Show tools for">{segs}</div>'
            f'<div class="fp-cols">{groups}</div>'
            f'<p class="fp-note">{LIVE} tools are in the Arrow app today, several running on sample data until their partner connection goes live. '
            f'{SOON} more are marked coming soon. <a href="/integrations">See what is live</a>.</p></div></section>')
