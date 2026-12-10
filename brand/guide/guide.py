"""Arrow brand guide, one page. The colours come from brand/tokens.json and the logo from website-src/brand.py,
so the guide and runonarrow.com can't drift apart. Usage: python3 brand/guide/guide.py && node brand/guide/render.cjs
Writes arrow-brand-guide.html, then render.cjs prints arrow-brand-guide.pdf (US Letter) and arrow-brand-guide.png (1700x2200)."""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(H))
sys.path.insert(0, os.path.join(R, "website-src"))
from brand import WORD_D, WORD_VB, A_D  # noqa: E402
T = json.load(open(os.path.join(R, "brand", "tokens.json")))
C = lambda k: T[k].upper()

word = lambda fill: f'<svg viewBox="{WORD_VB}" class="wm"><path fill="{fill}" d="{WORD_D}"/></svg>'
mark = lambda fill: f'<svg viewBox="-1 -717 734 734"><path fill="{fill}" d="{A_D}"/></svg>'

SWATCHES = [  # (name, token, use)
    ("Ink (logo)", "logo", "Wordmark, mark, avatar background"),
    ("Text", "ink", "Headlines and body copy"),
    ("Secondary text", "ink-2", "Subheads, lead lines"),
    ("Caption grey", "mute", "Captions, nav, helper text"),
    ("Line", "line", "Dividers, card edges"),
    ("Band", "band", "Section and post backgrounds"),
    ("Action blue", "action", "Buttons, links, the one CTA"),
    ("Arrow blue", "blue", "Highlights, focus, accents"),
    ("Tint", "tint", "Secondary buttons, chips, soft fills"),
    ("Green", "ok-500", "Success, paid, done"),
    ("Sky blue", "info-500", "Info, calls and messages"),
    ("White", "bg", "Pages and cards"),
]
sw = "".join(f'<div class="sw"><i style="background:{C(t)}"></i><div><b>{n}</b><code>{C(t)}</code><span>{u}</span></div></div>' for n, t, u in SWATCHES)

html = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Arrow brand guide</title><style>
@page{{size:8.5in 11in;margin:0}}
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:8.5in;height:11in}}
body{{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif;color:{C('ink')};background:#fff;padding:.34in .5in .2in;font-size:8.5pt;line-height:1.31;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.top{{display:flex;justify-content:space-between;align-items:flex-end}}
.top .wm{{height:17pt}} .top span{{font-size:8pt;color:{C('mute')}}}
h1{{font-family:-apple-system,"SF Pro Display","Inter Display",Inter,sans-serif;font-size:23pt;font-weight:600;letter-spacing:-.025em;line-height:1.08;margin:.12in 0 .12in}}
h2{{font-size:7.4pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:{C('action')};margin:0 0 7pt}}
.g2{{display:grid;grid-template-columns:1fr 1fr;gap:0 .3in}}
section{{margin-bottom:.1in}}
ul{{padding-left:11pt;color:{C('ink-2')}}} li{{margin:0 0 2pt}} li b{{color:{C('ink')};font-weight:600}}
.tiles{{display:flex;gap:7pt;margin-bottom:8pt}}
.tile{{flex:1;height:.5in;border-radius:8pt;display:grid;place-items:center}} .tile .wm{{height:13pt}}
.av{{display:flex;gap:8pt;margin-bottom:8pt}}
.av div{{width:.5in;height:.5in;border-radius:50%;display:grid;place-items:center}} .av svg{{width:40%;height:40%}}
.app{{border-radius:22%!important}}
.sws{{display:grid;grid-template-columns:repeat(6,1fr);gap:6pt 8pt}}
.sw{{display:flex;gap:6pt;align-items:flex-start}} .sw i{{flex:none;width:.3in;height:.3in;border-radius:6pt;box-shadow:inset 0 0 0 1px rgba(26,32,53,.1)}}
.sw b{{display:block;font-size:8pt;font-weight:600;line-height:1.2}} .sw code{{display:block;font:500 7.6pt ui-monospace,"SF Mono",Menlo,monospace;color:{C('action')}}} .sw span{{display:block;font-size:6.8pt;color:{C('mute')};line-height:1.25}}
.note{{margin-top:7pt;color:{C('ink-2')}}}
.type{{font-family:-apple-system,"SF Pro Display","Inter Display",Inter,sans-serif;font-size:18pt;font-weight:600;letter-spacing:-.025em;line-height:1.1}}
.btns{{display:flex;gap:7pt;align-items:center;margin-bottom:8pt;flex-wrap:wrap}}
.b1,.b2{{display:inline-flex;align-items:center;height:24pt;padding:0 12pt;border-radius:999px;font-weight:600;font-size:8.6pt;letter-spacing:-.01em}}
.b1{{background:{C('action')};color:#fff}} .b2{{background:{C('tint')};color:{C('action')}}} .lk{{color:{C('action')};font-weight:500}}
.say p{{margin:0 0 3pt}} .say b{{font-weight:600}}
.foot{{margin-top:.04in;padding-top:6pt;border-top:1px solid {C('line')};font-size:7.4pt;color:{C('mute')}}}
</style></head><body>
<div class="top">{word(C('logo'))}<span>Brand guide for runonarrow.com and social pages · December 2026</span></div>
<h1>One record. One brand. Calm, plain and specific.</h1>
<div class="g2">
<section><h2>Logo</h2>
<div class="tiles"><div class="tile" style="background:{C('tint')}">{word(C('logo'))}</div><div class="tile" style="background:{C('logo')}">{word('#FFFFFF')}</div></div>
<ul><li>The logo is the ARROW wordmark alone. Ink {C('logo')} on light, white on dark or on photos with a dark area.</li>
<li>Clear space on every side: the height of the A. Smallest size: 80 px wide on screen.</li>
<li>Never recolour it blue, add a tagline lockup, outline, stretch, add effects or retype it. The A has no crossbar on purpose. One exception: the large sign-off wordmark at the foot of the website fades out toward the bottom.</li></ul></section>
<section><h2>Mark, avatars and icons</h2>
<div class="av"><div style="background:{C('logo')}">{mark('#FFFFFF')}</div><div style="background:#fff;box-shadow:inset 0 0 0 1px {C('line')}">{mark(C('logo'))}</div><div style="background:{C('action')}">{mark('#FFFFFF')}</div><div class="app" style="background:{C('logo')}">{mark('#FFFFFF')}</div></div>
<ul><li>The mark is the wordmark's A on its own. Use it only where space is square or round: profile pictures, app and home-screen icons, favicon.</li>
<li>Use the navy avatar on every platform, so Arrow looks the same in every feed. White and blue are backups. Home-screen icons use the same navy tile.</li>
<li>Keep it centred, about 40% of the circle, with nothing else inside. The browser-tab favicon is the Ink A on transparent (white in dark mode).</li></ul></section>
</div>
<section><h2>Colour</h2><div class="sws">{sw}</div>
<p class="note">Mostly white and soft blue-grey, with navy text. Action blue is for the one thing to tap. No gradients on type, no neon, no stock-photo blues. Text uses three greys only: Text, Secondary and Caption.</p></section>
<div class="g2">
<section><h2>Type</h2><p class="type">SF Pro Display</p>
<p style="color:{C('ink-2')};margin:2pt 0 6pt">SF Pro Text for body. Inter when SF Pro isn't available (Canva, Windows, web tools, link-preview images). The website uses the system stack, SF Pro first and Inter after it.</p>
<ul><li>Headlines Semibold, tight tracking (−2% to −2.5%), sentence case.</li>
<li>Body Regular in Secondary text {C('ink-2')}; 1.5 line height on the web, 1.35 on images.</li>
<li>Eyebrows: sentence case in Action blue, never uppercase tracking.</li>
<li>On an image: one headline, one line of support, one CTA. Nothing else.</li></ul></section>
<section><h2>Buttons and links</h2>
<div class="btns"><span class="b1">Book a demo&nbsp;›</span><span class="b2">Start 14-day free trial</span><span class="lk">See pricing ›</span></div>
<ul><li><b>Primary:</b> Action blue pill, white Semibold text, at least 44 pt tall. Hover {C('action-hover')}. Book a demo is always the blue one, once per view.</li>
<li><b>Secondary:</b> Tint pill with Action blue text. Hover {C('blue-100')}.</li>
<li><b>Links and chips:</b> Action blue text; chips are Tint pills. No navy, red or outlined call-to-action buttons.</li></ul></section>
</div>
<div class="g2">
<section><h2>Voice</h2>
<ul><li>Talk like a calm colleague, not an ad. Short sentences that say what Arrow does.</li>
<li>Specific over big: “The note drafts while you talk” beats “revolutionary AI”.</li>
<li>Honest about AI: it drafts, a clinician reviews and signs.</li>
<li>No exclamation marks, no hype words (revolutionary, game-changing, seamless, AI-powered), no emoji in headlines.</li></ul></section>
<section class="say"><h2>Say it like this</h2>
<p><b>Name:</b> Arrow (Arrow AI where a full name is needed)</p>
<p><b>Line:</b> One unified platform for your entire practice.</p>
<p><b>Category:</b> The AI operating system for medical practices.</p>
<p><b>Promise:</b> You see the patients. Arrow handles everything around them.</p>
<p><b>CTA:</b> Book a demo · runonarrow.com</p><p><b>Handle:</b> @runonarrow</p></section>
</div>
<section style="margin-bottom:0"><h2>Imagery</h2>
<ul><li>The real app, with sample data only, in a clean window or the newest Apple device frames. Link previews: white card, the ARROW wordmark, one headline, the app window.</li>
<li>The watercolour coast paintings from the site: Santa Monica, and the Tel Aviv promenade, bay and coast. Text goes in the pale sky. Light and airy: no dark dramatic stock, no robots, no glowing brains.</li></ul></section>
<p class="foot">Colours are read from brand/tokens.json in the website repo, the same file the site uses. Change a colour there and rebuild both.</p>
</body></html>"""
open(os.path.join(H, "arrow-brand-guide.html"), "w").write(html)
print("wrote", os.path.join(H, "arrow-brand-guide.html"))
