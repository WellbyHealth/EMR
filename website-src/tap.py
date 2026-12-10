"""Tap to Pay: Arrow takes contactless payments on iPhone and Android phones (Yaniv, Dec 9 2026). The phone shown is an
iPhone 18 Pro only as a sample device, so the sample screen is drawn after Apple's Tap to Pay on iPhone design resources
(Apple Design Resources, 2026) and its HIG page. Used on /platform/payments (section()).

What comes from Apple's templates and the HIG, and should stay that way when editing:
- The Tap to Pay on iPhone screen is the system's: near-black screen, the contactless symbol and "Hold Here to Pay"
  at the top under the Dynamic Island with a particle glow, the payment card with the merchant's name and the
  final amount, and round Close and QR code buttons at the bottom. Then a blue checkmark and "Done".
- Arrow's own screens come before and after it: the checkout, where the final amount is settled first and the
  button reads "Tap to Pay on iPhone" with the wave.3.right.circle symbol and never the Apple logo, and the
  result, which shows the outcome and offers a digital receipt.
- Copy speaks about Tap to Pay on any phone, not about iPhone alone. Never say "Apple Tap to Pay".
Arrow's brand sits on top: the section, the checkout and the result screens use Arrow's type, blue and green.
Inside the phone, text uses the system font (SF Pro on Apple devices) so it reads as iOS.
Sample data only: Maya Chen, a $30 copay at Maple Family Health.
"""
from html import escape as E
import practices
import cards

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'

# EMV contactless symbol: four arcs, growing to the right
CONTACTLESS = ('<svg class="tp-cl" viewBox="0 0 40 48" aria-hidden="true">'
               '<path d="M6 17.5a9.5 9.5 0 0 1 0 13"/><path d="M14 12a17 17 0 0 1 0 24"/>'
               '<path d="M22 6.5a24.5 24.5 0 0 1 0 35"/><path d="M30 1a32 32 0 0 1 0 46"/></svg>')
# SF Symbol wave.3.right.circle.fill, drawn as a stroke icon
WAVE = ('<svg class="tp-wv" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/>'
        '<path d="M8.6 10a2.8 2.8 0 0 1 0 4M11.6 8a6 6 0 0 1 0 8M14.6 6.2a9 9 0 0 1 0 11.6"/></svg>')
CHECK = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15.5 27l7 7 14-16"/></svg>'
X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'
QR = ('<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/>'
      '<rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 18.5V20M20 14v1.5"/></svg>')

STEPS = [
    ("Settle the total", "Arrow fills in the copay from her benefits, checked that morning, so the amount is final before she taps."),
    ("Hold here to pay", "She holds her card, phone or watch near the top of your phone. No card reader, no cables."),
    ("Done", "The checkmark means the tap worked. Arrow authorizes it with Stripe in the same moment."),
    ("Posted to the visit", "The payment lands on today's visit and her balance, and her receipt goes out by text."),
]

FINE = ("Tap to Pay works on supported iPhone and Android phones with a current operating system. iPhone is shown as an "
        "example. Some contactless cards may not be accepted, and transaction limits may apply. iPhone and Apple Watch are "
        "trademarks of Apple Inc. The Contactless Symbol is a trademark owned by and used with permission of EMVCo, LLC.")


def _sb(dark=False):
    return (f'<div class="tp-sb{" d" if dark else ""}" aria-hidden="true"><b>9:41</b>'
            '<span class="tp-sig"><i></i><i></i><i></i><i></i></span></div>')


def phone():
    """The iPhone 18 Pro with four screens that play in turn: Arrow checkout, Tap to Pay on iPhone, Done, Arrow result."""
    checkout = f'''<div class="tp-s tp-co" data-s="0">{_sb()}
<div class="tp-nav"><span class="tp-back">‹ Today</span><b>Checkout</b><span></span></div>
<div class="tp-pt"><span class="tp-av">MC</span><span><b>Maya Chen</b><small>Visit with Dr. Lee · 9:30 AM</small></span></div>
<ul class="tp-lines"><li><span>Copay, office visit</span><b>$30.00</b></li><li><span>From her benefits, checked 7:02 AM</span><i></i></li><li class="tp-tot"><span>Total</span><b>$30.00</b></li></ul>
<div class="tp-pay"><span class="tp-btn tp-go">{WAVE}Tap to Pay</span>
<span class="tp-btn">Card on file ···· 4242</span><span class="tp-btn">Text a payment link</span></div>
<i class="tp-hb"></i></div>'''
    tap = f'''<div class="tp-s tp-ttp" data-s="1">{_sb(True)}
<div class="tp-glow" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
<div class="tp-hold">{CONTACTLESS}<b>Hold Here to Pay</b></div>
<div class="tp-card"><div class="tp-mer">{practices.mark("Maple Family Health", "tp-logo", 30)}<span>Maple Family Health</span></div>
<b class="tp-amt">$30.00</b><small>Copay · Maya Chen</small></div>
<div class="tp-btns"><span class="tp-rb" aria-hidden="true">{X}</span><span class="tp-rb" aria-hidden="true">{QR}</span></div>
<i class="tp-hb d"></i></div>'''
    done = f'''<div class="tp-s tp-done" data-s="2">{_sb(True)}
<div class="tp-ok">{CHECK}<b>Done</b></div><i class="tp-hb d"></i></div>'''
    result = f'''<div class="tp-s tp-res" data-s="3">{_sb()}
<div class="tp-paid"><span class="tp-gk">{CHECK}</span><b class="tp-amt">$30.00</b><small>Paid by Visa ···· 4242 · on Stripe</small></div>
<ul class="tp-post"><li>Posted to today's visit</li><li>Balance due $0.00</li></ul>
<p class="tp-rq">Select receipt option</p>
<div class="tp-pay"><span class="tp-btn tp-go">Text receipt to (415) 555‑0134</span><span class="tp-btn">Email receipt</span><span class="tp-btn">No receipt</span></div>
<i class="tp-hb"></i></div>'''
    return f'''<div class="tp-phone" role="img" aria-label="Sample checkout on iPhone: Maya Chen's $30 copay is taken with Tap to Pay, shows Done, and posts to her visit with a text receipt.">
<div class="tp-scr" data-on="1">{checkout}{tap}{done}{result}</div>
<img class="tp-bez" src="/img/app/iphone-frame-760.webp" alt="" width="380" height="777" decoding="async" loading="lazy"></div>'''


def section(eyebrow="Tap to Pay", h2="Take the copay in the room, on the phone in your pocket.",
            sub="Your front desk and providers accept contactless cards, phones and watches with Tap to Pay on their iPhone or Android phone. No card reader to buy or charge, and every payment posts to the visit it pays for.",
            sid="tap-to-pay"):
    steps = "".join(f'<li><button type="button" data-go="{i}" aria-pressed="{"true" if i == 1 else "false"}"><span class="tp-n">{i + 1}</span>'
                    f'<span><b>{E(h)}</b><small>{E(d)}</small></span></button></li>' for i, (h, d) in enumerate(STEPS))
    return f'''<section class="tp" id="{sid}" data-tp><div class="tp-in">
<div class="tp-copy"><p class="tp-eye">{WAVE}{E(eyebrow)}</p><h2>{E(h2)}</h2><p class="tp-sub">{E(sub)}</p>
<ol class="tp-steps" aria-label="How a payment goes">{steps}</ol>
{cards.row("Accepted with Tap to Pay", "paycards-dark", 40)}
<p class="tp-cta"><a class="lbtn" href="/demo">Book a demo{ARROW}</a></p></div>
<div class="tp-stage">{phone()}</div></div>
<p class="tp-fine">{E(FINE)}</p></section>'''
