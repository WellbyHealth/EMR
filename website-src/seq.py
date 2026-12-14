"""Home hero and the scroll-driven product sequence: a centered headline on a dotted, glowing canvas,
then one product scene that turns into the next as you scroll. Each scene's title blurs in word by word.
Phones and reduced motion get the scenes stacked, without the sticky scroll."""
from html import escape as E
import practices

def words(t):
    return " ".join(f'<span class="w" style="--i:{i}">{E(x)}</span>' for i, x in enumerate(t.split()))

def _phone_pay():
    return f'''<div class="sq-pay"><div class="sq-phone"><div class="sq-ph-top"><img class="sq-pmk" src="{practices.src("Maple Family Health")}" alt="" width="40" height="40"><b>Maple Family Health</b><small>Text message · 11:48 pm</small></div>
<div class="sq-bub in">Can I move Thursday to earlier in the week?</div>
<div class="sq-bub out">Tuesday at 9:40 am with Dr. Lee is open. Want it?</div>
<div class="sq-bub in">Yes please</div>
<div class="sq-paid"><i></i>Booked · Tue 9:40 am</div>
<div class="sq-home"></div></div>
<div class="sq-card"><small>TUESDAY, DEC 8</small><b>9:40 am</b><span class="sq-cl">Dan Whitaker · Follow-up</span><span class="sq-cl">Dr. Sarah Lee · Room 2</span><em>Booked by the Arrow agent</em></div></div>'''

# Dec 11: hero-demo.mp4 and its poster were removed (an old recording showing a renamed sample doctor). Nothing calls
# hero_seq any more; re-record the scribe video from the app before using it again.
def hero_seq(screen, HEADLINE, KICKER, SUBHEAD):
    scenes = [
        ("The note, drafted in the room", "scribe", '''<div class="sq-win"><video class="hd-vid" autoplay loop muted playsinline preload="metadata" poster="/img/video/hero-demo-poster.webp" width="1280" height="721" aria-label="Arrow's AI scribe listening to a visit and drafting the note"><source src="/img/video/hero-demo.mp4" type="video/mp4"></video></div>'''),
        ("Rebooked by text at midnight", "pay", _phone_pay()),
        ("Every message, one inbox", "tilt", f'<div class="sq-win">{screen("inbox", "(max-width: 900px) 92vw, 900px")}</div>'),
        ("Claims from the signed note", "tilt2", f'<div class="sq-win">{screen("rcm", "(max-width: 900px) 92vw, 900px")}</div>'),
    ]
    sc = "".join(f'<div class="sq-s sq-{k}" data-i="{i}"><h2 class="sq-t" data-words>{words(t)}</h2><div class="sq-art">{art}</div></div>' for i, (t, k, art) in enumerate(scenes))
    dots = "".join(f'<i style="--i:{i}"></i>' for i in range(len(scenes)))
    return f'''<section class="sq-hero dotbg"><div class="wrap">
<a class="annc" href="/platform/ai-assistant"><b>New</b><span>Patients' AI assistants can book with you</span></a>
<h1 data-words>{words(HEADLINE)}</h1>
<p class="sq-k" data-words>{words(KICKER)}</p>
<p class="hero-sub">{E(SUBHEAD)}</p>
<div class="hero-ctas"><a class="btn btn-cta" href="/demo">Book a demo <span class="kchip" aria-hidden="true">D</span></a><a class="btn btn-ghost" href="/trial">Start 14-day free trial</a></div>
<ul class="hero-trust"><li>Free data migration</li><li>14-day free trial</li><li>BAA included</li></ul>
</div></section>
<section class="sq dotbg" data-seq style="--n:{len(scenes)}"><div class="sq-pin"><div class="sq-glow" aria-hidden="true"></div>{sc}<div class="sq-dots" aria-hidden="true">{dots}</div></div></section>'''
