"""/dental-groups: Arrow for multi-location orthodontic and pediatric dental groups (DSOs).

Written Dec 10, 2026 for group operators like the ones Yaniv has been talking to: 50+ locations, a small head office,
a different practice system at many locations, and AI receptionists built for general dentists that didn't work for ortho.

Honesty rules for this page (keep them when editing):
- "Available now" lists only what the Arrow app does today: the voice agent answers, books, moves and routes calls and
  files them in the inbox; the ambient scribe drafts notes that a clinician signs; text-to-pay balances; the owner view
  with each location side by side; vendor bills read, matched to purchase orders and approved in Finance.
- Eligibility, claims and the clearinghouse are built into Arrow but not yet connected to a real clearinghouse (see the
  home FAQ "What doesn't Arrow do yet?"), payment plans are "coming soon" (payments.py), and Arrow does not connect to
  ortho or dental practice systems (Ortho2, Dentrix and others) yet. Those sit under "Being built with pilot groups".
  Don't name a practice system as supported until a connection exists.
- No customer names, logos, quotes or results. The screens are drawn in the app's style with fictional sample data
  (Bayview Orthodontics is made up), like the specialty pages' workflow screens (jobs.py).
"""
from html import escape as E

import jobs
import lp

ARROW = lp.ARROW
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
PATH = "/dental-groups"
PRACTICE = "Bayview Orthodontics"
SPEC = {"slug": "dental-groups", "name": "Ortho and dental group"}

PAINS = [
    ("msg", "Phones", "AI receptionists built for general dentists.",
     "They know cleanings, not a poking wire, a lost retainer or a records visit, and they can't see the schedule they're booking into."),
    ("pen", "Notes", "Chair-side notes typed after the patient leaves.",
     "Wire changes, elastics, bracket repairs and the next interval, keyed in by hand between patients, at every chair, every day."),
    ("dollar", "Insurance", "Verification by phone, one patient at a time.",
     "Then nobody is sure what the plan will pay, or when the next ortho installment is due, until it doesn't arrive."),
    ("pulse", "Head office", "Every new location adds head-office work.",
     "More calls to cover, more claims to chase and more spreadsheets to merge, for a central team that isn't meant to grow."),
]

# Three workflows, drawn in the app's style (jobs.py) with the fictional Bayview Orthodontics group.
jobs.JOBS[SPEC["slug"]] = dict(
    short="ortho and dental", practice=PRACTICE, kind="Orthodontics · 6 locations", land=0,
    h2="Three jobs Arrow takes off every location",
    words={"owner": "Group view"},
    jobs=[
        dict(t="An ortho front desk that never closes.", mod="voice",
             p="Anna answers each location's line around the clock. She works from your visit types, hours and instructions, so a poking wire gets a repair visit and the office's care tips by text, not a cleaning. She books on the live schedule at the right location, and anything she can't handle goes to a person, with the call summary and transcript on the patient's timeline.",
             alt="A call in Arrow: a parent calls Bayview Orthodontics about a poking wire after hours, and Anna books a repair visit and texts the office's tips",
             ui=dict(nav="inbox", crumb="Inbox · Calls", title="Call with Dana Brooks", sub="Parent of Ethan Brooks, 13",
                     tags=[("Tue · 8:42 PM", ""), ("After hours", "info"), ("Answered by Anna", "ai")],
                     main=[("thread", "Transcript", [
                         ("in", "Hi, my son Ethan has braces with you. A wire's poking his cheek and he's pretty miserable.", "8:42 PM"),
                         ("out", "Sorry, that's no fun. Is a bracket loose, or is it the end of the wire?", "Anna"),
                         ("in", "Just the wire, I think. Nothing's broken.", ""),
                         ("out", "Okay. I'll text you the office's tips for tonight. I have a quick repair visit tomorrow at 3:40 at the Oak Park office. Does that work?", "Anna"),
                         ("in", "Yes, after school is perfect.", ""),
                         ("out", "You're booked. Tomorrow at 3:40 at Oak Park, and the tips and address are on their way.", "Anna")], "Sample call")],
                     side=[("rows", "What Anna did", "", [
                         ("Repair visit", ("pill", "ok", "Wed 3:40 · Oak Park")),
                         ("Care tips texted", ("pill", "ok", "Sent")),
                         ("Dr. Alvarez's chair notified", ("pill", "info", "Wire, upper left")),
                         ("Summary on Ethan's timeline", ("pill", "ok", "Filed"))]),
                         ("rows", "Anna this week, all locations", "", [("Calls answered", "1,284"), ("After hours", "312"), ("Booked or moved", "806"), ("Sent to a person", "97")])])),
        dict(t="Chair-side notes the doctor only has to sign.", mod="scribe",
             p="The doctor talks through the adjustment as they work. The scribe drafts the note in your template, with the archwires, elastics, repairs and the next interval, and the codes for the visit. Nothing is saved until the doctor reads it and signs.",
             alt="An orthodontic adjustment note drafted by Arrow's scribe for the doctor to review and sign",
             ui=dict(nav="patients", crumb="Ethan Brooks's chart", title="Adjustment visit", sub="Month 14 of 22",
                     tags=[("Wed · 3:40 PM", ""), ("Dr. Maria Alvarez", ""), ("Oak Park", "")],
                     main=[("note", "Drafted from the visit", [
                         ("Appliance", "Upper: 0.019×0.025 stainless steel placed. Lower: 0.016×0.022 NiTi kept. Wire end clipped distal to upper left first molar."),
                         ("Elastics", "Class II, 1/4 in, 4.5 oz, both sides, full time. Patient reports wearing them most days."),
                         ("Findings", "Overjet down from 6 mm to 4 mm. Hygiene improved, mild gingival inflammation lower anterior. Bracket on lower right second premolar rebonded."),
                         ("Next visit", "Adjustment in 6 weeks, 20 minutes, Oak Park.")])],
                     side=[("rows", "Codes for the visit", "", [("Periodic ortho visit", ("pill", "info", "D8670")), ("Ortho benefit", ("pill", "ok", "Month 14 billed"))]),
                           ("rows", "Ready when the doctor signs", "", [("Next visit booked", ("pill", "info", "6 weeks")), ("Elastics reminder", ("pill", "info", "Text, weekly")), ("Note to parent", ("pill", "info", "After signing"))])])),
        dict(t="Every location side by side, for the head office.", mod="owner",
             p="The group view puts every location's visits, collections, open balances and aging claims in one table, and the same numbers rolled up for the group. Arrow flags the location that is slipping before it becomes a project for the head office, and you can open any location to see why.",
             alt="Arrow's group view for an orthodontic group: six locations with visits, collections, balances and claims, and two flags",
             ui=dict(nav="owner", title="Group view", sub="Last 30 days",
                     tags=[("6 locations", ""), ("2 need a look", "warn")],
                     main=[("table", "By location", "", ["Location", "Visits", "Collected", "Balances", "Claims 30+ days"], [
                         [("b", "Oak Park"), "1,412", "$402,180", "$61,300", ("pill", "ok", "4")],
                         [("b", "Bayview"), "1,268", "$371,940", "$58,720", ("pill", "ok", "6")],
                         [("b", "Riverside"), "1,104", "$298,410", "$83,150", ("pill", "warn", "23")],
                         [("b", "Cedar Hills"), "986", "$287,660", "$44,900", ("pill", "ok", "3")],
                         [("b", "Northgate"), "874", "$241,320", "$39,480", ("pill", "ok", "5")],
                         [("b", "Lakeview"), "702", "$176,050", "$52,610", ("pill", "warn", "11")]], (1, 2, 3, 4))],
                     side=[("flags", "Flagged for you", "2", [
                         ("warn", "Riverside has 23 claims over 30 days, up from 7.", "Mostly one payer's ortho installments", ["Open Riverside", "Assign"]),
                         ("warn", "Lakeview's balances over 60 days doubled.", "12 families on monthly payments missed November", ["See families"])])])),
    ])

NOW = [
    ("Anna answers, books, moves and routes calls for every location, around the clock", "msg"),
    ("Chair-side notes drafted for the doctor to review and sign", "pen"),
    ("Patient balances sent by text and paid in one tap", "dollar"),
    ("Every location's visits, collections and balances side by side", "pulse"),
    ("Vendor bills read from email, matched to purchase orders and approved in one place", "bank"),
]
NEXT = [
    ("Insurance verification in the background, before every visit", "shield"),
    ("Ortho insurance installments, with the amount and date expected and a flag when one is late", "cal"),
    ("Ortho contracts: down payment and monthly payments on the card on file", "list"),
    ("Connections to the practice systems your locations run today", "doc"),
    ("Sync with your accounting system", "bank"),
]

STEPS = [
    ("Pick a few locations", "Start where the phones are busiest. Every other location keeps working exactly as it does today."),
    ("We set them up", "Arrow's team sets up visit types, hours and call routing with each office and trains the front desk. You don't hire anyone to run it."),
    ("Watch the numbers", "Calls answered, after-hours calls booked and visits moved, location by location, from the first week."),
    ("Then decide", "Roll out to more locations on one group agreement, or stop. Nothing at the other locations changed."),
]

FAQ = [
    ("Do we have to replace our practice system?",
     "No. Groups can start with Anna and the scribe at a few locations and keep their practice systems. Arrow doesn't connect to ortho and dental practice systems out of the box yet, so we scope that connection with you as part of the pilot, starting with the system most of your locations use."),
    ("Will we need to hire anyone to run it?",
     "No. Arrow's team sets up each location and trains its front desk, and data migration and onboarding are free. The point is for the same team to handle more calls, notes and follow-up as you add locations."),
    ("Does Anna understand orthodontics?",
     "Anna works from your visit types, locations, hours and instructions. We set her up with your team so she books consults, adjustments, repairs and retainer checks the way your front desk would, and sends anything she isn't sure of to a person. She answers in more than 90 languages."),
    ("How is Arrow priced for a group?",
     "Arrow is priced per clinician, with no per-location fees and no setup fee. Large groups get one group price for the providers who use Arrow, and a pilot is priced for the locations in it."),
    ("Does the AI make clinical decisions?",
     "No. The scribe drafts the note and suggests codes, and the doctor reviews and signs everything. Anna books and answers questions from your instructions, and hands anything clinical to your team."),
    ("Is Arrow HIPAA compliant?",
     "Yes. We sign a Business Associate Agreement with every group, and every workspace gets encrypted HIPAA-eligible hosting, role-based access with audit logs, and two-step sign-in."),
]


def hero_screen():
    """The group view, drawn like the workflow screens, as the hero image."""
    j = jobs.JOBS[SPEC["slug"]]
    return jobs.screen(j["jobs"][2]["ui"], j["practice"], j["kind"], j.get("words", {}))


def page_body(land, ctaband, css_link):
    si, tag = lp.si, lp.tag
    pains = "".join(f'<div class="sx-g sx-pn">{si(i, "bill tile")}<small>{E(k)}</small><b>{E(h)}</b><span>{E(t)}</span></div>' for i, k, h, t in PAINS)
    li = lambda xs, t: "".join(f'<li>{si(i, "lab tile" if t == "ok" else "ink tile")}<span>{E(x)}</span></li>' for x, i in xs)
    steps = "".join(f'<li><span class="dg-n">{n}</span><b>{E(h)}</b><span>{E(d)}</span></li>' for n, (h, d) in enumerate(STEPS, 1))
    price = "".join(f"<li>{CHK}{E(x)}</li>" for x in [
        "No per-location fees, and no setup fee",
        "One group price for the providers who use Arrow",
        "A pilot priced for the locations in it",
        "Free data migration and onboarding at every location",
        "A signed BAA with the group",
    ])
    faq = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in FAQ)
    return f'''{css_link}
<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/specialties">Solutions</a><span>/</span>Orthodontic and dental groups</p>
<h1 class="sx-h1">Add locations, not head-office staff.</h1>
<p class="sx-sub">Arrow is the AI operating system for orthodontic and pediatric dental groups. Anna answers every location's phones like an ortho front desk, the scribe drafts chair-side notes for the doctor to sign, and the head office sees every location in one place.</p>
<p class="sx-btns"><a class="lbtn" href="/demo?specialty=dental">Book a group walkthrough{ARROW}</a><a class="sx-ghost" href="#pilot">How a pilot works</a></p></div>
<div class="sj-stage dg-hero">{land("meadow", eager=True)}<div class="sj-frame" role="img" aria-label="Arrow's group view for a fictional orthodontic group with six locations: visits, collections, balances and aging claims by location, with two flagged for a look">{hero_screen()}</div></div>
</section>
<section class="sx-sec"><div class="sx-head"><h2>Where growing groups get stuck</h2><p>What multi-location ortho and dental operators tell us about running the business today.</p></div><div class="sx-grid sx-grid4">{pains}</div></section>
{jobs.section(SPEC)}
<section class="sx-sec" id="billing"><div class="sx-head"><h2>Insurance and collections, worked in the background</h2>
<p>Verifying coverage by phone and guessing what a plan will pay are the jobs groups most want off their front desks. Here is what Arrow does today, and what we are building with ortho and dental groups now.</p></div>
<div class="sx-rm"><div class="sx-rmc"><p class="sx-rmh">{tag("Available now", "ok")}<span>Today, at every location</span></p><ul>{li(NOW, "ok")}</ul></div>
<div class="sx-rmc"><p class="sx-rmh">{tag("Being built", "ink")}<span>With pilot groups</span></p><ul>{li(NEXT, "ink")}</ul></div></div></section>
<section class="sx-sec" id="pilot"><div class="sx-head"><h2>Start with a few locations</h2><p>A rollout that can't put the rest of the group at risk, and a price that doesn't climb with every location you add.</p></div>
<div class="dg-pilot"><ol class="dg-steps">{steps}</ol>
<div class="dg-price"><p class="sx-eye">Priced for groups</p><h3>One price for the group</h3><ul class="pc-inc">{price}</ul>
<p class="sx-btns"><a class="lbtn" href="/demo?specialty=dental">Talk about a pilot{ARROW}</a><a class="sx-ghost" href="/pricing">See pricing</a></p></div></div></section>
<section class="sx-sec sx-faq"><h2>Questions from group operators</h2><div class="faq">{faq}</div></section>
<section class="sx-sec"><div class="sx-head"><h2>More for dental practices</h2></div><div class="chips"><a class="chip" href="/specialties/dental">Dental and orthodontic practices</a><a class="chip" href="/specialties/pediatrics">Pediatrics</a><a class="chip" href="/platform/ai-receptionist">AI receptionist</a><a class="chip" href="/platform/ehr">AI scribe</a><a class="chip" href="/platform/rcm">Billing and claims</a><a class="chip" href="/platform/finance">Finance and purchasing</a></div></section>
{ctaband("See Arrow at a few of your locations.", art="specialties")}'''
