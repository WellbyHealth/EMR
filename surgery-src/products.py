"""The surgery site's products: Front office, Visit and Back office (Dec 17, Yaniv: "i like front office, visit, back
office, as the categories under products ... each product gets a page with a clear interactive hero").

Each product page opens like a product page should: an eyebrow, a one-sentence headline, one short paragraph, three plain
facts, two buttons, and on the right a live panel that plays one real-looking case step by step. The home page's hero uses
the Visit panel. All three panels follow the same sample case as the /tour film (tour.py): Maria L., a right knee
arthroscopy with Dr. Hale, UnitedHealthcare commercial, the auth on file for 29881 (one meniscus). Sample data only.

Copy follows docs/copy-style.md, and nothing here claims a number Arrow can't show.
"""
import html

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'


# ------------------------------------------------------------------ the live panel
# A frame is (step label, kind, content). Kinds:
#   "voice": (who, text, [words to highlight])  a waveform, then the words typed out as they are said
#   "rows":  [(title, line, pill, tone)]         rows that tick in one by one
#   "chat":  [("a" | "p", text)]                 a text thread between Arrow and the surgeon
def _rows(rows):
    return '<ul class="dp-rows">' + "".join(
        f'<li style="--k:{k}"><div><b>{E(a)}</b><span>{E(b)}</span></div>' + (f'<em class="oc-p oc-{t}">{E(p)}</em>' if p else "") + "</li>"
        for k, (a, b, p, t) in enumerate(rows)) + "</ul>"


def _voice(who, text, marks):
    t = E(text)
    for m in marks:
        t = t.replace(E(m), f"<mark>{E(m)}</mark>", 1)
    wave = "".join(f'<i style="--h:{(i * 37) % 11 + 3};--d:{(i * 53) % 9 / 10}s"></i>' for i in range(34))
    return (f'<div class="dp-voice"><p class="dp-who"><span class="dp-rec"></span>{E(who)}</p><div class="dp-wave" aria-hidden="true">{wave}</div>'
            f'<p class="dp-said" data-type>{t}</p></div>')


def _chat(msgs):
    return '<ul class="dp-chat">' + "".join(f'<li class="dp-{w}" style="--k:{k}">{E(t)}</li>' for k, (w, t) in enumerate(msgs)) + "</ul>"


def panel(pid, title, sub, frames, foot):
    body = ""
    for i, (label, kind, c) in enumerate(frames):
        inner = _voice(*c) if kind == "voice" else _chat(c) if kind == "chat" else _rows(c)
        body += f'<div class="dp-f{" on" if i == 0 else ""}" data-i="{i}" aria-hidden="{"false" if i == 0 else "true"}">{inner}</div>'
    steps = "".join(f'<li><button type="button" class="dp-s{" on" if i == 0 else ""}" data-i="{i}" aria-label="Step {i + 1} of {len(frames)}: {E(l)}">'
                    f'<span class="dp-n">{i + 1}</span><span class="dp-l">{E(l)}</span><span class="dp-bar"><i></i></span></button></li>'
                    for i, (l, _, _) in enumerate(frames))
    return (f'<div class="dp" id="{pid}" data-dp role="group" aria-label="{E(title)}, a sample case">'
            f'<div class="dp-hd"><span class="dp-live"><i></i>Live</span><div><b>{E(title)}</b><span>{E(sub)}</span></div></div>'
            f'<div class="dp-st">{body}</div><ol class="dp-steps">{steps}</ol><p class="dp-ft">{E(foot)}</p></div>')


# One small script runs every panel on the page: it plays while the panel is on screen, pauses on hover or focus, lets
# each step be picked, and under Reduce Motion shows the last step whole without moving.
PANEL_JS = """<script>(function(){var rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
[].forEach.call(document.querySelectorAll("[data-dp]"),function(r){var f=r.querySelectorAll(".dp-f"),s=r.querySelectorAll(".dp-s"),i=0,t=null,held=false,seen=false,DUR=4200;
function typeIn(el){var tp=el.querySelector("[data-type]");if(!tp)return;if(!tp.dataset.full)tp.dataset.full=tp.innerHTML;var full=tp.dataset.full;if(rm){tp.innerHTML=full;return}
var plain=full.replace(/<[^>]+>/g,""),n=0;clearInterval(tp._k);tp._k=setInterval(function(){n+=2;if(n>=plain.length){tp.innerHTML=full;clearInterval(tp._k);return}
var out="",c=0,inTag=false;for(var j=0;j<full.length&&c<n;j++){var ch=full[j];if(ch==="<")inTag=true;out+=ch;if(ch===">"){inTag=false;continue}if(!inTag)c++}
tp.innerHTML=out+(out.split("<mark>").length>out.split("</mark>").length?"</mark>":"")},30)}
function go(j){i=j;for(var a=0;a<f.length;a++){var on=a===j;f[a].classList.toggle("on",on);f[a].setAttribute("aria-hidden",on?"false":"true");s[a].classList.toggle("on",on);s[a].classList.toggle("done",a<j)}
r.style.setProperty("--dur",DUR+"ms");r.classList.remove("dp-run");void r.offsetWidth;if(!rm&&!held)r.classList.add("dp-run");typeIn(f[j])}
function run(){clearInterval(t);if(rm||held)return;r.classList.add("dp-run");t=setInterval(function(){go((i+1)%f.length)},DUR)}
function stop(){clearInterval(t);r.classList.remove("dp-run")}
[].forEach.call(s,function(b,j){b.addEventListener("click",function(){held=false;go(j);run()})});
r.addEventListener("mouseenter",function(){held=true;stop()});r.addEventListener("mouseleave",function(){held=false;run()});
r.addEventListener("focusin",function(){held=true;stop()});r.addEventListener("focusout",function(){held=false;run()});
if(rm){go(f.length-1);return}
if("IntersectionObserver" in window){new IntersectionObserver(function(e){if(e[0].isIntersecting){if(!seen){seen=true;go(0)}run()}else stop()},{threshold:.35}).observe(r)}else{go(0);run()}});})();</script>"""


# ------------------------------------------------------------------ the products
# Dec 17, Yaniv (Mira's Products menu: Front Office, Visit, Back Office with named products under each): "like ours does
# this too of course". Two products in each group. Facts are things Arrow can back up today; nothing is a made-up metric.
GROUPS = ["Front office", "Visit", "Back office"]
PRODUCTS = [
    {
        "slug": "phones", "group": "Front office", "name": "Phone agent", "menu": "Anna answers every call and books the visit.",
        "h1": "Anna answers every call to your practice and books the visit while the patient is on the phone.",
        "p": "Anna is Arrow's AI receptionist. She picks up on your existing number at any hour, books, moves and cancels visits in your EMR's "
             "schedule, answers questions about a bill, and sends urgent post-op calls straight to your nurses.",
        "facts": [("Any hour", "Nights, weekends and holidays"), ("90+ languages", "She answers in the caller's language"), ("Books into your EMR", "The same schedule your staff use")],
        "panel": ("dp-phones", "Calls to Midtown Orthopedics", "Answered by Anna · today", [
            ("A new patient calls", "voice", ("Maria L., calling the practice", "Hi, Dr. Lee referred me for my right knee, and I'd like to see Dr. Hale as soon as I can.", ["Dr. Lee referred me"])),
            ("Anna books her", "voice", ("Anna, answering", "I have the referral from Dr. Lee here. Dr. Hale can see you Thursday at 2:30. I'll text you the intake forms now.", ["Thursday at 2:30"])),
            ("Today's calls", "rows", [("Maria L. · new consult", "Booked with Dr. Hale, Thursday 2:30", "Booked", "ok"),
                                       ("James O. · post-op day 2", "Swelling and a fever, sent to the nurse", "Urgent", "wait"),
                                       ("Rosa M. · in Spanish", "Moved her pre-op visit to Tuesday", "Moved", "ok"),
                                       ("Caller at 2:14 AM", "Question about a bill, message taken", "Message", "blue")]),
            ("Written to your EMR", "rows", [("Appointment", "Thursday 2:30 · Dr. Hale · new consult", "In your EMR", "ok"),
                                             ("Call summary", "With the transcript, on Maria's chart", "Filed", "ok"),
                                             ("Intake forms", "Texted to Maria", "Sent", "blue")]),
        ], "Sample calls and data. Anna doesn't give medical advice, and severe symptoms are told to call 911."),
        "features": [
            ("Anna answers on your number", "Calls reach Anna on your practice's existing number on a real phone line, during the day when the front desk is busy and all night."),
            ("She books into your EMR's schedule", "Anna books, moves and cancels visits in the same schedule your front desk uses, so a visit she books shows up like any other."),
            ("Urgent post-op calls reach a nurse", "A patient who describes a symptom after surgery goes to your nurses as an urgent conversation, with a summary so they don't repeat themselves."),
            ("She speaks the caller's language", "Anna speaks more than 90 languages, including Spanish, Mandarin, Vietnamese, Arabic and Russian. Your team reads the summary in English."),
            ("Every call is summarized", "Each call lands in the inbox with a summary and the transcript, filed on the patient's chart."),
            ("She calls patients before and after surgery", "Anna calls the day before with arrival instructions and checks in after surgery, and anything concerning goes to a nurse."),
        ],
        "faq": [
            ("Can Anna take over from our after-hours answering service?", "She can take most of its work. Anna answers at any hour, books and moves visits and takes messages, and calls about symptoms reach your nurses as urgent first thing."),
            ("Does Anna work with our phone system?", "Anna answers on your practice's existing number on a real phone line. Tell us your phone provider on the demo and we'll show you how calls reach her."),
            ("How is Anna priced?", "The voice agent is billed by usage. We give you a number for all of Arrow on the demo, with no setup or onboarding fees."),
        ],
    },
    {
        "slug": "intake", "group": "Front office", "name": "Intake and referrals", "menu": "Faxes, paperwork, auths and case prep.",
        "h1": "Arrow turns each referral fax into a case that is booked, authorized and ready for surgery.",
        "p": "Arrow reads every fax as it arrives and files it on the right chart. It sends the paperwork to the patient's phone, checks coverage, "
             "builds the prior auth from the signed note and chases whatever the case is still missing, so nothing is cancelled the week of surgery.",
        "facts": [("Faxes read and filed", "Matched to the right chart in your EMR"), ("Coverage checked 4 times", "At booking, a week, 72 hours and the day before"), ("Auths caught at booking", "Drafted from the signed note")],
        "panel": ("dp-intake", "Maria L. · right knee arthroscopy", "Referred by Dr. Lee · UnitedHealthcare", [
            ("Referral fax", "rows", [("Fax from Dr. Lee's office", "Right knee pain, MRI report attached", "Read", "ok"),
                                      ("Matched to Maria L.", "Filed on her chart in your EMR", "Filed", "ok"),
                                      ("Consult time", "Texted to Maria", "Sent", "blue")]),
            ("Paperwork", "rows", [("Intake form", "Finished on her phone", "Done", "ok"),
                                   ("Insurance card", "Photo read into her chart", "Done", "ok"),
                                   ("Consent", "Sent for signature after the consult", "Sent", "blue")]),
            ("Coverage and auth", "rows", [("UnitedHealthcare commercial", "Eligibility checked", "Active", "ok"),
                                           ("29881-RT · knee arthroscopy", "This plan requires a prior auth", "Auth needed", "wait"),
                                           ("Auth request", "Drafted from Dr. Hale's signed consult note", "Sent", "blue")]),
            ("Ready for surgery", "rows", [("Prior auth", "UnitedHealthcare · 29881", "Approved", "ok"),
                                          ("History and physical", "Received from Dr. Lee's office", "Done", "ok"),
                                          ("Copay", "Paid by text link", "Done", "ok"),
                                          ("Coverage, morning before", "Rechecked", "Active", "ok")]),
        ], "Sample patient and data. Everything Arrow does here is written back to your EMR."),
        "features": [
            ("Referral faxes are read and filed", "Each fax is read, matched to the patient and filed on the chart. Records, clearances and labs that arrive later are attached to the case they belong to."),
            ("Paperwork goes to the patient's phone", "Intake, consents and the copay go out by text or email, and patients finish them before the visit."),
            ("Coverage is checked, then checked again", "Eligibility is checked at booking, then a week, 72 hours and the morning before. If a Medicare Advantage plan has replaced original Medicare, the case moves to the plan that pays."),
            ("Prior auths are caught at booking", "Every scheduled procedure is checked against the patient's plan. When an auth is needed, Arrow drafts it from the signed note and tracks it until the payer answers."),
            ("Every case shows what it still needs", "A work queue sorted by day of surgery shows each case's missing H&P, consent, clearance or imaging, and Arrow requests it days ahead."),
            ("A changed procedure updates the auth", "If the plan changes, such as a second level, the auth is flagged while the payer still accepts an update."),
        ],
        "faq": [
            ("Does Arrow call payers about auths?", "Arrow drafts and tracks each auth today. Calls to payers on your behalf, including the time on hold, are coming."),
            ("Where do the faxes come in?", "Faxes keep arriving at your existing fax number. Arrow reads them as they come in and files each one on the chart in your EMR."),
            ("How does Arrow know a case is ready?", "For every case it shows what this procedure, payer and facility require, what is still outstanding and when to follow up, so a missing H&P, consent, clearance or auth turns up days before surgery."),
        ],
    },
    {
        "slug": "scribe", "group": "Visit", "name": "Payer-aware scribe", "menu": "Op notes checked against the patient's plan.",
        "h1": "The payer-aware scribe writes the op note the patient's plan will pay for.",
        "p": "The surgeon dictates as usual. Arrow checks the note against this patient's own policy and the auth on file, texts the surgeon "
             "when something the payer needs is missing, and writes the finished note back into your EMR for the surgeon to sign.",
        "facts": [("Inside your EMR", "SIS, HST Pathways, ModMed, Epic and more"), ("No login for surgeons", "Questions arrive by text"), ("Every surgical specialty", "Ortho, spine, ENT, plastics and more")],
        "panel": ("dp-scribe", "Maria L. · right knee arthroscopy", "Dr. Hale · UnitedHealthcare · auth on file for 29881", [
            ("Dr. Hale dictates", "voice", ("Dr. Hale, dictating the op note", "Right knee arthroscopy. Partial meniscectomy, trimmed back to a stable rim. No complications.", ["Partial meniscectomy"])),
            ("Checked against the plan", "rows", [("Auth on file", "UnitedHealthcare · 29881, one meniscus", "On file", "ok"),
                                                 ("Which meniscus?", "One codes as 29881, both as 29880. The note doesn't say.", "Ask", "wait"),
                                                 ("Laterality", "Right knee, in the note and the auth", "Matches", "ok")]),
            ("Dr. Hale answers a text", "chat", [("a", "Did you trim the medial meniscus, the lateral, or both? It changes the code."), ("p", "Both"),
                                                 ("a", "Thanks. I've updated the note and requested the auth change to 29880.")]),
            ("Back in SIS, ready to sign", "rows", [("Op note", "Partial medial and lateral meniscectomy, right knee", "In SIS", "ok"),
                                                   ("29880-RT", "Supported by the note", "Coded", "ok"),
                                                   ("Auth update to 29880", "Sent to UnitedHealthcare", "Requested", "blue"),
                                                   ("Payer check", "Everything this plan asks for is in the note", "Passed", "ok")]),
        ], "Sample patient and data. Nothing is filed or billed until the surgeon signs."),
        "features": [
            ("Arrow reads this patient's own policy", "Before the case, Arrow pulls what this patient's plan requires for this procedure: the auth, the documentation the payer's medical policy asks for, and the codes it covers."),
            ("The op note is checked as it is dictated", "Arrow reads the note against that policy and the auth, and finds what causes denials: a missing measurement, an unstated side, or a step done in the room that the auth doesn't cover."),
            ("The surgeon answers a text", "Each gap becomes one short question sent to the surgeon's phone. There is no app or login, and most questions take a word to answer."),
            ("The note goes back into your EMR", "The answers are written into the op note in your EMR or your center's software for the surgeon to sign."),
            ("Codes come from the signed note", "Each code is checked against the note and the auth, including modifiers, laterality and the most specific diagnosis code the note supports."),
            ("A changed procedure is caught the same day", "When what was done in the room doesn't match the auth, such as an added level or both menisci instead of one, Arrow drafts the auth update while the payer still accepts it."),
        ],
        "faq": [
            ("Who is responsible for what goes in the note?", "The surgeon. Arrow drafts and checks, and nothing is filed or billed until the surgeon signs."),
            ("Do our surgeons have to use Arrow?", "No. Arrow works from the op notes already in your EMR or your center's software, and questions reach the surgeon by text, so independent surgeons don't need a login."),
            ("Does Arrow listen during the case?", "Op notes drafted live in the OR are coming. Today the note is drafted from the dictation, the preference card and the case record, then checked against the patient's plan."),
        ],
    },
    {
        "slug": "clinic-notes", "group": "Visit", "name": "Clinic notes", "menu": "The consult note drafted from the visit.",
        "h1": "Arrow drafts the clinic note from the conversation in the room, and the surgeon signs it.",
        "p": "In clinic, Arrow drafts the note from the visit, with the history, exam, imaging and plan. It checks the plan against the patient's "
             "coverage, starts the prior auth when surgery is decided, and writes the signed note back into your EMR.",
        "facts": [("Drafted from the visit", "History, exam, imaging and plan"), ("Signed in your EMR", "Nothing is filed until the surgeon signs"), ("Starts the auth", "From the signed note")],
        "panel": ("dp-clinic", "Maria L. · consult", "Dr. Hale · right knee · UnitedHealthcare", [
            ("In the room", "voice", ("Dr. Hale and Maria, in clinic", "It's been catching on the inside of your right knee for three months, and the MRI shows a meniscus tear. Therapy hasn't helped, so let's scope it.", ["three months", "meniscus tear", "Therapy hasn't helped"])),
            ("The note drafts", "rows", [("History", "Right knee catching for three months", "Drafted", "ok"),
                                         ("Imaging", "MRI report: medial meniscus tear", "Attached", "ok"),
                                         ("Plan", "Right knee arthroscopy", "Drafted", "ok")]),
            ("Checked against the plan", "rows", [("Conservative care", "Six weeks of physical therapy on the chart", "Found", "ok"),
                                                  ("Diagnosis", "Coded to the side and the meniscus", "Specific", "ok"),
                                                  ("Prior auth", "UnitedHealthcare needs one for 29881", "Started", "blue")]),
            ("Signed", "rows", [("Consult note", "Signed by Dr. Hale", "In your EMR", "ok"),
                                ("Surgery", "Booked, with the auth request attached", "Booked", "ok")]),
        ], "Sample patient and data. The surgeon reviews and signs every note."),
        "features": [
            ("The note drafts from the visit", "The history, exam, imaging findings and plan are drafted from the conversation in the room, so the surgeon isn't typing between patients."),
            ("Imaging and outside records are attached", "Reports and records already on the chart are pulled into the note where they belong."),
            ("The plan is checked against coverage", "Arrow looks for what the patient's plan needs before surgery, such as documented conservative care, while the patient is still in clinic."),
            ("Diagnosis codes are specific", "Each diagnosis is coded to the side, type and stage the note supports, so the claim isn't denied for an unspecified code."),
            ("The auth starts from the signed note", "When surgery is decided, the prior auth request is drafted from the signed consult note and tracked until the payer answers."),
            ("The note is written back to your EMR", "The signed note goes to the chart in your EMR, where your staff already look."),
        ],
        "faq": [
            ("Who reviews the clinic note?", "The surgeon. Arrow drafts the note, and nothing is filed until the surgeon reviews and signs it."),
            ("Does it work for follow-up visits too?", "Yes. Post-op and follow-up visits draft the same way, and each one is filed on the chart in your EMR."),
            ("Which specialties does it know?", "Any surgical specialty, including orthopedics, spine, neurosurgery, ENT, plastics, podiatry, ophthalmology, GI, general surgery, urology and pain."),
        ],
    },
    {
        "slug": "billing", "group": "Back office", "name": "Billing", "menu": "Coding, claims and denials, done by Arrow.",
        "h1": "Arrow does your billing, in place of an outside billing company.",
        "p": "Arrow codes each case from the signed note, builds the facility and professional claims and works every denial. Your staff see every "
             "claim, and a person on our billing team handles anything that needs one, like paper mail and escalated calls.",
        "facts": [("Replaces your billing company", "No share of collections to a vendor"), ("Denials worked every 30 days", "Patterns flagged at the third one"), ("A person when you need one", "Our billing team, not an offshore queue")],
        "panel": ("dp-billing", "Claims for Maria L. and this week's cases", "Midtown Surgery Center · December", [
            ("Claims built", "rows", [("Facility claim", "29880-RT, supplies and the room", "Built", "ok"),
                                      ("Professional claim", "Dr. Hale · 29880-RT", "Built", "ok"),
                                      ("UnitedHealthcare rules", "Auth, modifiers and diagnosis checked", "Passed", "ok")]),
            ("A pattern in denials", "rows", [("Aetna · 63030 · auth not on file", "Third denial with this payer, code and reason", "Pattern", "wait"),
                                              ("4 upcoming Aetna 63030 cases", "Auth checked before each one", "Fixed ahead", "blue"),
                                              ("3 denied claims", "Appeals drafted with the notes attached", "Worked", "ok")]),
            ("Followed up", "rows", [("Denied claims", "Each worked at least every 30 days", "On schedule", "ok"),
                                     ("Paper mail and escalated calls", "Handled by our billing team", "Handled", "ok"),
                                     ("Your billing manager", "Sees every claim and can step in", "Visible", "blue")]),
            ("Paid", "rows", [("UnitedHealthcare payment", "Maria L. · facility and professional", "Posted", "ok"),
                              ("Patient balance", "Texted to Maria with a pay link", "Sent", "blue")]),
        ], "Sample data. Claims are built and checked in Arrow today, and the clearinghouse connection that submits them is in progress."),
        "features": [
            ("Arrow is your biller", "Arrow takes over from the outside billing company. It codes each case from the signed note and builds the claims, so no share of collections goes to a vendor."),
            ("Facility and professional claims, kept apart", "The facility claim carries the room, supplies and implants. The surgeon's and anesthesia's professional claims are built separately from the same signed note."),
            ("Denial patterns are caught early", "Denials are grouped by payer, code and reason as they come in. When the same one repeats, Arrow flags it and checks the upcoming cases with that payer and code before their claims go out."),
            ("Every denial is worked on a schedule", "Each denied claim is worked at least every 30 days, with the correction or appeal drafted and the note attached. Your billing manager sees each one and how long since it was last worked."),
            ("Out-of-network cases are tracked through IDR", "Each underpaid line gets its own clock for open negotiation and the filing window, and the evidence is built from the chart."),
            ("Patient balances go out by text", "Copays are collected before the case, and balances after it go out by text with a link to pay."),
        ],
        "faq": [
            ("Our billing is outsourced today. Can Arrow replace that company?", "Yes. Arrow takes over the billing from the outside company. We plan the handoff with you so no claim or denial is dropped while it moves to Arrow."),
            ("We have our own billers. Is this for us?", "Yes. If you keep billers on staff, they oversee the queues and make the judgment calls while Arrow does the repetitive work. If you'd rather hand it all off, our billing team works the claims for you."),
            ("Are claims submitted electronically today?", "Claims are built and checked in Arrow today. The clearinghouse connection that submits them and posts remittances is in progress, and we'll walk you through its status on the demo."),
        ],
    },
    {
        "slug": "surgeon-pay", "group": "Back office", "name": "Surgeon pay", "menu": "Payouts split from what was collected.",
        "h1": "Arrow works out each surgeon's pay from what was actually collected.",
        "p": "When a payment posts, Arrow splits it by each contract across surgeon, assistant, anesthesia and the facility, with salary draws and "
             "IDR awards on the same line. Every surgeon gets a statement they can follow, and nobody keeps a month-end spreadsheet.",
        "facts": [("14 contract formulas", "Flat percentages to tiered splits"), ("IDR awards included", "Split from the day the dispute opens"), ("A statement per surgeon", "Every line traceable to a case")],
        "panel": ("dp-pay", "December close", "Midtown Surgery Center · 6 surgeons", [
            ("Payments posted", "rows", [("UnitedHealthcare", "Maria L. · 29880-RT · facility and professional", "Posted", "ok"),
                                         ("Aetna", "Two lumbar cases · Dr. Okafor", "Posted", "ok")]),
            ("Split by contract", "rows", [("Dr. Hale · primary surgeon", "Tiered split, per his contract", "Split", "ok"),
                                           ("Assistant surgeon", "Per case", "Split", "ok"),
                                           ("Anesthesia", "Per contract", "Split", "ok"),
                                           ("Facility", "Room, supplies and implants", "Split", "ok")]),
            ("Draws and IDR", "rows", [("Dr. Okafor · salary draw", "Carried forward to January", "Carried", "blue"),
                                       ("IDR award · Cigna", "Split from the day the dispute opened", "Added", "ok")]),
            ("Month close", "rows", [("Statements", "One per surgeon, line by line", "Ready", "ok"),
                                     ("Sign-offs", "Waiting on two partners", "In review", "wait")]),
        ], "Sample data and surgeons."),
        "features": [
            ("14 contract formulas", "From flat percentages to tiered splits, set up from each physician's contract."),
            ("Primary and assistant splits", "Primary and assistant surgeon shares, pooled or per case."),
            ("IDR awards split from the day the dispute opens", "Out-of-network awards land on the right lines when they arrive."),
            ("Draws and expenses carried forward", "Salary draws carry forward and expenses owed back are taken from the right statement."),
            ("Month close with sign-offs", "Partners sign off on the close, and every surgeon gets a statement they can follow line by line."),
            ("Works from your current data", "Payouts can run beside your current system from CSV, Excel or 835 files."),
        ],
        "faq": [
            ("Can Arrow handle our partners' contracts?", "Yes. Arrow has 14 contract formulas, from flat percentages to tiered splits, and we set them up from each physician's contract with you."),
            ("Can we use payouts without the rest of Arrow?", "Yes. Payouts can run beside your current system from CSV, Excel or 835 files."),
            ("Do surgeons see their own statements?", "Yes. Each surgeon gets a statement they can follow line by line, down to the case and the CPT code."),
        ],
    },
]
BY = {p["slug"]: p for p in PRODUCTS}


def in_group(g):
    return [p for p in PRODUCTS if p["group"] == g]


def menu():
    """The header's Products menu, in the main site's menu markup (site.js opens it; on phones it sits inline)."""
    arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
    cols = "".join(f'<div class="nv-c"><p class="nv-e">{E(g)}</p>' + "".join(
        f'<a class="nv-a nv-ai" href="/{p["slug"]}">{icon_img(p, 40) if "icon" in p else ""}<b>{E(p["name"])}</b><span>{E(p["menu"])}</span></a>' for p in in_group(g)) + "</div>" for g in GROUPS)
    return (f'<div class="mega nv nv-list sg-nv" id="m-prod" role="region" aria-label="Products"><div class="nv-p"><div class="nv-g">{cols}</div>'
            "</div></div>")


def hero(eyebrow, h1, p, facts, pnl, second=("Watch the tour", "/tour")):
    fx = "".join(f'<li><b>{E(a)}</b><span>{E(b)}</span></li>' for a, b in facts)
    return (f'<section class="xh"><div class="xh-w"><div class="xh-c"><p class="xh-eye">{E(eyebrow)}</p><h1 class="xh-h">{E(h1)}</h1>'
            f'<p class="xh-p">{E(p)}</p><ul class="xh-fx">{fx}</ul>'
            f'<p class="xh-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb xh-2" href="{second[1]}">{E(second[0])}</a></p></div>'
            f'<div class="xh-r">{panel(*pnl)}</div></div></section>')


GROUP_LINE = {"Front office": "Before the case: the phones, referrals, paperwork, auths and case prep.",
              "Visit": "In clinic and after the case: the notes, checked against the patient's plan.",
              "Back office": "After the case: the billing, denials and each surgeon's pay."}


def tiles():
    """The home page's three groups, each with its two products and a link to each page."""
    cards = ""
    for g in GROUPS:
        items = "".join(f'<li><a href="/{p["slug"]}"><b>{E(p["name"])}</b><span>{E(p["menu"])}</span>{ARROW}</a></li>' for p in in_group(g))
        cards += f'<div class="pt3-c"><p class="sg-k">{E(g)}</p><p class="pt3-l">{E(GROUP_LINE[g])}</p><ul class="pt3-ps">{items}</ul></div>'
    return (f'<section class="sg sg-band" id="products"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Products</p><h2>Arrow covers the whole case, from the first call to the surgeon\'s pay. '
            f'<span>You can start with one product and add the rest once it\'s working.</span></h2></div><div class="pt3">{cards}</div></div></section>')


def page_body(slug, faq_fn, close_html):
    p = BY[slug]
    feats = "".join(f'<li>{CHK}<div><h3>{E(t)}</h3><p>{E(d)}</p></div></li>' for t, d in p["features"])
    others = "".join(f'<a class="pt-nx" href="/{o["slug"]}"><span class="sg-k">{E(o["group"])}</span><b>{E(o["name"])}</b><span>{E(o["menu"])}</span>{ARROW}</a>'
                     for o in PRODUCTS if o["slug"] != slug)
    return (hero(f'{p["group"]} · {p["name"]}', p["h1"], p["p"], p["facts"], p["panel"])
            + f'<section class="sg sg-band"><div class="sg-w"><div class="sg-h"><p class="sg-eye">What it does</p><h2>{E(p["name"])} works inside the EMR you already use. '
              f'<span>Everything Arrow does is written back to your EMR, where your staff already look.</span></h2></div><ul class="pf">{feats}</ul></div></section>'
            + faq_fn([(p["name"], p["faq"])], "Questions")
            + f'<section class="sg"><div class="sg-w"><div class="sg-h"><h2>The rest of Arrow for Surgery. <span>Every product works from the same case.</span></h2></div><div class="pt-nxs">{others}</div></div></section>'
            + close_html + PANEL_JS)


# Dec 17, Yaniv: the home page "just looks like a scribe company". The home hero follows one case through all of Arrow,
# front office to visit to back office, so the scribe reads as one part of the whole.
CASE_PANEL = ("dp-case", "Maria L. · right knee arthroscopy", "One case through Arrow, inside the center's EMR", [
    ("Front office: booked", "rows", [("Call from Maria L.", "Anna answered and booked a consult with Dr. Hale", "Booked", "ok"),
                                      ("Referral fax from Dr. Lee", "Read and filed on Maria's chart", "Filed", "ok"),
                                      ("Intake forms", "Texted to Maria and returned the same day", "Done", "ok")]),
    ("Before surgery: authorized", "rows", [("Coverage", "UnitedHealthcare, checked at booking and again the week of surgery", "Active", "ok"),
                                            ("Prior auth for 29881", "Built from the signed consult note", "Approved", "ok"),
                                            ("Case readiness", "Consent, H&P and imaging on file", "Ready", "ok")]),
    ("Visit: note checked", "rows", [("Op note from Dr. Hale's dictation", "Checked against Maria's plan and the auth on file", "Checked", "ok"),
                                     ("Which meniscus was trimmed?", "Asked Dr. Hale by text, and he answered", "Answered", "blue"),
                                     ("Note back in SIS", "Coded 29880-RT and ready to sign", "Ready", "ok")]),
    ("Back office: paid", "rows", [("Facility and professional claims", "Built from the signed note and sent", "Sent", "blue"),
                                   ("UnitedHealthcare", "Paid on the first submission", "Paid", "ok"),
                                   ("Dr. Hale's statement", "His share split by his contract", "Posted", "ok")]),
], "Sample patient and data. Everything Arrow does here is written back to the center's EMR.")


# ------------------------------------------------------------------ Dec 17 clarity pass (Yaniv: "less words more graphics")
# Headlines of 12 words or fewer, one sentence under them, the facts as short chips, and three "moments" in place of
# six feature cards. Each product gets one of the FLORA tiles already on the site (website/img/surgery).
SHORT = {
    "phones": ("Anna answers every call and books the visit.",
               "She picks up on your number at any hour, in the caller's language, and books into your EMR's schedule.",
               "j-booked",
               [("Call answered", "Maria L. · new consult", "Picked up on the first ring", "Answered", "ok"),
                ("Visit booked", "Thursday 2:30 · Dr. Hale", "In your EMR's schedule", "Booked", "ok"),
                ("Summary filed", "Call summary and transcript", "On Maria's chart", "Filed", "ok")]),
    "intake": ("Every referral fax becomes a case that is ready for surgery.",
               "Arrow files the fax, sends the paperwork, checks coverage and builds the auth.",
               "j-referral",
               [("Fax read", "Referral from Dr. Lee", "Filed on Maria's chart", "Filed", "ok"),
                ("Coverage checked", "UnitedHealthcare", "Checked at booking and the week of surgery", "Active", "ok"),
                ("Auth approved", "Prior auth for 29881", "Built from the signed note", "Approved", "ok")]),
    "scribe": ("Op notes written the way the patient's plan pays for them.",
               "The surgeon dictates as usual, and Arrow checks the note against the plan before it is signed.",
               "r-opnote-240",
               [("Dictated", "Dr. Hale · right knee", "Partial meniscectomy", "Heard", "blue"),
                ("Asked by text", "Which meniscus?", "Dr. Hale answered \"Both\"", "Answered", "blue"),
                ("Back in your EMR", "Coded 29880-RT", "Ready to sign", "Passed", "ok")]),
    "clinic-notes": ("Arrow drafts the clinic note from the visit.",
                     "Arrow writes the history, exam, imaging and plan, and the surgeon signs it in your EMR.",
                     "j-consult",
                     [("In the room", "Dr. Hale and Maria", "Right knee, three months", "Listening", "blue"),
                      ("Note drafted", "History, exam, imaging, plan", "Ready for review", "Drafted", "ok"),
                      ("Signed", "In your EMR", "The auth starts from it", "Signed", "ok")]),
    "billing": ("Arrow does your billing, in place of a billing company.",
                "Arrow codes, bills and works every denial, with a person on our team when you need one.",
                "j-claim",
                [("Claim built", "Facility and professional", "From the signed note", "Sent", "blue"),
                 ("Pattern flagged", "Aetna 63030, third denial", "Fixed before the next claim", "Flagged", "wait"),
                 ("Paid", "UnitedHealthcare", "On the first submission", "Paid", "ok")]),
    "surgeon-pay": ("Each surgeon's pay, worked out from what was collected.",
                    "Arrow splits every payment by contract and gives each surgeon a statement they can follow.",
                    "j-payout",
                    [("Payment posted", "UnitedHealthcare", "29880-RT · Maria L.", "Posted", "ok"),
                     ("Split by contract", "Surgeon, assistant, facility", "Tiered split applied", "Split", "blue"),
                     ("Statement sent", "Dr. Hale · December", "Every line traced to a case", "Sent", "ok")]),
}
for _s, (_h, _p, _i, _m) in SHORT.items():
    BY[_s].update(h1=_h, p=_p, icon=_i, moments=_m)

ART_V = "20261215b"
def icon_img(p, size=56):
    return (f'<img class="pt-ico" src="/img/surgery/{p["icon"]}.webp?v={ART_V}" width="{size}" height="{size}" alt="" '
            f'loading="lazy" decoding="async">')


def hero(eyebrow, h1, p, facts, pnl, second=("Watch the tour", "/tour")):
    fx = "".join(f'<li>{E(a)}</li>' for a, _ in facts)
    return (f'<section class="xh"><div class="xh-w"><div class="xh-c"><p class="xh-eye">{E(eyebrow)}</p><h1 class="xh-h">{E(h1)}</h1>'
            f'<p class="xh-p">{E(p)}</p><ul class="xh-chips">{fx}</ul>'
            f'<p class="xh-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb xh-2" href="{second[1]}">{E(second[0])}</a></p></div>'
            f'<div class="xh-r">{panel(*pnl)}</div></div></section>')


def tiles():
    """The home page's three groups, each product with its FLORA tile and a link to its page."""
    cards = ""
    for g in GROUPS:
        items = "".join(f'<li><a href="/{p["slug"]}">{icon_img(p, 48)}<b>{E(p["name"])}</b><span>{E(p["menu"])}</span>{ARROW}</a></li>' for p in in_group(g))
        cards += f'<div class="pt3-c"><p class="sg-k">{E(g)}</p><ul class="pt3-ps">{items}</ul></div>'
    return (f'<section class="sg sg-band" id="products"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Products</p>'
            f'<h2>Six products that cover a case from the first call to the surgeon\'s pay.</h2></div><div class="pt3">{cards}</div></div></section>')


def moments(p):
    cards = "".join(f'<li><p class="mo-n"><span>{i + 1}</span>{E(cap)}</p><div class="mo-c"><div><b>{E(t)}</b><span>{E(s)}</span></div>'
                    f'<em class="oc-p oc-{tone}">{E(pill)}</em></div></li>' for i, (cap, t, s, pill, tone) in enumerate(p["moments"]))
    return (f'<section class="sg sg-band"><div class="sg-w"><div class="sg-h"><h2>How it works, in three steps.</h2></div>'
            f'<ol class="mo">{cards}</ol></div></section>')


def others(slug):
    items = "".join(f'<li><a href="/{o["slug"]}">{icon_img(o, 64)}<b>{E(o["name"])}</b></a></li>' for o in PRODUCTS if o["slug"] != slug)
    return f'<section class="sg"><div class="sg-w"><div class="sg-h"><h2>The rest of Arrow for Surgery.</h2></div><ul class="ox">{items}</ul></div></section>'


def page_body(slug, faq_fn, close_html):
    p = BY[slug]
    return (hero(f'{p["group"]} · {p["name"]}', p["h1"], p["p"], p["facts"], p["panel"]) + moments(p)
            + others(slug) + faq_fn([(p["name"], p["faq"])], "Questions") + close_html + PANEL_JS)
