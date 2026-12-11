"""'A quieter front desk': three bordered columns. Every patient message here is about scheduling."""

import practices

INBOX = '''<div class="fd-inbox">
<div class="fd-m"><span class="fd-ch sms">Text</span><b>Maya Patel</b><p>Running about 15 minutes late, sorry!</p><em>Moved to 2:45 · sent</em></div>
<div class="fd-m"><span class="fd-ch wa">WhatsApp</span><b>Luis Ortega</b><p>Can I bring my son to the same visit on Friday?</p><em>Draft ready for you</em></div>
<div class="fd-m"><span class="fd-ch vm">Voicemail</span><b>Ruth Allen</b><p>“Hi, can we move Thursday to the afternoon?”</p><em>Transcribed · 2 open slots found</em></div>
<div class="fd-m"><span class="fd-ch em">Email</span><b>Ben Carter</b><p>Is there parking at the Elm Street office?</p><em>Answered from your clinic info</em></div>
</div>'''

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]
SLOTS = [["9:00", "", "10:20", "", "2:40"], ["", "9:40", "", "1:15", ""], ["11:00", "", "3:30", "", "4:10"]]

def booking():
    head = "".join(f"<span>{d}<b>{n}</b></span>" for d, n in zip(DAYS, [7, 8, 9, 10, 11]))
    rows = "".join("".join(f'<i class="{"on" if s=="9:40" else ""}">{s}</i>' if s else "<i class=e></i>" for s in r) for r in SLOTS)
    return f'''<div class="fd-book"><p class="fd-bt">Follow-up visit · 20 min<small>Dr. Sarah Lee · Elm Street</small></p>
<div class="fd-days">{head}</div><div class="fd-slots">{rows}</div>
<div class="fd-conf"><span>✓</span>Tue Dec 8, 9:40 am. Confirmation text sent.</div></div>'''

STEPS = [("When booked", "Text", "Confirmation with time, address and parking"),
         ("2 days before", "Text", "Reminder with reply C to confirm, R to reschedule"),
         ("If no reply", "Call", "Arrow voice agent calls to confirm"),
         ("2 hours before", "Text", "Running late? Reply and we'll tell the front desk")]

def reminders():
    s = "".join(f'<li><small>{w}</small><span class="fd-tag">{c}</span><p>{t}</p></li>' for w, c, t in STEPS)
    return f'''<div class="fd-rem"><ol class="fd-seq">{s}</ol>
<div class="fd-ph"><div class="fd-phs"><small class="fd-who"><img src="{practices.src("Elm Street Family Medicine")}" alt="" width="28" height="28">Elm Street Family Medicine</small>
<div class="fd-bb">Hi Dan, reminder: your visit with Dr. Lee is Tue Dec 8 at 9:40 am. Reply C to confirm or R to reschedule.</div>
<div class="fd-bb me">C</div><div class="fd-bb">Thanks, you're confirmed. See you Tuesday.</div></div></div></div>'''

# Dental offices see the same section as Harbor Dental, with a cleaning in place of a follow-up visit (Dec 10, Yaniv:
# "use harbor dental logos etc. for these pages").
DENTAL = [("the Elm Street office", "the Harbor Dental office"), ("Follow-up visit · 20 min", "Cleaning and exam · 60 min"),
          ("Dr. Sarah Lee · Elm Street", "Anya, hygienist · Harbor Dental"), ("Elm Street Family Medicine", "Harbor Dental"),
          ("your visit with Dr. Lee", "your cleaning with Anya")]

def frontdesk(slug=None):
    cols = [("One inbox", "Texts, WhatsApp, email, voicemail and secure messages land in one list, already matched to the patient's chart.", INBOX),
            ("Online booking", "Patients pick from your real openings, by visit type and provider. A slot is gone for everyone else the moment it is booked.", booking()),
            ("Reminders", "Set the sequence once per visit type. If a patient doesn't answer the texts, the voice agent calls.", reminders())]
    if slug == "dental":
        def sw(a):
            for x, y in DENTAL: a = a.replace(x, y)
            return a
        cols = [(h, p, sw(a)) for h, p, a in cols]
    c = "".join(f'<div class="fd-col"><h3>{h}</h3><p>{p}</p><div class="fd-art">{a}</div></div>' for h, p, a in cols)
    return f'''<section class="fsec fd-sec"><div class="wrap">
<h2 class="fd-h" data-words>A quieter front desk.</h2>
<p class="subtext fd-sub">Most scheduling calls never need a person. Your staff picks up the ones that do.</p>
<div class="fd">{c}</div></div></section>'''
