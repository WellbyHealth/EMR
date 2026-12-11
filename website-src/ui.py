"""Product UI mockups for Arrow, rendered as HTML. Sample data only."""

def timeline(name="Maya Patel", meta="42 · Primary care · Dr. Lee", visit="Annual wellness visit", codes="99396, 36415", cash=False, vet=False, dental=False):
    # dental: Harbor Dental's cleaning, a recall text, the claim to the dental plan and the copay (Dec 10, Yaniv).
    msg = ('"Thanks! Can you book my next cleaning?"', "Text · answered by Anna") if dental else ('"Thanks! When are my labs back?"', "Text · answered by Anna")
    payer = "Delta Dental PPO" if dental else "Aetna"
    ini = "".join(w[0] for w in name.split()[:2])
    return f'''<div class="ui"><div class="ui-h"><div class="av">{ini}</div><div><b>{name}</b><div class="muted" style="font-size:12px">{meta}</div></div><span class="sp pill t">Balance $0</span></div>
<ul class="tl">
<li><span class="ic i-ai">AI</span><div><b>{visit}</b><small>Note drafted by scribe · signed</small></div><time>9:42</time></li>
<li><span class="ic i-msg">SMS</span><div>{msg[0]}<small>{msg[1]}</small></div><time>10:05</time></li>
{('<li><span class="ic i-pay">$</span><div>Paid at checkout · $185.00<small>Card on file · receipt texted</small></div><time>10:06</time></li>') if (cash or vet) else (f'<li><span class="ic i-claim">CL</span><div>Claim submitted · {payer}<small>{codes} · scrubbed, no errors</small></div><time>10:06</time></li><li><span class="ic i-pay">$</span><div>Copay paid · $40.00<small>Payment link · card on file</small></div><time>10:11</time></li>')}{'<li><span class="ic i-msg">CAL</span><div>Next cleaning booked · Jun 15, 8:00<small>Six-month recall · confirmation texted</small></div><time>10:12</time></li>' if dental else ""}
</ul></div>'''

def scribe(lines=None, note=None, pills=None):
    lines = lines or ['"Any chest pain or shortness of breath?"', '"No, just tired in the afternoons."', '"Let\'s check a CBC and a thyroid panel."']
    note = note or [("Subjective", "Afternoon fatigue x 3 weeks. Denies chest pain, SOB."), ("Assessment", "Fatigue, unspecified (R53.83)."), ("Plan", "CBC, TSH. Follow up in 2 weeks by portal.")]
    l = "".join(f'<div class="bub ai">{x}</div>' for x in lines)
    n = "".join(f"<div class='soap-h'>{h}</div><p>{p}</p>" for h, p in note)
    return f'''<div class="ui"><div class="ui-h"><span class="ic i-ai" style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:10px;font-weight:700">AI</span><b>Ambient scribe</b><span class="sp wave"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)"><div class="chat" style="border-right:1px solid var(--line)">{l}</div><div class="ui-b soap">{n}<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">{"".join(f'<span class="pill {c}">{x}</span>' for x, c in zip(pills or ["99214", "R53.83", "Orders queued"], ["b", "b", "g"]))}</div></div></div></div>'''

def claims(dental=False):
    rows = [("J. Alvarez", "BCBS", "$212.00", "g", "Paid"), ("M. Chen", "Aetna", "$148.00", "b", "Submitted"), ("R. Okafor", "UHC", "$96.00", "y", "Needs info"), ("L. Brooks", "Cigna", "$310.00", "r", "Denied · appeal drafted"), ("S. Kim", "Medicare", "$184.50", "g", "Paid")]
    if dental:  # Harbor Dental's claims, with dental plans and CDT work (Dec 10)
        rows = [("P. Mehta", "Delta Dental", "$214.00", "g", "Paid"), ("M. Ellison", "MetLife", "$1,250.00", "b", "Submitted · X-rays attached"), ("K. Tanaka", "Cigna Dental", "$186.00", "y", "Needs perio chart"), ("A. Grant", "Guardian", "$285.00", "r", "Denied · appeal drafted"), ("H. Fischer", "Delta Dental", "$162.00", "g", "Paid")]
    tr = "".join(f'<tr><td>{a}</td><td>{b}</td><td class="n">{c}</td><td><span class="pill {d}">{e}</span></td></tr>' for a, b, c, d, e in rows)
    return f'''<div class="ui"><div class="ui-h"><b>Claims</b><span class="sp pill g">97.8% clean claim rate</span></div><table class="tbl" role="presentation"><thead><tr><th>Patient</th><th>Payer</th><th style="text-align:right">Amount</th><th>Status</th></tr></thead><tbody>{tr}</tbody></table></div>'''

def inbox():
    items = [("MP", "", "Maya Patel", "SMS", "When are my labs back?"), ("DR", "p", "Dan Ruiz", "Voicemail", "Calling to reschedule Thursday…"), ("KL", "b", "Kim Lau", "Portal", "Is the rash cream safe while nursing?"), ("TO", "s", "Tom Owens", "Email", "Receipt for my last visit please")]
    li = "".join(f'<li style="display:flex;gap:10px;align-items:center;padding:9px 14px;border-bottom:1px solid #f3efe9"><div class="av {c}">{i}</div><div style="min-width:0;flex:1"><b style="font-size:13px">{n}</b> <span class="pill t">{ch}</span><div class="muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{m}</div></div></li>' for i, c, n, ch, m in items)
    return f'''<div class="ui"><div class="ui-h"><b>Unified inbox</b><span class="sp muted" style="font-size:12px">Text · Email · Calls · Portal · Notes</span></div><ul style="list-style:none;margin:0;padding:0">{li}</ul></div>'''

def dispense():
    rows = [("Vitamin D3 5,000 IU", "60 caps", "$24.00"), ("Magnesium glycinate", "120 caps", "$31.00"), ("Omega-3 1,000 mg", "90 softgels", "$38.00")]
    tr = "".join(f'<tr><td>{a}<div class="muted" style="font-size:11px">{b}</div></td><td class="n">{c}</td></tr>' for a, b, c in rows)
    return f'''<div class="ui"><div class="ui-h"><span class="ic i-rx" style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:10px;font-weight:700">RX</span><b>Protocol · Energy reset</b><span class="sp pill g">Ordered</span></div><table class="tbl" role="presentation"><tbody>{tr}</tbody></table><div class="ui-b" style="display:flex;justify-content:space-between;font-size:12px"><span class="muted">Ships direct · auto-ship 60 days</span><b>$93.00</b></div></div>'''

def spend():
    bills = [("Henry Schein", "Medical supplies", "$1,284.10", "y", "Approve"), ("LabCorp", "Lab services", "$642.00", "g", "Scheduled"), ("Office lease", "Rent", "$6,500.00", "g", "Autopay")]
    tr = "".join(f'<tr><td>{a}<div class="muted" style="font-size:11px">{b}</div></td><td class="n">{c}</td><td><span class="pill {d}">{e}</span></td></tr>' for a, b, c, d, e in bills)
    bud = [("Supplies", 72), ("Marketing", 41), ("Software", 18)]
    bb = "".join(f'<div style="display:grid;grid-template-columns:80px minmax(0,1fr) 36px;gap:10px;align-items:center;font-size:12px;margin-top:8px"><span>{a}</span><div class="bar"><i style="width:{p}%"></i></div><span class="muted">{p}%</span></div>' for a, p in bud)
    return f'''<div class="ui"><div class="ui-h"><b>Bills and spend</b><span class="sp muted" style="font-size:12px">December</span></div><table class="tbl" role="presentation"><tbody>{tr}</tbody></table><div class="ui-b"><b style="font-size:12px">Budget used</b>{bb}</div></div>'''

def assistant(q="Which patients have an unpaid balance over $200 and a visit next week?"):
    return f'''<div class="ui"><div class="ui-h"><span class="ic i-ai" style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:10px;font-weight:700">AI</span><b>Ask Anna</b></div><div class="chat"><div class="bub me">{q}</div><div class="bub ai"><b>4 patients, $1,382 total.</b> Want me to text each one a payment link before their visit?<table class="tbl" role="presentation" style="margin-top:8px;background:#fff;border-radius:8px"><tbody><tr><td>L. Brooks</td><td class="n">$480</td><td>Tue</td></tr><tr><td>R. Okafor</td><td class="n">$356</td><td>Wed</td></tr><tr><td>J. Diaz</td><td class="n">$312</td><td>Thu</td></tr><tr><td>A. Grant</td><td class="n">$234</td><td>Fri</td></tr></tbody></table></div><div class="bub me">Yes, send them.</div></div></div>'''

def schedule():
    ev = {
        "9:00": '<div class="ev a">Maya Patel · Follow-up<small>Booked by front desk</small></div>',
        "9:30": '<div class="ev v">Dan Ruiz · Moved from Thu<small>Rescheduled by Arrow voice agent, 11:48 pm</small></div>',
        "10:00": '<div class="ev h">New patient · Sara Lin<small>Booked by her AI assistant via Arrow booking API</small></div>',
        "10:30": '<div class="ev v">Gap filled · Tom Owens<small>Waitlist offer accepted by text</small></div>',
    }
    rows = "".join(f'<div class="t">{t}</div><div class="e">{e}</div>' for t, e in ev.items())
    return f'''<div class="ui"><div class="ui-h"><b>Tuesday · Dr. Lee</b><span class="sp pill g">Fully booked</span></div><div class="cal">{rows}</div></div>'''

def payment():
    return '''<div class="ui"><div class="ui-h"><span class="ic i-pay" style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:12px;font-weight:700">$</span><b>Collected today</b><span class="sp pill g">+18%</span></div><div class="ui-b"><div style="font:500 30px/1 Inter,system-ui,-apple-system,sans-serif;letter-spacing:-.02em">$14,820</div><div class="muted" style="font-size:12px;margin-top:6px">Claims $9,410 · Patients $4,060 · Store $1,350</div></div></div>'''

SCREENS = {"scribe": scribe, "claims": claims, "inbox": inbox, "dispense": dispense, "spend": spend, "assistant": assistant, "timeline": timeline, "schedule": schedule, "payment": payment}
