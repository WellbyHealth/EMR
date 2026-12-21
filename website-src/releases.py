"""Release notes: what shipped in the Arrow app and site, newest first.

RELEASES is curated by hand from merged pull requests (one line per change, in plain words, no internal or
competitor names). The stats on the home page come from merged.json, which lists every merged PR's number and
merge time. Refresh it with:  gh api "repos/WellbyHealth/EMR/pulls?state=closed&per_page=100" ... (see sync below).
"""
import datetime, json, os

# (date, tag, title, PR number)
RELEASES = [
    ("2026-12-20", "Improved", "Labels under every icon in the app's side rail, and calmer front desk screens", 457),
    ("2026-12-20", "Improved", "E-prescribing through DoseSpot and claims through Stedi shown as live, and a cleaner patient overview", 456),
    ("2026-12-18", "New", "Today by role: surgeons, front desk, billing and owners each get their own to-dos and numbers", 0),
    ("2026-12-18", "New", "An Anna page that shows what the receptionist, scribe, dictation and billing agents did", 0),
    ("2026-12-17", "Improved", "Coding review and the IDR desk work on iPhone, with larger tap targets throughout", 357),
    ("2026-12-17", "Improved", "App navigation grouped into clear categories", 369),
    ("2026-12-16", "New", "Coding review before claims go out, and an IDR desk that prepares out-of-network disputes", 352),
    ("2026-12-15", "New", "Eligibility checked before every visit, diagnosis specificity checked on every claim, and copays collected up front", 343),
    ("2026-12-15", "New", "Practice sign-in and sign-up", 340),
    ("2026-12-11", "New", "Procedure charting on anatomy maps, and a tooth chart for dental practices", 293),
    ("2026-12-11", "Improved", "Tables and charts in place of long text on the visit, inbox, chart and billing screens", 294),
    ("2026-12-10", "New", "Patient charts open on an overview: summary and next steps, vitals with trends, coded diagnoses, and suggestions to confirm", 262),
    ("2026-12-10", "Improved", "Today opens on your own patients, with everyone's a tap away", 258),
    ("2026-12-10", "Improved", "Signing a note takes you straight to whatever is still open", 258),
    ("2026-12-10", "Improved", "Surgery centers: check-in moves the case board, and surgeons' block days show on the calendar", 258),
    ("2026-12-10", "Fixed", "Surgery claims carry the diagnosis that supports the procedure", 258),
    ("2026-12-04", "Improved", "Billing work queue: every claim that needs a person, in one list", 59),
    ("2026-12-04", "Improved", "Denser inbox, and one consistent mark for anything AI drafted", 59),
    ("2026-12-04", "New", "Patient chart home and a command bar (⌘K) to jump anywhere", 58),
    ("2026-12-04", "Improved", "One design system across the app, with a compact sidebar", 57),
    ("2026-12-04", "Improved", "New logo and Arrow AI name across the app, icons and link previews", 55),
    ("2026-12-03", "New", "Company page with a real contact address; voice AI billed by usage", 53),
    ("2026-12-03", "New", "Surgery center workflows: case board, chart prep, preference cards, implant log, op note to facility claim, family board", 51),
    ("2026-12-03", "Improved", "Charts that draw in, working-to-done cards and live voice bars", 46),
    ("2026-12-03", "Fixed", "Security and accounting claims on the site now match what the app does", 45),
    ("2026-12-03", "Improved", "A pricing page with an honest FAQ", 44),
    ("2026-12-03", "Improved", "More colour and clearer icons across the app", 34),
    ("2026-12-03", "New", "Reminder builder and booking by provider", 27),
    ("2026-12-03", "New", "Inbox tabs and reply templates", 27),
    ("2026-12-03", "New", "One-page visit workspace where you confirm what the scribe found", 25),
    ("2026-12-03", "Improved", "Results, refills, inbox ownership and scheduling-only texts", 23),
    ("2026-12-02", "Fixed", "Public app links, link previews, contrast and tap targets", 3),
    ("2026-12-02", "New", "First Arrow app: chart, scribe, inbox, schedule and billing on one record", 1),
]

_HERE = os.path.dirname(os.path.abspath(__file__))

def app_stats():
    """Counts from app_updates.json: every pull request merged into main that changed the app's code (app/, not
    images), with its merge time. Refresh with:  python3 website-src/releases.py sync"""
    rows = json.load(open(os.path.join(_HERE, "app_updates.json")))
    t = sorted(datetime.datetime.fromisoformat(r["merged_at"]) for r in rows)
    first, last = t[0].date(), t[-1].date()
    return {"count": len(t), "since": first, "until": last, "span": (last - first).days + 1,
            "ship_days": len({x.date() for x in t})}

def sync():
    """Rewrite app_updates.json from git history (needs a full clone: git fetch --unshallow origin main)."""
    import subprocess, re
    root = os.path.dirname(_HERE)
    log = subprocess.run(["git", "log", "origin/main", "--format=%H|%cI|%s", "--", "app"], cwd=root, capture_output=True, text=True).stdout
    out = []
    for line in log.splitlines():
        h, when, subj = line.split("|", 2)
        m = re.search(r"\(#(\d+)\)$", subj)
        if not m: continue
        files = subprocess.run(["git", "show", "--name-only", "--format=", h, "--", "app"], cwd=root, capture_output=True, text=True).stdout.split()
        if any(not re.search(r"\.(png|jpe?g|webp|gif|svg|mp4|ico)$", f) for f in files):
            out.append({"pr": int(m.group(1)), "merged_at": when})
    out.sort(key=lambda r: r["merged_at"])
    json.dump(out, open(os.path.join(_HERE, "app_updates.json"), "w"), indent=0)
    print(len(out), "app updates")

def stats():
    """Counts from merged.json: number of releases, first day, and average time between them."""
    rows = json.load(open(os.path.join(_HERE, "merged.json")))
    t = sorted(datetime.datetime.fromisoformat(r["merged_at"].replace("Z", "+00:00")) for r in rows)
    gap = (t[-1] - t[0]) / max(1, len(t) - 1)
    hours = gap.total_seconds() / 3600
    return {"count": len(t), "since": t[0].date(), "gap": (f"{hours:.1f}", "hours") if hours >= 1.5 else (f"{round(gap.total_seconds() / 60)}", "minutes"),
            "days": (t[-1].date() - t[0].date()).days + 1}

if __name__ == "__main__":
    import sys
    if sys.argv[1:] == ["sync"]: sync()
