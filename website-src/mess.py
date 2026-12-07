"""The 'before Arrow' scene: the systems a small practice really juggles, drawn as original artifacts
(invented product names), joined by dashed lines. The toggle collapses them into one Arrow window."""

def _a(cls, x, y, w, inner, r=0, m=None, label=""):
    mx, my, mw = m if m else (None, None, None)
    mob = f";--mx:{mx}%;--my:{my}%;--mw:{mw}%" if m else ""
    hide = "" if m else " mx-dm"
    al = f' aria-label="{label}"' if label else ""
    return f'<div class="mx-a {cls}{hide}" style="--x:{x}%;--y:{y}%;--w:{w}%;--r:{r}deg{mob}"{al}>{inner}</div>'

EHR = '''<div class="mx-win mx-ehr"><div class="mx-tb">MedLedger Pro 9.2 - [Patient Chart]<span><i></i><i></i><i></i></span></div>
<div class="mx-menu"><span>File</span><span>Patient</span><span>Encounter</span><span>Billing</span><span>Reports</span><span>Window</span><span>Help</span></div>
<div class="mx-tools">''' + "<i></i>" * 11 + '''</div>
<div class="mx-body"><ul class="mx-list"><li class="mx-find">Find patient…</li><li>Alvarez, Rosa</li><li>Brandt, Theo</li><li>Chen, Wei</li><li class="on">Petrov, Ivan</li><li>Quinn, Dana</li><li>Szabo, Jenna</li><li>Whitaker, D.</li></ul>
<div class="mx-pt"><b>PETROV, IVAN</b> <span>DOB 03/14/1958 · MRN 0048213</span>
<div class="mx-tabs"><span class="on">Encounters</span><span>Meds</span><span>Labs</span><span>Docs</span></div>
<table><tr><th>Date</th><th>Type</th><th>Provider</th><th>Note</th></tr>
<tr><td>11/26/26</td><td>F/U HTN</td><td>Haddad</td><td class="bad">Unsigned</td></tr>
<tr><td>11/04/26</td><td>Labs only</td><td>Lee</td><td>Signed</td></tr>
<tr><td>10/12/26</td><td>Annual</td><td>Haddad</td><td class="bad">Unsigned</td></tr>
<tr><td>08/30/26</td><td>Sick</td><td>Lee</td><td>Signed</td></tr></table>
<div class="mx-btns"><span>New enc.</span><span>Superbill</span><span>Print</span><span>Close</span></div></div></div></div>'''

PORTAL = '''<div class="mx-win mx-portal"><div class="mx-urlbar"><span class="mx-tab on">ClaimLink</span><span class="mx-tab">Eligibility</span><span class="mx-tab">Lab login</span></div>
<div class="mx-url">claimlink-provider.net/claims/edit?id=88213&amp;step=4</div>
<div class="mx-form"><label>Rendering provider NPI</label><i class="err"></i><label>Diagnosis pointer (line 2)</label><i class="err"></i><label>Prior auth #</label><i></i>
<p class="mx-error">Claim rejected. Fix the highlighted fields and resubmit.</p></div></div>'''

FAX = '''<div class="mx-win mx-fax"><div class="mx-tb grey">referral_fax_1204_0931.tif - FaxView<span><i></i><i></i></span></div>
<div class="mx-paper"><b>REFERRAL FOR CONSULTATION</b><p>To: Dr. O. Haddad &nbsp; From: Lakeside Cardiology</p>
<p>Pt: Rosa Alvarez &nbsp; DOB: __/__/1961</p><s></s><s></s><s class="short"></s><p>Reason: abnl stress test, pls see re: ____</p><s></s><s class="short"></s></div>
<div class="mx-fb"><span>Page 1 of 3 · 72%</span><em>Can't attach to chart</em></div></div>'''

PA = '''<div class="mx-win mx-pa"><div class="mx-tb grey">PA_request_semaglutide.pdf<span><i></i></span></div>
<div class="mx-paper"><b>PRIOR AUTHORIZATION REQUEST</b><p>Drug: ______________ &nbsp; Qty: ____</p>
<p>☐ Step therapy tried &nbsp; ☐ BMI ≥ 30 documented</p><p>☐ A1c attached &nbsp; ☐ Chart notes attached</p><s></s><s class="short"></s>
<p class="mx-small">Fax completed form. Allow 72 hours.</p></div></div>'''

SUPERBILL = '''<div class="mx-photo"><div class="mx-sb"><b>SUPERBILL</b><div class="mx-sbg">''' + "".join(f"<span>{c}</span>" for c in ["☐ 99212", "☑ 99213", "☐ 99214", "☐ 36415", "☑ 81002", "☐ 93000", "☐ 90471", "☑ G2211"]) + '''</div><p>Dx: E11.9, I10 &nbsp; Copay: $40 ✓</p></div><small>photo of today's superbill</small></div>'''

SHEETS = '<div class="mx-sheets">' + "".join(f'<div class="mx-xl" style="--k:{i}"><b>{n}</b><div class="mx-cells">' + "<i></i>" * 18 + "</div></div>" for i, n in enumerate(["recall-list-2026-v4-FINAL.xlsx", "AR-aging-NOV (2).xlsx", "no-shows-tracker.xlsx"])) + "</div>"

def _badge(n, label, kind):
    icon = {"vm": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
            "tx": '<path d="M4 5h16v11H9l-5 4z"/>', "em": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'}[kind]
    return f'<div class="mx-badge"><span class="mx-bi {kind}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{icon}</svg><em>{n}</em></span><small>{label}</small></div>'

def _q(role, text, av):
    return f'<div class="mx-q"><span class="mx-qa">{av}</span><div><small>{role}</small><p>{text}</p></div></div>'

LOGINS = ('<div class="mx-win mx-pw"><div class="mx-tb grey">Practice logins (14)<span><i></i></span></div><div class="mx-pwl">'
          + "".join(f"<span>{t}</span>" for t in ["EHR", "Billing", "Payer portals", "Phone system", "Texting app", "eFax"])
          + '<span class="more">+8 more</span></div></div>')

def _note(text):
    return f'<span class="mx-lbl">{text}</span>'

def mess(screen, shot="today"):
    parts = [
        _a("a-ehr", 31, 31, 39, EHR, 0, (3, 31, 94), "An old desktop EHR with unsigned notes"),
        _a("a-portal", 73, 3, 26, PORTAL, 1, (40, 2, 58), "A payer portal with a rejected claim"),
        _a("a-fax", 75, 55, 23, FAX, -1.5, None, "A faxed referral that can't be attached"),
        _a("a-pa", 2, 37, 21, PA, -2, None, "A prior authorization form"),
        _a("a-sb", 29, 1, 14, SUPERBILL, -5, None, "A photo of a paper superbill"),
        _a("a-sheets", 1, 73, 30, SHEETS, 0, (2, 76, 62), "Spreadsheets for recalls, A/R and no-shows"),
        _a("a-b1", 49, 9, 5, _badge("23", "Voicemail", "vm"), 0, (74, 80, 14), "23 voicemails"),
        _a("a-b2", 56, 9, 5, _badge("148", "Texting app", "tx"), 0, (74, 90, 14), "148 unread texts"),
        _a("a-b3", 63, 9, 5, _badge("61", "Front desk inbox", "em"), 0, None, "61 unread emails"),
        _a("a-st1", 19, 22, 10, '<div class="mx-sticky y">Call Mrs. Alvarez back re: MRI auth!!</div>', 6, (3, 3, 34)),
        _a("a-st2", 64, 84, 10, '<div class="mx-sticky p">Fax Dr. Brandt the consult note (again)</div>', -4, None),
        _a("a-q1", 1, 3, 25, _q("Front desk", "Who took the message about Mr. Petrov's refill?", "FD"), 0, (4, 64, 86)),
        _a("a-q2", 35, 83, 27, _q("Medical assistant", "Is the A1c in the chart yet or still in the fax tray?", "MA"), 0, None),
        _a("a-q3", 73, 36, 25, _q("Biller", "Which superbill is current, the paper one or the PDF?", "BL"), 0, None),
        _a("a-pw", 76, 82, 22, LOGINS, 1.5, None, "A list of 14 separate vendor logins"),
        _a("a-l1", 46, 23, 0, _note("re-keyed by hand"), -2, None),
        _a("a-l2", 71, 49.5, 0, _note("not in the chart"), 2, None),
        _a("a-l3", 34, 76.5, 0, _note("saved on the front desk PC"), -1, None),
        _a("a-l4", 7, 31, 0, _note("printed, signed, faxed"), 1, None),
    ]
    lines = '''<svg class="mx-lines" viewBox="0 0 1200 760" preserveAspectRatio="none" aria-hidden="true">
<path d="M430 120 C 470 170, 470 200, 500 236"/><path d="M880 150 C 840 200, 860 230, 840 260"/><path d="M900 440 C 860 450, 860 420, 840 400"/>
<path d="M260 380 C 300 380, 330 360, 372 370"/><path d="M300 600 C 340 590, 400 560, 430 520"/><path d="M640 120 C 640 170, 640 200, 620 236"/>
<path d="M240 200 C 290 230, 330 250, 372 270"/><path d="M920 330 C 900 320, 880 300, 846 300"/></svg>'''
    return f'''<section class="fsec collapse-sec mess-sec center"><div class="wrap">
<h2 class="mx-h" data-words>One patient, scattered across five systems.</h2>
<p class="subtext">An old desktop EHR, a payer portal, the fax tray, three spreadsheets and a phone that never stops. Each one keeps its own copy of the patient.</p>
<div class="cl cmp" data-cmp style="--p:50%">
<div class="cmp-labels" aria-hidden="true"><span class="cmp-tag l">The old way</span><span class="cmp-tag r">With Arrow</span></div>
<div class="cl-stage mx-stage cmp-stage">
<div class="cmp-old">{lines}{"".join(parts)}</div>
<div class="cmp-new" aria-hidden="true">{screen(shot, "(max-width: 900px) 92vw, 900px")}</div>
<div class="cmp-bar" aria-hidden="true"><span class="cmp-knob"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></span></div>
<input class="cmp-range" type="range" min="0" max="100" step="1" value="50" aria-label="Compare the old way with Arrow. Left shows the old way, right shows Arrow." aria-valuetext="Half the old way, half Arrow">
</div>
<p class="cmp-hint">Drag to compare</p>
<p class="cl-pay">Now you only need one.</p>
<ul class="cl-out" aria-label="With Arrow"><li>One login</li><li>One record per patient</li><li>Nothing typed twice</li></ul>
</div></div></section>'''
