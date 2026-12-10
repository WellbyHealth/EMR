"""/features: every feature that is in the Arrow app today, grouped by where it sits in the practice's day,
each group shown next to a real app screen. Also feeds the Features menu in the header.

Rules for this list (Dec 9, Yaniv: cover at least every feature a competitor lists, in Arrow's own words):
- Only features that work in the Arrow app today. Nothing planned is listed here; the gaps are tracked in the
  project thread, and a feature joins this list when it ships in the app.
- Arrow's own wording and grouping. Plain sentences. The clinician reviews and decides; Arrow drafts and does the admin.
- Each feature has a stable anchor (/features#<id>) and links to the page that covers it in depth.
"""
from html import escape as E
from fullplat import ICON as FP_ICON

ICON = dict(FP_ICON)
ICON.update({
 "check": '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.5 2.5 5-5.3"/>',
 "task": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.2l2.4 2.4 4.8-5"/>',
 "newpt": '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-3.6 3.2-5.5 6.5-5.5 1.4 0 2.6.3 3.6.9M18 14v6M15 17h6"/>',
 "procedure": '<path d="M14.5 4.5l5 5M17 7l-9.5 9.5-3 .5.5-3L14.5 4.5"/><path d="M11 8l5 5M4 20l2.5-2.5"/>',
 "setup": '<path d="M5 12.5l4.5 4.5L19 7.5"/><path d="M12 3v2M12 19v2M3 12h2"/>',
 "phone": '<path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
 "report": '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
})

# (id, name, one or two sentences, icon, link)
GROUPS = [
 ("front-desk", "Before the visit", "The phone, the inbox and the calendar, handled before the patient walks in.",
  ("lap", "inbox"), ("ph", "intake"), [
  ("ai-receptionist", "AI receptionist", "Anna answers the practice line day and night, books and moves visits on the live calendar, and sends urgent symptoms to a nurse.", "agent", "/platform/ai-receptionist"),
  ("calls", "Calls and voicemail", "Every call and voicemail is filed under the patient with a short summary, so whoever picks it up next starts with the full story.", "voicemail", "/platform/crm"),
  ("inbox", "One inbox", "Texts, email, calls, web chat, secure messages and staff notes, threaded under each patient. Replies are drafted for your team to check and send.", "inbox", "/platform/crm"),
  ("scheduling", "Scheduling and online booking", "Calendars by provider and room, a waitlist for cancellations, and a booking page that only offers real openings.", "cal", "/platform/ehr"),
  ("reminders", "Reminders", "Texts that confirm the booking, ask for check-in forms and remind the patient the day before. You choose the timing and the words.", "noshow", "/platform/crm"),
  ("new-patients", "New patient inquiries", "First-time callers and messages are marked as new patients in the inbox, so they get an answer first.", "newpt", "/platform/crm"),
  ("intake", "Intake forms", "A text link lets the patient give the reason for the visit, confirm their medicines and photograph their insurance card.", "consent", "/platform/crm"),
  ("consents", "Consents", "Consent to treat, privacy and financial policy are signed in the same intake and saved to the visit.", "check", "/platform/crm"),
  ("eligibility", "Insurance checks", "Coverage and the expected copay are checked before the patient arrives, so the front desk knows what to collect.", "elig", "/platform/rcm"),
  ("faxes", "Fax inbox", "Incoming faxes are read and matched to a patient and a document type. Staff check the match and file it to the chart.", "fax", "/platform/ehr"),
 ]),
 ("clinical", "In the exam room", "The chart, the note and the orders, drafted for the clinician to review and sign.",
  # Dec 10 (Yaniv: "most likely to have phone in exam room"): an iPhone 18 Pro overlaps the MacBook and walks through
  # the visit on the phone: the chart, the scribe listening, then what it drafted waiting to be confirmed.
  ("lap", "visit"), ("phseq", ("patient", "scribe", "confirm")), [
  ("chart", "Patient record", "Each chart opens on an overview: a written summary with next steps, vitals with trends, coded diagnoses and anything to confirm. Visits, messages and payments sit on one timeline.", "chart", "/platform/ehr"),
  ("rooming", "Rooming and vitals", "Vitals and the reason for the visit are taken at rooming and are waiting in the note.", "vitals", "/platform/ehr"),
  ("templates", "Note templates", "SOAP, APSO, annual physical, procedure, phone, telehealth, BIRP, DAP and SBAR. Switch formats on the draft and the content follows.", "template", "/platform/ehr"),
  ("problem-list", "Problem list and allergies", "Problems with ICD-10 and SNOMED CT codes, onset and status, and allergies with the reaction and how severe it was.", "chart", "/platform/ehr#chart"),
  ("med-rec", "Medication reconciliation", "Taking, changed or stopped, one tap per drug, with over-the-counter drugs and supplements. The chart shows when it was last done.", "erx", "/platform/ehr#chart"),
  ("code-status", "Code status and consent", "Code status, advance directive and healthcare proxy on the chart, with procedure consents and informed refusals dated and signed.", "consent", "/platform/ehr#chart"),
  ("signed-notes", "Signed notes and addenda", "Signed notes lock. Corrections go in a dated addendum, and each note keeps its history.", "check", "/platform/ehr#chart"),
  ("scribe", "Ambient scribe", "With the patient's consent, Arrow listens to the visit and drafts the note in your template. You edit and sign it.", "scribe", "/platform/ehr"),
  ("procedures", "Procedure notes", "A procedure template whose codes carry through to the claim or the charge when the note is signed.", "procedure", "/platform/ehr"),
  ("e-prescribing", "Prescriptions and refills", "Prescribe from the note with allergy and interaction checks before it is sent, and answer refill requests from the inbox.", "erx", "/platform/dispensing"),
  ("labs", "Lab orders and results", "Order labs from the visit. Results arrive in one queue with out-of-range values marked for your review.", "labs", "/platform/ehr"),
  ("imaging", "Imaging orders", "Send X-ray, ultrasound, CT, MRI and DEXA orders to the imaging center, follow them until the report is back, then read it and record the follow-up.", "image", "/platform/ehr"),
  ("video-visits", "Video visits", "Start a video visit from the schedule. The patient joins from a text link in their phone's browser, and the chart and the scribe sit beside the call.", "video", "/platform/ehr"),
  ("referrals", "Referrals", "Send a referral with the last note, problem list and medicines, and track it until the specialist's consult note is back. Referrals in are booked from the same list.", "referral", "/platform/ehr"),
  ("ask-anna", "Ask Anna", "Ask about a patient, the schedule or your claims in plain words, and get the answer from your own records.", "ask", "/platform/ai-assistant"),
  ("surgery", "Surgery centers", "A case board by room and surgeon, chart prep, preference cards and the op note, for ASCs.", "or", "/specialties/asc"),
 ]),
 ("engagement", "Between visits", "Links patients open in one tap, and how they come back when they're due.",
  ("ph", "careplan"), ("ph", "lbook"), [
  ("patient-links", "Patient links", "Booking, intake, payments, visit summaries and video visits arrive as a secure link by text or email. One tap opens it, Apple Pay or Google Pay settles the bill, and there is no app to download or password to remember.", "portal", "/platform/crm"),
  ("care-plans", "Care plans", "Goals, targets and next steps for each chronic condition, written with the patient and shared as a link, where they check off their own steps.", "careplan", "/platform/ehr"),
  ("ccm", "Chronic care time", "Log or time the minutes your team spends on enrolled patients between visits. Consent is on file, and Arrow shows when a patient reaches 99490, 99439 or the PCM codes and builds the claim for review.", "caretime", "/platform/rcm"),
  ("journal", "Patient journal", "Patients log sleep, symptoms, mood, meals and activity from a link you text them. The entries and trends sit on the chart for the next visit.", "journal", "/platform/crm"),
  ("recalls", "Recalls and campaigns", "Text and email campaigns for recalls, win-backs, new services, reviews and the season. Audiences fill themselves from the chart, and each campaign shows the visits and revenue it brought in. Consent, opt-outs and quiet hours are enforced for you.", "recall", "/platform/crm"),
  ("drafted-replies", "Drafted replies", "Arrow drafts the answer to a patient message from the chart. Your team reads it, edits it and sends it.", "spark", "/platform/crm"),
  ("supplements", "Supplements and protocols", "Recommend products from the note. Patients check out from a link, and repeat orders ship on their own schedule.", "leaf", "/platform/dispensing"),
 ]),
 ("revenue", "Getting paid", "Claims, payments and memberships, built from the signed note.",
  ("lap", "rcm"), ("ph", "members"), [
  ("payments", "Payments", "Copays at check-in, cards on file, Tap to Pay on any phone and payment links by text, with receipts sent for you. Powered by Stripe.", "pay", "/platform/payments"),
  ("memberships", "Memberships and packages", "Monthly plans and prepaid packages, charged on schedule and visible on the patient's record.", "member", "/platform/payments"),
  ("coding", "Coding from the note", "CPT and ICD-10 codes suggested from the signed note, with the reason shown, for you to accept or change.", "hash", "/platform/rcm"),
  ("claims", "Claims and ERAs", "Claims checked for errors before they go out, and payments posted to the right visit when the ERA comes back.", "claims", "/platform/rcm"),
  ("denials", "Denials and appeals", "Each denial sorted by reason, with a suggested fix and an appeal letter drafted for you to send.", "denials", "/platform/rcm"),
  ("prior-auth", "Prior authorization", "Visits that need payer approval are flagged on the claims board and tracked until the auth is sent.", "pa", "/platform/rcm"),
  ("superbills", "Superbills", "Itemized receipts that out-of-network patients can send to their insurer.", "superbill", "/platform/rcm"),
  ("physician-payouts", "Physician payouts", "For surgical groups: each surgeon, anesthesiologist and surgery center owner paid from what was collected, per patient and CPT, under their own contract. Primary and assistant splits, IDR cases, salary draws and expenses, with the formula on every line. Imports from your current EMR and biller.", "split", "/features/physician-payouts"),
 ]),
 ("operations", "Running the practice", "The business side, on the same record as the visits and the money.",
  ("lap", "team"), None, [
  ("briefing", "Morning briefing", "Each morning: today's schedule, open slots, balances to collect and claims at risk.", "sun", "/platform/ai-assistant"),
  ("tasks", "Tasks", "Urgent messages, unsigned notes, results to review, denials and bills to approve, listed on Today and checked off as they're done.", "task", "/platform/ai-assistant"),
  ("reports", "Owner view and reports", "Revenue, collections, cash flow and payer mix on one screen, updated as the day goes.", "report", "/platform/finance"),
  ("bank-accounts", "Bank accounts", "Connect your bank through Plaid. Deposits are matched to the payouts, insurance payments and bills behind them.", "bank", "/platform/finance"),
  ("bills", "Vendor bills", "Forward a bill and Arrow reads it, codes it and queues the payment for your approval.", "bill", "/platform/finance"),
  ("cards", "Cards and spend", "Card spend from Ramp, Brex, American Express and bank-issued business cards, by person and category, next to the rest of your costs. In testing.", "card", "/platform/finance"),
  ("payroll", "Payroll in your P&L", "Keep running payroll in Gusto. Arrow reads each run, with wages, employer taxes and benefits, into your P&L and cash forecast. In testing; ADP, Rippling and Paychex are planned.", "timesheet", "/platform/finance"),
  ("purchasing", "Purchase orders", "Request, approve and track supply orders, matched to the bill when it arrives.", "po", "/platform/finance"),
  ("inventory", "Inventory by lot", "Vaccines, injectables and supplies tracked by lot and expiry date. Each use takes from the lot that expires first and is recorded against the patient, and low stock turns into a purchase order.", "inventory", "/platform/finance"),
  ("team", "Team, roles and sign-in", "Invite staff with a role that sets what they can see and do. Require two-step sign-in, set automatic sign-out, and see every chart view and change in the activity log.", "lock", "/platform/finance"),
  ("timesheets", "Timesheets and commissions", "Staff clock in and out in Arrow. Overtime and commissions on collections are worked out for each pay period and exported to your payroll service.", "timesheet", "/platform/finance"),
  ("setup", "Setup and data migration", "Pick your specialty and Arrow sets up visit types, forms and billing. Our team moves your charts, patients and balances.", "setup", "/switch"),
 ]),
]

# Short line under each name in the header's Features menu (Dec 10, Yaniv): plain, specific, about 4 to 8 words.
MENU = {
 "ai-receptionist": "Anna picks up, day or night",
 "calls": "Every call filed with a summary",
 "inbox": "Texts, email and chat in one thread",
 "scheduling": "Provider calendars and real open slots",
 "reminders": "Confirmations and day-before texts",
 "new-patients": "First-time callers answered first",
 "intake": "Reason, medicines and insurance card",
 "consents": "Signed in the same intake link",
 "eligibility": "Coverage and copay checked ahead",
 "faxes": "Read, matched and filed to the chart",
 "chart": "Every visit and result on one timeline",
 "rooming": "Vitals waiting in the note",
 "templates": "SOAP, APSO, BIRP and more",
 "problem-list": "Coded problems, allergies and reactions",
 "med-rec": "One tap per drug, dated",
 "code-status": "Directives, proxies and signed consents",
 "signed-notes": "Locked notes, dated addenda",
 "scribe": "Listens with consent, drafts your note",
 "procedures": "Codes carry through to the claim",
 "e-prescribing": "Interaction checks before it's sent",
 "labs": "Out-of-range results flagged for review",
 "imaging": "Tracked from order to read report",
 "video-visits": "Patients join from a text link",
 "referrals": "Sent with the chart, tracked to the reply",
 "ask-anna": "Questions answered from your records",
 "surgery": "Case board and preference cards",
 "patient-links": "Booking, forms and bills in one tap",
 "care-plans": "Goals patients check off themselves",
 "ccm": "Time logged toward CCM and PCM",
 "journal": "Symptoms and meals, logged at home",
 "recalls": "Recall, win-back and review campaigns",
 "drafted-replies": "Answers drafted from the chart",
 "supplements": "Ordered from the note, refills ship",
 "payments": "Copays, cards on file, Tap to Pay",
 "memberships": "Monthly plans and prepaid packages",
 "coding": "Codes suggested from the signed note",
 "claims": "Checked before sending, ERAs posted",
 "denials": "Sorted by reason, appeals drafted",
 "prior-auth": "Flagged and tracked until sent",
 "superbills": "Receipts for out-of-network patients",
 "physician-payouts": "Surgeon pay by patient and CPT",
 "briefing": "Today's schedule, balances and risks",
 "tasks": "Unsigned notes, results and approvals",
 "reports": "Revenue, collections and payer mix, live",
 "bank-accounts": "Deposits matched to payouts via Plaid",
 "bills": "Forward a bill, approve the payment",
 "cards": "Business card spend by person",
 "payroll": "Gusto runs read into your P&L",
 "purchasing": "Supply orders matched to the bill",
 "inventory": "Lots and expiry dates, first out first",
 "team": "Roles, two-step sign-in, activity log",
 "timesheets": "Clock-ins, overtime and commissions",
 "setup": "We move your charts for you",
}

COUNT = sum(len(g[5]) for g in GROUPS)

def _svg(k, size=20):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" stroke="currentColor" stroke-width="1.7" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[k]}</svg>')

# Dec 10 (Yaniv: "this is too long"): the header menu shows five picks per group, the ones a practice asks about
# first, so every column is the same height and the panel fits a laptop screen. The rest are one click away:
# each column ends with a link to its group on /features, and the footer links to all of them.
MENU_TOP = {
 "front-desk": ["ai-receptionist", "inbox", "scheduling", "intake", "eligibility"],
 "clinical": ["scribe", "chart", "e-prescribing", "labs", "video-visits"],
 "engagement": ["patient-links", "care-plans", "recalls", "ccm", "drafted-replies"],
 "revenue": ["payments", "claims", "denials", "coding", "physician-payouts"],
 "operations": ["briefing", "reports", "bills", "inventory", "setup"],
}

def menu_columns():
    """Header menu: one column per group with its top five features (name and a short line), then a link to the whole group."""
    cols = ""
    arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
    for gid, gname, _, _, _, items in GROUPS:
        names = {i: n for i, n, *_ in items}
        links = "".join(f'<a href="/features#{i}"><b>{E(names[i])}</b><span>{E(MENU[i])}</span></a>' for i in MENU_TOP[gid])
        more = len(items) - len(MENU_TOP[gid])
        cols += (f'<div class="ftm-c"><p class="dd-e"><a href="/features#{gid}">{E(gname)}</a></p>{links}'
                 f'<a class="ftm-more" href="/features#{gid}" aria-label="All {len(items)} {E(gname.lower())} features">'
                 f'{more} more{arrow}</a></div>')
    return cols

def page_body(dev, land, ctaband, lp):
    """dev(kind, name) renders a device frame with a real app screen."""
    jump = "".join(f'<a href="#{gid}">{E(n)}</a>' for gid, n, *_ in GROUPS)
    secs = ""
    for k, (gid, gname, gline, main, extra, items) in enumerate(GROUPS):
        # Dec 10 (Yaniv): each row reads like the menu, just the name with its short line beside it (no long detail).
        # The whole row links to the page that covers it.
        rows = "".join(
            f'<li id="{i}" class="ft-i"><a href="{h}"><span class="ft-ic">{_svg(ic)}</span>'
            f'<div class="ft-tx"><div class="ft-nm"><h3>{E(n)}</h3><span class="ft-sub">{E(MENU[i])}</span></div></div>'
            f'<svg class="ft-go" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M5 11L11 5M6 5h5v5"/></svg></a></li>'
            for i, n, t, ic, h in items)
        shots = dev(*main) + (dev(*extra) if extra else "")
        secs += (f'<section class="ft-sec{" ft-flip" if k % 2 else ""}" id="{gid}" aria-labelledby="{gid}-h"><div class="ft-w">'
                 f'<div class="ft-hd"><p class="ft-n">{len(items)} features</p><h2 id="{gid}-h">{E(gname)}</h2><p>{E(gline)}</p></div>'
                 f'<div class="ft-body"><div class="ft-media{" ft-two" if extra else ""}{" ft-phones" if main[0] == "ph" else ""}{" ft-exam" if extra and extra[0] == "phseq" else ""}">{shots}</div>'
                 f'<ul class="ft-list">{rows}</ul></div></div></section>')
    return f'''<section class="sx-hero ft-hero"><div class="sx-hc"><p class="sx-eye">Features</p>
<h1 class="sx-h1">Everything Arrow does, on one patient record</h1>
<p class="sx-sub">{COUNT} features across the front desk, the exam room, billing and the back office. Every screen on this page is the Arrow app.</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/try">Try the interactive demo</a></p></div>
<nav class="ft-jump" aria-label="Feature groups">{jump}</nav></section>
{secs}{ctaband(art="platform")}'''
