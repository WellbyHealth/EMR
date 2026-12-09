"""Official card acceptance marks (American Express, Mastercard, Visa, Discover), from the American Express
Digital Point of Purchase signage that Yaniv supplied on Dec 9 2026. Originals, with the guide, live in
brand/marks/ (cards/ and amex/).

Rules from the American Express Digital POP How-To Guide (Sept 2025):
- Use the files as supplied: resize only, never recolor, crop, re-draw or split a row into single logos.
- Scale width and height together. The default is 50px high including the built-in clear space, and never
  more than 280px high. The white field around the logos is the clear space, so nothing sits inside it.
- On a dark surface the row keeps its white field, shown as a rounded chip, so every mark keeps its colors.

Arrow takes cards through Stripe, which accepts all four networks, so the 4-card color row is the one shown.
The 5-card row with UnionPay and the black rows are kept in brand/marks/cards/ for later use.
"""

SRC = "/img/cards/accepted-cards.png?v=20261209"
ALT = "American Express, Mastercard, Visa and Discover accepted"


def row(label="Cards accepted", cls="", h=44, lazy=True):
    """The 4-card color row with an optional small label in Arrow's type. h is the CSS height in px (row incl. clear space)."""
    load = 'loading="lazy" ' if lazy else ""
    k = f'<span class="cm-k">{label}</span>' if label else ""
    return (f'<div class="cm {cls}">{k}<img class="cm-img" src="{SRC}" width="700" height="155" '
            f'style="height:{h}px" alt="{ALT}" {load}decoding="async"></div>')
