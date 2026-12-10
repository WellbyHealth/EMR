"""Card acceptance marks (American Express, Mastercard, Visa, Discover): each network's own logo from Brandfetch
(brand/marks/brandfetch/), resized only. They sit together in one white rounded chip, so every mark keeps its own
colors on a dark section too. Arrow takes cards through Stripe, which accepts all four networks.

Each mark has a share of the chip's inner height, so a solid square, a pair of circles and two wordmarks read at
about the same visual weight: Amex's filled box sits smaller than the full height, and Visa's and Discover's letters
land at about the same cap height. Nothing is recolored, cropped or redrawn.

Class names start with "paycards" because ".cm" is already the chat bubble (max-width 86%, padding), which squeezed
this row and pushed Discover out of its chip.
"""

V = "20261210a"
ALT = "American Express, Mastercard, Visa and Discover accepted"
# (file, alt, viewBox width, viewBox height, share of the inner height)
MARKS = [
    ("amex.svg", "American Express", 1152, 1152, 0.84),
    ("mastercard.svg", "Mastercard", 116.5, 72, 0.74),
    ("visa.svg", "Visa", 262.3, 85, 0.5),
    ("discover.svg", "Discover", 2252.8, 373.9, 0.5),
]


def chip(h=44, lazy=True):
    """The four marks in one white chip, h px tall including its padding."""
    load = 'loading="lazy" ' if lazy else ""
    inner = h * 0.64
    imgs = "".join(
        f'<img src="/img/cards/{f}?v={V}" alt="{a}" width="{round(inner * s * w / vh)}" height="{round(inner * s)}" {load}decoding="async">'
        for f, a, w, vh, s in MARKS)
    pad = round(h * 0.18)
    return f'<span class="paycards-chip" role="img" aria-label="{ALT}" style="height:{h}px;padding:0 {round(h*0.32)}px;gap:{pad}px">{imgs}</span>'


def row(label="Cards accepted", cls="", h=44, lazy=True):
    """The card chip with an optional small label in Arrow's type. h is the chip's CSS height in px."""
    k = f'<span class="paycards-k">{label}</span>' if label else ""
    return f'<div class="paycards {cls}">{k}{chip(h, lazy)}</div>'
