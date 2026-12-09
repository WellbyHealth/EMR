"""Home feature grid: four live product tiles in the middle, Arrow's real features around them.
Hovering a feature lights up its product tile, and the other way round. Icons are drawn for Arrow."""

# 24x24 line icons, stroke only
I = {
 "scribe": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
 "problems": '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
 "allergy": '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
 "vitals": '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
 "labs": '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
 "erx": '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h3.5a2 2 0 0 1 0 4H8V8zM8 12v4M10.5 12l4 4M14.5 12l-4 4"/>',
 "refill": '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
 "consent": '<path d="M6 3h9l4 4v14H6z"/><path d="M8 17c1.5-2 2.5-2 3.5 0s2 2 3.5-1"/>',
 "sms": '<path d="M4 5h16v11H9l-5 4z"/>',
 "email": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 "voicemail": '<circle cx="7" cy="13" r="3.5"/><circle cx="17" cy="13" r="3.5"/><path d="M7 16.5h10"/>',
 "chat": '<rect x="3" y="4" width="18" height="13" rx="3"/><path d="M8 21l3-4M8 9.5h8M8 12.5h5"/>',
 "portal": '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><circle cx="12" cy="9.5" r="2"/><path d="M9 14c.8-1.2 1.8-1.7 3-1.7s2.2.5 3 1.7"/>',
 "booking": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
 "recall": '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
 "elig": '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
 "pa": '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h6M9 16h4"/><circle cx="17.5" cy="17.5" r="3.5" fill="#fff"/><path d="M17.5 16v1.7l1 .8"/>',
 "claims": '<path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h4"/>',
 "denials": '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
 "superbill": '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z"/><path d="M9 8h6M9 12h6"/>',
 "pay": '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7.5v9M14 9.2c-.4-.8-1.2-1.2-2-1.2-1.2 0-2 .6-2 1.5 0 2 4 1 4 3.1 0 .9-.9 1.6-2 1.6-.9 0-1.7-.4-2.1-1.2"/>',
 "card": '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
 "member": '<path d="M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z"/>',
 "ask": '<path d="M4 5h16v11h-7l-5 4v-4H4z"/><path d="M10 9.2a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4M12 14h.01"/>',
 "bank": '<path d="M3 9.5L12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18"/>',
 "tap": '<circle cx="12" cy="12" r="9.5"/><path d="M8.8 10.2a2.6 2.6 0 0 1 0 3.6M11.6 8.3a5.6 5.6 0 0 1 0 7.4M14.4 6.6a8.4 8.4 0 0 1 0 10.8"/>',
 "star": '<path d="M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z"/>',
 "agent": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
 "waitlist": '<path d="M8 6h12M8 12h12M8 18h7"/><path d="M3.5 5.5l1 1 1.5-2M3.5 11.5l1 1 1.5-2"/><circle cx="4.5" cy="18" r="1.2"/>',
 "noshow": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M10 13.5l4 4M14 13.5l-4 4"/>',
 "owner": '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 "inventory": '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
 "po": '<path d="M3 4h2l2.5 11h11L21 7H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
 "autoship": '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/>',
 # tile icons
 "t-ehr": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
}

FEAT = {
 "ehr": [("scribe", "Ambient scribe"), ("problems", "Problem list"), ("allergy", "Allergy banner"), ("vitals", "Vitals"),
         ("labs", "Lab results"), ("erx", "E-prescribing"), ("refill", "Refill requests"), ("consent", "Consent forms")],
 "inbox": [("sms", "Text messages"), ("whatsapp", "WhatsApp"), ("email", "Email"), ("voicemail", "Calls and voicemail"),
           ("chat", "Web chat"), ("portal", "Patient links"), ("booking", "Online booking"), ("recall", "Recall campaigns")],
 "ops": [("ask", "Ask Anna"), ("agent", "Booking agent"), ("waitlist", "Waitlist fill"), ("noshow", "No-show follow-up"),
         ("owner", "Owner view"), ("inventory", "Lots and inventory"), ("po", "Purchase orders"), ("autoship", "Supplement auto-ship")],
 "rcm": [("elig", "Eligibility checks"), ("pa", "Prior auth"), ("claims", "Claims and ERAs"), ("denials", "Denial queue"),
         ("superbill", "Superbills"), ("pay", "Online payments"), ("card", "Cards on file"), ("member", "Memberships")],
}

def _svg(k, cls="pg-ic", w=22):
    if k == "whatsapp":  # WhatsApp's own glyph in WhatsApp green (brand/marks/whatsapp/), never redrawn or recolored
        return f'<img class="{cls}" src="/img/partners/whatsapp.svg" width="{w}" height="{w}" alt="" aria-hidden="true" loading="lazy">'
    return f'<svg class="{cls}" viewBox="0 0 24 24" width="{w}" height="{w}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[k]}</svg>'

V_EHR = '''<div class="pv pv-ehr"><div class="pv-top"><span class="pv-av">RN</span><div><b>Rafael Nakamura</b><small>Follow-up · Room 1</small></div><span class="pv-rec"><i></i>Listening</span></div>
<div class="pv-wave" aria-hidden="true">''' + "".join(f'<i style="--d:{(i*53)%9/10}s"></i>' for i in range(22)) + '''</div>
<ul class="pv-lines"><li><span>A1c</span>7.1% <em>from 7.8%</em></li><li><span>BP</span>134/84</li><li><span>Dx</span><code>E11.9</code><code>R53.83</code></li></ul></div>'''

V_INBOX = '''<div class="pv pv-inbox"><div class="pv-msg m1"><span class="pv-ch wa">WhatsApp</span><p>Can I bring my mom to the 3:40?</p></div>
<div class="pv-msg m2"><span class="pv-ch vm">Voicemail · 0:41</span><p>“…can we move Thursday to the afternoon?”</p></div>
<div class="pv-msg m3 me"><span class="pv-ch tx">Text · draft</span><p>Yes, she's welcome. Room 4 has two chairs.</p></div></div>'''

V_OPS = '''<div class="pv pv-ops"><div class="pv-oh"><b>Today, before 9 am</b><span>Arrow</span></div>
<ul><li class="o1"><i></i>Filled the 2:15 cancellation from the waitlist<small>Emily Carter · new patient</small></li>
<li class="o2"><i></i>Sent confirm-your-visit texts to 11 patients<small>8 confirmed so far</small></li>
<li class="o3"><i></i>Reordered A1c test cartridges<small>PO 1047 · waits for your OK</small></li></ul></div>'''

V_RCM = '''<div class="pv pv-rcm"><div class="pv-oh"><b>CLM-2471 · Aetna</b><span>99214 · $168.40</span></div>
<ol class="pv-steps"><li class="s1">Eligibility</li><li class="s2">Scrubbed</li><li class="s3">Sent</li><li class="s4">Paid</li></ol>
<div class="pv-bar"><i></i></div><p class="pv-era">ERA posted · patient owes <b>$35.00</b></p></div>'''

TILES = {"ehr": ("Chart and scribe", "t-ehr", V_EHR, "/platform/ehr"), "inbox": ("Patient inbox", "sms", V_INBOX, "/platform/crm"),
         "ops": ("AI agents", "ask", V_OPS, "/platform/ai-assistant"), "rcm": ("Billing and claims", "claims", V_RCM, "/platform/rcm")}

def pgrid(head=None, sec='fsec pgrid-sec', note=True):
    # 8 x 6 grid; the middle 4 x 4 holds the tiles. Each quadrant's 8 outer cells belong to the tile beside them.
    quad = {(0, 0): "ehr", (0, 1): "inbox", (1, 0): "ops", (1, 1): "rcm"}
    used = {k: 0 for k in FEAT}
    cells = ""
    for r in range(6):
        for c in range(8):
            if 1 <= r <= 4 and 2 <= c <= 5: continue
            cat = quad[(r >= 3, c >= 4)]
            k, name = FEAT[cat][used[cat]]; used[cat] += 1
            cells += f'<li class="pg-c" data-cat="{cat}" style="grid-row:{r+1};grid-column:{c+1}">{_svg(k)}<span>{name}</span></li>'
    tiles = ""
    for (rr, cc), cat in quad.items():
        name, ic, v, href = TILES[cat]
        tiles += f'<a class="pg-t" data-cat="{cat}" href="{href}" style="grid-row:{2 + rr*2} / span 2;grid-column:{3 + cc*2} / span 2"><div class="pg-v">{v}</div><b class="pg-n">{_svg(ic, "pg-ti", 26)}{name}</b></a>'
    h = head if head is not None else '<h2 class="pg-h">Thirty-two things your practice does every week,<br class="m-hide"> <span class="u-subtle">all on the same chart.</span></h2>'
    return f'''<section class="{sec}"><div class="wrap">
{h}
<div class="pg" data-pgrid><ul class="pg-cells" aria-label="Features">{cells}</ul>{tiles}</div>
{"<p class=pg-note>Every item on this grid is in the app today.</p>" if note else ""}
</div></section>'''

def pgroups(head=None, sec="lp-pg", note=True):
    """The new way grid on the home page: four cards, one per part of the app, each with its live preview
    shown in full and its eight features listed beside it (stacked on small screens)."""
    cards = ""
    for cat in ("ehr", "inbox", "ops", "rcm"):
        name, ic, v, href = TILES[cat]
        feats = "".join(f'<li>{_svg(k, "px-fi", 18)}<span>{n.replace("-", "\u2011")}</span></li>' for k, n in FEAT[cat])
        cards += (f'<article class="px-card" data-cat="{cat}"><header class="px-hd"><span class="px-ic">{_svg(ic, "px-ti", 18)}</span>'
                  f'<h3><a href="{href}">{name}</a></h3><span class="px-go" aria-hidden="true">Explore<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg></span></header>'
                  f'<div class="px-bd"><div class="px-v" aria-hidden="true">{v}</div><ul class="px-f" aria-label="{name} features">{feats}</ul></div></article>')
    return f'''<section class="{sec}"><div class="wrap">
{head or ""}
<div class="px">{cards}</div>
{"<p class=pg-note>Every item here is in the app today.</p>" if note else ""}
</div></section>'''
