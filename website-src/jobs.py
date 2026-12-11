"""Specialty pages: "Three workflows" section (Dec 9, Yaniv, with Ona's specialty pages as the reference for the idea only).
A numbered list of three jobs a specialty does in Arrow on the left; choosing one swaps the paragraph and the Arrow
screen on the right. Each screen is drawn in the app's own style (sidebar, cards, pills) with that specialty's sample data.
Rules: plain words, no slogans; Arrow drafts and queues, the clinician reviews and signs; light mode only.
Every job is grounded in a workflow the specialty page already lists (content.SPECIALTIES[...]["workflows"]).
Screens hold fictional sample data only."""
import html
from brand import word_svg
import practices
from devices import duo, has_shot, land
import lp

E = html.escape

# ---------------------------------------------------------------- app chrome

NAV = [("Work", [("today", "Today", "cal"), ("inbox", "Inbox", "msg"), ("schedule", "Schedule", "cal")]),
       ("Patients", [("patients", "Patients", "person"), ("results", "Results", "flask"), ("rx", "Rx & dispensary", "pill")]),
       ("Practice", [("billing", "Billing", "dollar"), ("growth", "Growth", "send"), ("owner", "Owner view", "pulse")])]

def _ic(n):
    return f'<svg viewBox="0 0 16 16" aria-hidden="true">{lp.SI[n]}</svg>'

def _side(practice, kind, active, words):
    out = ""
    for grp, items in NAV:
        li = "".join(f'<li{" class=on" if k == active else ""}>{_ic(i)}<span>{E(words.get(k, w))}</span></li>' for k, w, i in items)
        out += f'<p class="sj-sg">{grp}</p><ul>{li}</ul>'
    return f'<div class="sj-side">{word_svg("sj-wm")}<p class="sj-pr">{practices.mark(practice, "sj-pmk", 28)}<b>{E(practice)}</b><span>{E(kind)}</span></p>{out}</div>'

def pill(text, tone=""):
    return f'<span class="sj-pl k-{tone}">{E(text)}</span>'

def _cell(c):
    if isinstance(c, tuple):
        if c[0] == "pill": return pill(c[2], c[1])
        if c[0] == "b": return f"<b>{E(c[1])}</b>" + (f"<small>{E(c[2])}</small>" if len(c) > 2 else "")
        if c[0] == "meter":
            used, total = c[1], c[2]
            tone = c[3] if len(c) > 3 else ""
            return f'<span class="sj-mt k-{tone}"><i style="width:{min(100, round(100 * used / total))}%"></i></span><small>{E(c[4] if len(c) > 4 else f"{used} of {total}")}</small>'
        if c[0] == "btn": return "".join(f'<span class="sj-btn{" pr" if j == 0 else ""}">{E(x)}</span>' for j, x in enumerate(c[1:]))
    return E(str(c))

# ---------------------------------------------------------------- blocks

def b_flags(title, badge, items, foot=""):
    """'Flagged for you' card: each item is (tone, text, sub, [buttons])."""
    li = ""
    for tone, text, sub, btns in items:
        bt = "".join(f'<span class="sj-btn{" pr" if j == 0 else ""}">{E(x)}</span>' for j, x in enumerate(btns))
        li += f'<div class="sj-fl k-{tone}"><p>{_ic("alert" if tone in ("warn", "bad") else "spark")}<span>{E(text)}</span></p>{f"<small>{E(sub)}</small>" if sub else ""}{f"<div class=sj-bts>{bt}</div>" if bt else ""}</div>'
    return f'<div class="sj-card"><div class="sj-ch"><b>{E(title)}</b>{pill(badge, "warn") if badge else ""}</div>{li}{f"<p class=sj-foot>{E(foot)}</p>" if foot else ""}</div>'

def b_draft(title, text, btns=("Review and send", "Edit"), who="Drafted by Arrow"):
    bt = "".join(f'<span class="sj-btn{" pr" if j == 0 else ""}">{E(x)}</span>' for j, x in enumerate(btns))
    return f'<div class="sj-card sj-ai"><div class="sj-ch"><b>{E(title)}</b>{pill(who, "ai")}</div><p class="sj-dt">{E(text)}</p><div class="sj-bts">{bt}</div></div>'

def b_table(title, badge, cols, rows, num=(), tone="info"):
    th = "".join(f'<th{" class=n" if i in num else ""}>{E(c)}</th>' for i, c in enumerate(cols))
    act = {i for i in range(len(cols)) if all(isinstance(r[i], tuple) and r[i][0] == "btn" or r[i] == "" for r in rows) and any(isinstance(r[i], tuple) and r[i][0] == "btn" for r in rows)}
    cls = lambda i: " ".join(x for x in ("n" if i in num else "", "sj-act" if i in act else "") if x)
    th = "".join(f'<th{f" class=\"{cls(i)}\"" if cls(i) else ""}>{E(c)}</th>' for i, c in enumerate(cols))
    tr = "".join("<tr>" + "".join(f'<td{f" class=\"{cls(i)}\"" if cls(i) else ""}>{_cell(c)}</td>' for i, c in enumerate(r)) + "</tr>" for r in rows)
    hd = f'<div class="sj-ch"><b>{E(title)}</b>{pill(badge, tone) if badge else ""}</div>' if title else ""
    return f'<div class="sj-card sj-tc">{hd}<table class="sj-tb" role="presentation"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'

def b_stats(items):
    st = "".join(f'<div><small>{E(a)}</small><b>{E(b)}</b>{f"<span>{E(c)}</span>" if c else ""}</div>' for a, b, c in items)
    return f'<div class="sj-stats">{st}</div>'

def b_trend(title, unit, pts, goal=None, lo=None, hi=None, badge="", note=""):
    """Line chart of a lab or measure over time. pts: [(label, value)]."""
    vals = [v for _, v in pts] + ([goal] if goal is not None else [])
    lo = min(vals) if lo is None else lo
    hi = max(vals) if hi is None else hi
    W, H, px, py = 300, 120, 16, 14
    x = lambda i: px + i * (W - 2 * px) / max(1, len(pts) - 1)
    y = lambda v: py + (hi - v) * (H - 2 * py) / ((hi - lo) or 1)
    line = " ".join(f"{x(i):.1f},{y(v):.1f}" for i, (_, v) in enumerate(pts))
    g = f'<line x1="{px}" x2="{W-px}" y1="{y(goal):.1f}" y2="{y(goal):.1f}" class="gl"/><text x="{W-px}" y="{y(goal)+12:.1f}" text-anchor="end" class="sj-g">Goal {goal:g}</text>' if goal is not None else ""
    dots = "".join(f'<circle cx="{x(i):.1f}" cy="{y(v):.1f}" r="{4 if i == len(pts)-1 else 3}"{" class=\"last\"" if i == len(pts)-1 else ""}/>' for i, (_, v) in enumerate(pts))
    vl = "".join(f'<text x="{x(i):.1f}" y="{y(v)-9:.1f}" text-anchor="middle" class="sj-v">{v:g}</text>' for i, (_, v) in enumerate(pts))
    xl = "".join(f'<span>{E(l)}</span>' for l, _ in pts)
    return (f'<div class="sj-card"><div class="sj-ch"><b>{E(title)}</b><span class="sj-mu">{E(unit)}</span>{pill(badge, "warn") if badge else ""}</div>'
            f'<svg class="sj-chart" viewBox="0 0 {W} {H}" aria-hidden="true">{g}<polyline points="{line}"/>{dots}{vl}</svg><div class="sj-xl">{xl}</div>'
            f'{f"<p class=sj-foot>{E(note)}</p>" if note else ""}</div>')

def b_meter(title, used, total, sub="", tone="", badge=""):
    pct = min(100, round(100 * used / total))
    return (f'<div class="sj-card"><div class="sj-ch"><b>{E(title)}</b>{pill(badge, "ok") if badge else ""}</div>'
            f'<div class="sj-big">{used}<span> of {total}</span></div><span class="sj-mt k-{tone}"><i style="width:{pct}%"></i></span>'
            f'{f"<p class=sj-foot>{E(sub)}</p>" if sub else ""}</div>')

def b_rows(title, badge, rows, tone="info"):
    """Label / value list. rows: [(label, value)] where value may be a pill tuple."""
    li = "".join(f'<li><span>{E(a)}</span><b>{_cell(b)}</b></li>' for a, b in rows)
    return f'<div class="sj-card"><div class="sj-ch"><b>{E(title)}</b>{pill(badge, tone) if badge else ""}</div><ul class="sj-kv">{li}</ul></div>'

def b_thread(title, msgs, badge=""):
    """msgs: [(side, text, meta)] side 'in' (patient) or 'out' (practice)."""
    li = "".join(f'<div class="sj-bb k-{s}"><p>{E(t)}</p>{f"<small>{E(m)}</small>" if m else ""}</div>' for s, t, m in msgs)
    return f'<div class="sj-card"><div class="sj-ch"><b>{E(title)}</b>{pill(badge, "info") if badge else ""}</div><div class="sj-th">{li}</div></div>'

def b_sched(cols, times, events, title="", badge=""):
    """Resource schedule. events: (col, start_row, rows, label, sub, tone)."""
    n = len(times)
    # Phones show two columns: the first, and the one holding the event that needs attention.
    alert = [c for c, r, s_, l, sub, tone in events if c and tone in ("o", "warn", "bad")]
    keep = alert[0] if alert else 1
    head = "".join(f'<b class="{"" if i in (0, keep) else "sj-x"}{" sj-k" if i == keep else ""}">{E(c)}</b>' for i, c in enumerate(cols))
    tl = "".join(f'<span style="grid-row:{i+2}">{E(t)}</span>' for i, t in enumerate(times))
    ev = "".join(f'<div class="sj-ev k-{tone}{"" if c in (0, keep) else " sj-x"}{" sj-k" if c == keep else ""}" style="grid-column:{c+2};grid-row:{r+2}/span {s}"><b>{E(l)}</b><small>{E(sub)}</small></div>' for c, r, s, l, sub, tone in events)
    hd = f'<div class="sj-ch"><b>{E(title)}</b>{pill(badge, "ok") if badge else ""}</div>' if title else ""
    return (f'<div class="sj-card sj-tc">{hd}<div class="sj-cal" style="grid-template-columns:44px repeat({len(cols)},minmax(0,1fr));grid-template-rows:26px repeat({n},36px)">'
            f'<div class="sj-calh" style="grid-column:2/-1">{head}</div>{tl}{ev}</div></div>')

def b_note(title, secs, badge="Draft · not signed"):
    s = "".join(f'<p class="sj-nh">{E(h)}</p><p class="sj-np">{E(p)}</p>' for h, p in secs)
    return f'<div class="sj-card"><div class="sj-ch"><b>{E(title)}</b>{pill(badge, "warn") if badge else ""}</div>{s}</div>'

# Diagrams. Coordinates are in a 200 x 220 box.
FACE = ('<ellipse cx="100" cy="112" rx="66" ry="88" class="ol"/>'
        '<path d="M58 92q16-10 32-2M110 90q16-8 32 2" class="ft"/>'
        '<path d="M62 108q12-8 24 0q-12 6-24 0zM114 108q12-8 24 0q-12 6-24 0z" class="ft"/>'
        '<path d="M100 104v34q-4 6-10 6M100 138q4 6 10 6" class="ft"/>'
        '<path d="M80 166q20 10 40 0q-20 -6 -40 0z" class="ft"/>'
        '<path d="M48 60q52-34 104 0" class="ft d"/>')

BODY = ('<circle cx="100" cy="26" r="17" class="ol"/>'
        '<path d="M92 42h16l2 8 24 6q8 2 9 12l6 58q1 6-4 6t-6-6l-7-50-2 24 2 72q0 8-7 8t-8-8l-6-62h-2l-6 62q-1 8-8 8t-7-8l2-72-2-24-7 50q-1 6-6 6t-4-6l6-58q1-10 9-12l24-6z" class="ol"/>')

# Tooth outlines (Dec 10, Yaniv: "can we use real teeth?"): each tooth drawn from the cheek side, crown and root,
# in a 10 x 26 box with the root up (upper arch). The lower arch is the same shapes turned over. The crown carries the
# state colour (planned, watch, done); the root stays ivory.
TOOTH = {
    "I": ("M1.6 13C1.4 17 1.6 22 2.2 25.4Q5 26.5 7.8 25.4C8.4 22 8.6 17 8.4 13Q5 12 1.6 13Z",
          "M2.3 13.4C2.7 8 3.6 3 5 1.2C6.4 3 7.3 8 7.7 13.4Q5 12.6 2.3 13.4Z"),
    "L": ("M2.2 13C2 17 2.2 21.6 2.7 25Q5 26.2 7.3 25C7.8 21.6 8 17 7.8 13Q5 12.2 2.2 13Z",
          "M2.8 13.4C3.1 8.5 3.9 3.8 5 2.2C6.1 3.8 6.9 8.5 7.2 13.4Q5 12.7 2.8 13.4Z"),
    "C": ("M1.8 13C1.4 17 2 21 3.2 23.6L5 26.2L6.8 23.6C8 21 8.6 17 8.2 13Q5 12 1.8 13Z",
          "M2.4 13.4C2.8 7 3.8 1.6 5 .2C6.2 1.6 7.2 7 7.6 13.4Q5 12.6 2.4 13.4Z"),
    "P": ("M1.6 13C1.2 17 1.4 21 2 24.2Q3.4 26.2 5 24.8Q6.6 26.2 8 24.2C8.6 21 8.8 17 8.4 13Q5 12 1.6 13Z",
          "M2.4 13.4C2.8 8 3.6 3.6 5 2.2C6.4 3.6 7.2 8 7.6 13.4Q5 12.6 2.4 13.4Z"),
    "M": ("M.7 14C.3 18 .5 21.5 1.1 24Q2.5 26.2 3.8 24.8Q5 26.4 6.2 24.8Q7.5 26.2 8.9 24C9.5 21.5 9.7 18 9.3 14Q5 12.6 .7 14Z",
          "M1.4 14.2C1.2 9 1.6 5 2.6 3C3.6 5 4.2 8.5 5 10.4C5.8 8.5 6.4 5 7.4 3C8.4 5 8.8 9 8.6 14.2Q5 13 1.4 14.2Z"),
}
def _kind(n):
    """Tooth type by Universal number: molars, premolars, canines, incisors."""
    p = n if n <= 16 else 33 - n   # the tooth's place from the patient's right, 1-16
    if p in (1, 2, 3, 14, 15, 16): return "M"
    if p in (4, 5, 12, 13): return "P"
    if p in (6, 11): return "C"
    if n > 16: return "L"           # lower incisors are all narrow
    return "I" if p in (8, 9) else "L"

def _teeth(states):
    """Adult chart, teeth 1-32 (Universal numbering), upper arch on top with roots up, lower arch below with roots down."""
    out = ""
    for row, nums in ((0, range(1, 17)), (1, range(32, 16, -1))):
        for i, n in enumerate(nums):
            x = 4 + i * 12
            crown, root = TOOTH[_kind(n)]
            t = states.get(n, "")
            tf = f"translate({x} 2)" if row == 0 else f"translate({x} 82) scale(1 -1)"
            out += f'<g transform="{tf}"><path d="{root}" class="rt"/><path d="{crown}" class="th k-{t}"/></g>'
            out += f'<text x="{x+5}" y="{37 if row == 0 else 50}" text-anchor="middle">{n}</text>'
    return out

def b_map(kind, pts, rows, head, foot="", title="Injection map"):
    """Diagram with numbered points beside a site table. kind: face | teeth.
    pts: face -> [(x, y)]; teeth -> {tooth: tone}. rows: table rows (site, detail, amount)."""
    if kind == "teeth":
        svg = f'<svg class="sj-dia teeth" viewBox="0 0 200 84" aria-hidden="true">{_teeth(pts)}</svg>'
    else:
        dots = "".join(f'<circle cx="{p[0]}" cy="{p[1]}" r="4.2" class="pt{" k-" + p[2] if len(p) > 2 else ""}"/>' for p in pts)
        svg = f'<svg class="sj-dia" viewBox="0 0 200 220" aria-hidden="true">{BODY if kind == "body" else FACE}{dots}</svg>'
    tr = "".join(f'<tr><td>{_cell(a)}</td><td>{_cell(b)}</td><td class="n">{_cell(c)}</td></tr>' for a, b, c in rows)
    hk = "".join(f'<span>{E(a)} <b>{E(b)}</b></span>' for a, b in head)
    return (f'<div class="sj-card sj-map {kind}"><div class="sj-ch"><b>{E(title)}</b></div><div class="sj-mh">{hk}</div>'
            f'<div class="sj-mg">{svg}<table class="sj-tb" role="presentation"><tbody>{tr}</tbody></table></div>{f"<p class=sj-foot>{E(foot)}</p>" if foot else ""}</div>')

BLOCKS = {"flags": b_flags, "draft": b_draft, "table": b_table, "stats": b_stats, "trend": b_trend, "meter": b_meter,
          "rows": b_rows, "thread": b_thread, "sched": b_sched, "note": b_note, "map": b_map}

def _blocks(bs):
    return "".join(BLOCKS[b[0]](*b[1:]) for b in bs)

def screen(ui, practice, kind, words):
    tags = "".join(pill(t, tone) for t, tone in ui.get("tags", []))
    body = f'<div class="sj-cols{" one" if not ui.get("side") else ""}"><div class="sj-c1">{_blocks(ui["main"])}</div>' + (f'<div class="sj-c2">{_blocks(ui["side"])}</div>' if ui.get("side") else "") + "</div>"
    crumb = f'<p class="sj-cr">{E(ui["crumb"])}</p>' if ui.get("crumb") else ""
    sub = f' <span>{E(ui["sub"])}</span>' if ui.get("sub") else ""
    return (f'<div class="sj-win"><div class="sj-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>'
            f'<div class="sj-app">{_side(practice, kind, ui.get("nav", "patients"), words)}<div class="sj-main">'
            f'<div class="sj-search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5l3 3"/></svg><span>Search patients, screens, actions…</span></div>'
            f'{crumb}<h4 class="sj-t">{E(ui["title"])}{sub}</h4>{f"<div class=sj-tags>{tags}</div>" if tags else ""}{body}</div></div></div>')

# ---------------------------------------------------------------- the section

MODS = {  # module label, icon, link
    "scribe": ("AI scribe", "spark", "/platform/ehr"), "ehr": ("EHR", "doc", "/platform/ehr"),
    "rx": ("E-prescribing", "pill", "/platform/dispensing"), "billing": ("Billing", "dollar", "/platform/rcm"),
    "payments": ("Payments", "dollar", "/platform/rcm"), "crm": ("Patient CRM", "send", "/platform/crm"),
    "schedule": ("Scheduling", "cal", "/platform/crm"), "charting": ("Charting", "pen", "/platform/ehr"),
    "results": ("Labs and results", "flask", "/platform/ehr"), "inventory": ("Inventory", "list", "/platform/finance"),
    "portal": ("Patient links", "msg", "/platform/crm"),
    "voice": ("AI receptionist", "msg", "/platform/ai-receptionist"), "owner": ("Owner view", "pulse", "/platform/finance"),
}

def section(s):
    d = JOBS.get(s["slug"])
    if not d:
        return ""
    slug = s["slug"]
    short = d.get("short") or s["name"].lower()
    tabs, panels = "", ""
    for i, j in enumerate(d["jobs"]):
        lbl, ic, href = MODS[j["mod"]]
        tid, pid = f"sj-{slug}-t{i}", f"sj-{slug}-p{i}"
        on = i == 0
        tabs += (f'<button type="button" role="tab" class="sj-tab" style="--o:{2*i}" id="{tid}" aria-controls="{pid}" aria-selected="{"true" if on else "false"}"{"" if on else " tabindex=-1"}>'
                 f'<span class="sj-n">0{i+1}</span><span class="sj-tx"><span class="sj-tt">{E(j["t"])}</span><span class="sj-mod">{_ic(ic)}{E(lbl)}</span></span></button>')
        if j.get("shot") and has_shot(j["shot"], "web"):  # a real capture from the app's sample practice (dental tooth chart)
            stage = f'<div class="sj-stage sj-real">{land(d.get("land", 0) + i)}<div class="sj-shot">{duo(j["shot"], "web", "(max-width: 900px) 92vw, 720px", j["alt"])}</div></div>'
        else:
            stage = f'<div class="sj-stage">{land(d.get("land", 0) + i)}<div class="sj-frame" role="img" aria-label="{E(j["alt"])}">{screen(j["ui"], d["practice"], d["kind"], d.get("words", {}))}</div></div>'
        panels += (f'<div class="sj-p" style="--o:{2*i+1}" role="tabpanel" id="{pid}" aria-labelledby="{tid}"{"" if on else " hidden"}>'
                   f'<p class="sj-copy">{E(j["p"])}</p>{stage}'
                   f'<p class="sj-go"><a href="{href}">Explore {E(lbl)}{lp.ARROW}</a></p></div>')
    return (f'<section class="sx-sec sj" data-sj><div class="sj-head"><p class="sj-eye">{E(s["name"])} workflows</p>'
            f'<h2>{E(d.get("h2") or f"Three things {short} practices do in Arrow every day")}</h2></div>'
            f'<div class="sj-grid"><div class="sj-list" role="tablist" aria-orientation="vertical" aria-label="{E(s["name"])} workflows">{tabs}</div>'
            f'<div class="sj-panels">{panels}</div></div></section>')

# ---------------------------------------------------------------- content

JOBS = {}

JOBS["primary-care"] = dict(
    short="primary care", practice="Maple Family Health", kind="Primary care", land=3,
    jobs=[
        dict(t="Diabetes care gaps come up during the visit, not after it.", mod="scribe",
             p="When Rafael's A1c comes back at 7.1%, his visit shows which diabetes measures are still open this year: the urine microalbumin, the lipid panel and the eye exam referral. You add the ones you want to the orders or dismiss them. Nothing is ordered until you sign the note.",
             alt="A primary care visit in Arrow: an A1c trend and the open diabetes care gaps, each with Add to orders and Dismiss",
             ui=dict(nav="patients", crumb="Rafael Nakamura's chart", title="Chronic care follow-up", sub="Type 2 diabetes (E11.9)",
                     tags=[("Thu, Dec 3 · 9:40 AM", ""), ("Dr. Sarah Lee", ""), ("In review", "ink")],
                     main=[("flags", "Flagged for you", "3 to confirm", [
                         ("bad", "A1c 7.1% is above his 7% goal.", "Suggested: urine microalbumin, lipid panel", ["Add to orders", "Dismiss"]),
                         ("warn", "Diabetic eye exam not on file for 2026.", "Suggested: ophthalmology referral", ["Add referral", "Dismiss"]),
                         ("warn", "Long-term metformin with new fatigue.", "Suggested: vitamin B12", ["Add to orders", "Dismiss"])],
                         "Orders are placed when you accept them and sign.")],
                     side=[("trend", "A1c", "%", [("Dec '25", 7.8), ("Mar", 7.6), ("Jun", 7.4), ("Sep", 7.2), ("Dec", 7.1)], 7.0, 6.8, 8.0, "", "Down from 7.8% a year ago."),
                           ("rows", "Diabetes measures, 2026", "", [("A1c", ("pill", "ok", "Done Dec 3")), ("Blood pressure", ("pill", "ok", "134/84")), ("Urine microalbumin", ("pill", "warn", "Open")), ("Eye exam", ("pill", "warn", "Open"))])])),
        dict(t="Refill requests arrive with the last labs and fill date.", mod="rx",
             p="Pharmacy requests and patient asks land in one refill queue. Each one shows the last fill, the last visit and the lab that matters for that drug: the A1c and creatinine for metformin, the potassium for lisinopril. Approve, deny or ask for a visit, and the patient gets a text either way.",
             alt="The Arrow refill queue: each request shows the last fill, last visit and the relevant lab, with Approve and Needs visit buttons",
             ui=dict(nav="rx", title="Refill requests", sub="8 waiting", tags=[("From pharmacies 6", "info"), ("From patients 2", "info")],
                     main=[("table", "", "", ["Patient", "Medication", "Last lab", ""], [
                         [("b", "Rafael Nakamura", "Seen Dec 3"), ("b", "Metformin ER 750 mg", "Filled Nov 28"), ("pill", "ok", "A1c 7.1% · Dec 3"), ("btn", "Approve")],
                         [("b", "Ruth Allen", "Seen Aug 14"), ("b", "Lisinopril 20 mg", "Filled Nov 30"), ("pill", "ok", "K 4.2 · Aug 14"), ("btn", "Approve")],
                         [("b", "Dan Ruiz", "Seen Mar 2"), ("b", "Atorvastatin 40 mg", "Filled Dec 1"), ("pill", "warn", "Lipids 9 mo ago"), ("btn", "Needs visit")],
                         [("b", "Kim Lau", "Seen Oct 9"), ("b", "Levothyroxine 50 mcg", "Filled Nov 25"), ("pill", "ok", "TSH 2.1 · Oct 9"), ("btn", "Approve")],
                         [("b", "Tom Owens", "Seen Jan 22"), ("b", "Metformin 500 mg", "Filled Nov 27"), ("pill", "bad", "A1c 11 mo ago"), ("btn", "Needs visit")]])],
                     side=[("draft", "Text to Dan Ruiz", "Hi Dan, your atorvastatin refill is approved for 30 days. Your cholesterol check is due, so please book a quick visit this month. Reply BOOK and we'll send times.", ("Send with refill", "Edit"))])),
        dict(t="Chronic care minutes add up to a claim you review.", mod="billing",
             p="For patients enrolled in chronic care management, every call, secure message and care plan update logs its minutes. When a patient passes 20 clinical staff minutes in the month, 99490 is queued on a claim for your review. Patients still short of the threshold show how many minutes they need.",
             alt="Arrow's chronic care management list: minutes logged this month per patient, with 99490 ready for review when a patient reaches 20 minutes",
             ui=dict(nav="billing", title="Chronic care management", sub="December", tags=[("42 enrolled", "info"), ("31 at 20+ min", "ok")],
                     main=[("table", "", "", ["Patient", "Minutes this month", "Claim"], [
                         [("b", "Rafael Nakamura", "E11.9, I10"), ("meter", 26, 20, "ok", "26 min"), ("pill", "ok", "99490 ready")],
                         [("b", "Ruth Allen", "I10, E78.5, N18.3"), ("meter", 41, 20, "ok", "41 min"), ("pill", "ok", "99490 + 99439")],
                         [("b", "Margaret Chen", "E11.9, E03.9"), ("meter", 14, 20, "warn", "14 min · 6 to go"), ("pill", "warn", "Not yet")],
                         [("b", "Leonard Brooks", "J44.9, I10"), ("meter", 22, 20, "ok", "22 min"), ("pill", "ok", "99490 ready")],
                         [("b", "Grace Park", "I50.9, E11.9"), ("meter", 8, 20, "warn", "8 min · 12 to go"), ("pill", "warn", "Not yet")]], (), "ok")],
                     side=[("stats", [("Ready to bill", "31", "of 42 enrolled"), ("Est. this month", "$1,950", "99490 and 99439")]),
                           ("rows", "Logged for Margaret Chen", "", [("Dec 2 · Care plan update", "6 min"), ("Dec 4 · Phone call", "5 min"), ("Dec 7 · Secure message", "3 min")])])),
    ])

JOBS["med-spa"] = dict(
    short="med spa", practice="Lumen Aesthetics", kind="Med spa", land=0, words={"patients": "Clients"},
    jobs=[
        dict(t="Injection sites mapped, with units and lot on each.", mod="charting",
             p="Choose the product, tap points on the face diagram and set the units for each site. The lot and expiry come from the vial you opened, the total comes off inventory when you complete the treatment, and the map stays on the chart for the two-week touch-up.",
             alt="A neurotoxin treatment in Arrow: injection points on a face diagram with units per site, the vial lot and expiry, and a 36 unit total",
             ui=dict(nav="patients", crumb="Linda Hayes's chart", title="Neurotoxin", sub="Forehead and glabellar lines",
                     tags=[("Consent signed", "ok"), ("Before photos taken", "ok"), ("Kara Diaz, RN", "")],
                     main=[("map", "face", [(70, 62), (100, 56), (130, 62), (84, 74), (116, 74), (100, 96), (90, 92), (110, 92), (80, 88), (120, 88)],
                            [("Frontalis", "4 points", "12 u"), ("Procerus", "1 point", "4 u"), ("Corrugator, left", "2 points", "8 u"), ("Corrugator, right", "2 points", "8 u"), ("Brow, lateral", "1 point", "4 u"), (("b", "Total"), "", ("b", "36 u"))],
                            [("Product", "Botox 100 U"), ("Lot", "B4419R"), ("Exp", "09/2027")], "64 units left in this vial. Stock updates when you complete the treatment.")])),
        dict(t="Packages and memberships applied at checkout.", mod="payments",
             p="When Linda checks out, her membership price applies on its own, the facial comes out of her package and any units she banked are used first. Autopay renews the membership on the same day each month, and you can see every session left before you book the next one.",
             alt="A med spa checkout in Arrow: membership pricing applied, a facial redeemed from a six-session package, and the membership renewal date",
             ui=dict(nav="billing", crumb="Linda Hayes", title="Checkout", sub="Today, 11:20 AM", tags=[("Glow membership", "ai"), ("Card on file", "ok")],
                     main=[("table", "", "", ["Item", "Price", ""], [
                         [("b", "Neurotoxin, 36 units", "Member price $11/unit"), "$396.00", ("pill", "ok", "Member")],
                         [("b", "HydraFacial", "Package session 3 of 6"), "$0.00", ("pill", "info", "Package")],
                         [("b", "Vitamin C serum", "Retail"), "$68.00", ""],
                         [("b", "Total"), ("b", "$464.00"), ("btn", "Charge card")]], (1,))],
                     side=[("meter", "HydraFacial package", 3, 6, "3 sessions left · expires Jun 2027"),
                           ("rows", "Glow membership", "Active", [("Monthly", "$149"), ("Renews", "Jan 3"), ("Includes", "1 facial, member pricing"), ("Member since", "Mar 2025")], "ok")])),
        dict(t="Rebooking on each treatment's own clock.", mod="crm",
             p="Neurotoxin wears off around three months, filler lasts far longer and facials run monthly, so each treatment carries its own rebook interval. Clients come due on that clock and get a text with a booking link. You choose the wording and the timing, and every reply lands in the inbox.",
             alt="Arrow's rebooking list for a med spa: clients due by treatment, with the text that goes out and who has already booked",
             ui=dict(nav="growth", title="Due to rebook", sub="This week", tags=[("23 due", "info"), ("9 booked", "ok")],
                     main=[("table", "", "", ["Client", "Last treatment", "Status"], [
                         [("b", "Ruth MacLeod"), ("b", "Neurotoxin", "Sep 9 · due at 12 weeks"), ("pill", "ok", "Booked Dec 12")],
                         [("b", "Tamara Kaplan"), ("b", "HydraFacial", "Nov 6 · due at 4 weeks"), ("pill", "info", "Text sent")],
                         [("b", "Wesley Novak"), ("b", "Neurotoxin", "Sep 2 · due at 12 weeks"), ("pill", "warn", "No reply")],
                         [("b", "Renata Underwood"), ("b", "Lip filler", "Jan 14 · due at 11 months"), ("pill", "info", "Text sent")]])],
                     side=[("thread", "Tamara Kaplan", [("out", "Hi Tamara, it's been four weeks since your HydraFacial. Want to book your next one? lumen.co/book", "Sent 10:02 AM"), ("in", "Yes! Anything Friday afternoon?", "10:14 AM"), ("out", "Friday 3:30 with Kara is open. Shall I hold it?", "Draft · waiting for you")], "Text")])),
    ])

JOBS["dental"] = dict(
    short="dental", practice="Harbor Dental", kind="Dental", land=1,
    jobs=[
        dict(t="Treatment plans in phases, with the patient's share up front.", mod="charting", shot="tooth--dental",
             p="Chart the findings on the tooth chart, group the work into phases and Arrow prices each line against the patient's plan: what insurance is estimated to pay, what is left for the patient and what the remaining annual maximum covers. Send the plan to sign, with a financing option on the larger phase.",
             alt="A dental treatment plan in Arrow: a tooth chart with planned work, two phases with insurance estimates and the patient's share",
             ui=dict(nav="patients", crumb="Marcus Ellison's chart", title="Treatment plan", sub="2 phases",
                     tags=[("Delta Dental PPO", "info"), ("$1,140 max left", "ok")],
                     main=[("map", "teeth", {3: "plan", 14: "plan", 19: "plan", 30: "done", 18: "watch"},
                            [(("b", "Phase 1"), "#14 MOD composite · D2393", "$285"), ("", "#3 MO composite · D2392", "$240"),
                             (("b", "Phase 2"), "#19 crown, porcelain · D2740", "$1,250"),
                             (("b", "Insurance est."), "", "$1,036"), (("b", "Patient"), "", ("b", "$739"))],
                            [("Planned", "3"), ("Watch", "#18"), ("Done", "#30")], "Phase 2 can be split into monthly payments.", "Tooth chart")])),
        dict(t="Six-month hygiene recalls booked by text.", mod="crm",
             p="Patients come due for cleanings on their own interval, six months or three for perio maintenance. Arrow texts each one open hygiene times, and when they reply with a time the visit lands on the hygienist's column. Patients who don't answer show up on the recall list for a call.",
             alt="Arrow's hygiene recall list with a text thread where a patient picks a cleaning time",
             ui=dict(nav="growth", title="Hygiene recall", sub="December", tags=[("128 due", "info"), ("74 booked", "ok")],
                     main=[("table", "", "", ["Patient", "Last cleaning", "Status"], [
                         [("b", "Priya Mehta"), ("b", "Jun 11", "Every 6 months"), ("pill", "ok", "Booked Dec 15")],
                         [("b", "Kenji Tanaka"), ("b", "Sep 3", "Every 3 months, perio"), ("pill", "info", "Text sent")],
                         [("b", "Aisha Grant"), ("b", "May 29", "Every 6 months"), ("pill", "warn", "No reply, call")],
                         [("b", "Hugo Fischer"), ("b", "Jun 20", "Every 6 months"), ("pill", "ok", "Booked Dec 18")]])],
                     side=[("thread", "Priya Mehta", [("out", "Hi Priya, you're due for your cleaning at Harbor Dental. Open times: Mon 15th 8:00, Mon 15th 2:30, Wed 17th 10:00. Reply 1, 2 or 3.", "Sent Dec 8"), ("in", "1", "Dec 8"), ("out", "You're booked Monday Dec 15 at 8:00 with Anya. See you then.", "Sent Dec 8")], "Text")])),
        dict(t="The day laid out by operatory, dentist and hygienist.", mod="schedule",
             p="Each operatory has its own column, and every visit shows the provider and the procedure. Hygiene checks are slotted where the dentist is free, and a cancellation offers the opening to patients on the waitlist first.",
             alt="An Arrow dental schedule by operatory, with crowns, fillings, cleanings and a waitlist offer",
             ui=dict(nav="schedule", title="Tuesday, Dec 9", tags=[("4 operatories", ""), ("1 opening offered", "info")],
                     main=[("sched", ["Op 1 · Shah", "Op 2 · Shah", "Op 3 · Anya", "Op 4 · Ben"], ["8:00", "8:30", "9:00", "9:30", "10:00", "10:30"], [
                         (0, 0, 3, "Ellison", "#19 crown prep", "a"), (1, 1, 2, "Reyes", "#14 filling", "a"),
                         (2, 0, 2, "Mehta", "Cleaning + exam", "h"), (2, 2, 2, "Kim", "Perio maint.", "h"),
                         (3, 0, 2, "Tanaka", "Cleaning", "h"), (3, 2, 2, "Open", "Offered to waitlist", "o"),
                         (0, 4, 2, "Brooks", "New patient", "v"), (1, 4, 2, "Grant", "Crown seat", "a")])])),
    ])

# Dec 10: an ortho call, for dental and orthodontic offices (Yaniv: AI receptionists built for general dentists don't know ortho).
JOBS["dental"]["h2"] = "Four things dental and ortho offices do in Arrow every day"
JOBS["dental"]["jobs"].append(
    dict(t="Ortho calls answered like your own front desk would.", mod="voice",
         p="Anna answers the phone around the clock from your visit types, hours and instructions. A poking wire gets a repair visit and the office's care tips by text, a lost retainer gets a retainer visit, and anything she isn't sure of goes to a person, with the summary and transcript on the patient's timeline.",
         alt="A call in Arrow: a parent calls after hours about a poking wire, and Anna books a repair visit and texts the office's tips",
         ui=dict(nav="inbox", crumb="Inbox · Calls", title="Call with Dana Brooks", sub="Parent of Ethan Brooks, 13",
                 tags=[("Tue · 8:42 PM", ""), ("After hours", "info"), ("Answered by Anna", "ai")],
                 main=[("thread", "Transcript", [
                     ("in", "Hi, my son Ethan has braces with you. A wire's poking his cheek and he's pretty miserable.", "8:42 PM"),
                     ("out", "Sorry, that's no fun. Is a bracket loose, or is it the end of the wire?", "Anna"),
                     ("in", "Just the wire, I think. Nothing's broken.", ""),
                     ("out", "Okay. I'll text you the office's tips for tonight. I have a quick repair visit tomorrow at 3:40. Does that work?", "Anna"),
                     ("in", "Yes, after school is perfect.", ""),
                     ("out", "You're booked for tomorrow at 3:40, and the tips are on their way.", "Anna")], "Sample call")],
                 side=[("rows", "What Anna did", "", [
                     ("Repair visit", ("pill", "ok", "Wed 3:40")),
                     ("Care tips texted", ("pill", "ok", "Sent")),
                     ("Dr. Shah's chair notified", ("pill", "info", "Wire, upper left")),
                     ("Summary on Ethan's timeline", ("pill", "ok", "Filed"))])])))

JOBS["physical-therapy"] = dict(
    short="physical therapy", practice="Northside PT", kind="Physical therapy", land=2,
    jobs=[
        dict(t="The plan of care, with the recert date in view.", mod="ehr",
             p="Every visit adds its measures to the plan of care: range of motion, strength and the functional score you track. The chart counts visits against the plan and shows when the progress note and the recertification are due, so the signed plan goes back to the referring provider on time.",
             alt="A physical therapy plan of care in Arrow: knee range of motion and LEFS scores by visit, with the progress note and recert due dates",
             ui=dict(nav="patients", crumb="Andre Silva's chart", title="Plan of care", sub="Post-op ACL reconstruction, right knee",
                     tags=[("Visit 9 of 12", "info"), ("Recert due Dec 18", "warn")],
                     main=[("table", "Measures by visit", "", ["", "Eval", "Visit 5", "Visit 9"], [
                         ["Knee flexion", "85°", "110°", ("b", "124°")], ["Extension", "−6°", "−2°", ("b", "0°")],
                         ["Quad strength", "3/5", "4−/5", ("b", "4/5")], ["LEFS", "28", "44", ("b", "57")]], (1, 2, 3))],
                     side=[("rows", "Due on this plan", "", [("Progress note", ("pill", "warn", "Visit 10")), ("Recertification", ("pill", "warn", "Dec 18")), ("Signed by referring MD", ("pill", "ok", "Oct 22"))]),
                           ("trend", "Knee flexion", "degrees", [("Eval", 85), ("V3", 98), ("V5", 110), ("V7", 118), ("V9", 124)], 135, 80, 140)])),
        dict(t="Auth and visit limits checked before the visit, not on the denial.", mod="billing",
             p="Each patient's authorization and plan-year visit limit sit on their chart. Visits used count down as you sign notes, and the schedule flags anyone who is close to the limit or whose auth ends before the plan does, while there is still time to request more.",
             alt="Arrow's list of physical therapy authorizations: visits used against approved visits, with alerts for patients near their limit",
             ui=dict(nav="billing", title="Authorizations and visit limits", tags=[("3 need a request", "warn")],
                     main=[("table", "", "", ["Patient", "Visits used", ""], [
                         [("b", "Andre Silva", "UHC · auth to Dec 31"), ("meter", 9, 12, "", "9 of 12"), ("pill", "ok", "On track")],
                         [("b", "Deborah Cohen", "Aetna · auth to Dec 19"), ("meter", 11, 12, "warn", "11 of 12"), ("pill", "warn", "Request more")],
                         [("b", "Caleb Murphy", "BCBS · plan-year limit"), ("meter", 18, 20, "warn", "18 of 20"), ("pill", "warn", "2 left")],
                         [("b", "Ingrid Rossi", "Medicare · KX tracked"), ("meter", 6, 12, "", "6 of 12"), ("pill", "ok", "On track")]])],
                     side=[("draft", "Auth request · Deborah Cohen", "Requesting 8 more visits after right TKA (Z47.1, Z96.651). LEFS improved from 22 to 49 over 11 visits; goals for stairs and community walking not yet met. Plan of care and visit 11 note attached.", ("Review and send", "Edit"))])),
        dict(t="Home exercises by text link, with what they did.", mod="portal",
             p="Build the home program from your exercise library with sets, reps and a short video for each. Patients check exercises off in the Arrow app, and you see the week's completion on the chart before the next visit. Patients who stop coming get a text to rebook.",
             alt="A home exercise program in Arrow: exercises with sets and reps, and how many days this week the patient completed them",
             ui=dict(nav="patients", crumb="Andre Silva's chart", title="Home exercise program", sub="Week 7", tags=[("Sent as a link", "ok")],
                     main=[("table", "", "", ["Exercise", "Dose", "This week"], [
                         [("b", "Quad sets"), "3 × 10, hold 5 s", ("meter", 6, 7, "ok", "6 of 7 days")],
                         [("b", "Heel slides"), "3 × 15", ("meter", 6, 7, "ok", "6 of 7 days")],
                         [("b", "Step-ups, 6 in"), "3 × 12", ("meter", 4, 7, "warn", "4 of 7 days")],
                         [("b", "Single-leg balance"), "3 × 30 s", ("meter", 5, 7, "", "5 of 7 days")]])],
                     side=[("thread", "Andre Silva", [("in", "Step-ups still sting a bit on the way down. Normal?", "Mon 7:42 PM"), ("out", "Some soreness is expected. Keep the step at 6 inches and we'll look at it Thursday.", "Mon 8:05 PM · Jordan, PT")], "Text")])),
    ])

import jobs_more  # noqa: E402,F401  (adds the other specialties to JOBS)
