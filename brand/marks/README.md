# Third-party marks

Every third-party logo in the app and on the site comes from Brandfetch (`brandfetch/`, Dec 9 2026): each brand's own
files as published there. Use them as published: resize only, never recolor, crop, redraw or split a lockup. Brandfetch
names themes by the background they suit inconsistently, so files here are renamed by what they look like
(`-color`, `-white`, `-black`, `-blue` and so on).

## brandfetch/ (in use)

- Card networks: `amex/` (blue box, wordmark, icon), `mastercard/` (symbol, black logo), `visa/` (blue, white, black),
  `discover/` (black, white, symbol). The app's pay screen and the site's card row (`website-src/cards.py`) show the
  Amex box, Mastercard symbol, blue Visa and black Discover together in one white chip, so all four keep their colors
  on dark surfaces.
- Payroll and spend: `gusto/` (Guava logotype, at least 30px high), `ramp/`, `brex/`, `adp/`, `rippling/`, `paychex/`.
  The app's Finance connections use the app icons (Gusto uses its logotype); /integrations uses the wordmarks.
- Messaging: `whatsapp/` (green glyph, used at 14px or more), `instagram/` (gradient glyph), `apple/` (white and
  black Apple logo, used on the Apple Pay button in the call companion).
- Payers (app only): `aetna/`, `uhc/`, `cigna/`, `humana/`, `bcbs/`. Shown in the app's claims and billing views
  through `app/src/components/PayerMark.tsx`. Not shown on the site until claims to these payers are live (Yaniv,
  Dec 9 2026). Blue Cross Blue Shield has only a full-color file, so in dark mode it sits on a small white chip.
- Integrations (site /integrations): `stripe/`, `plaid/`, `zocdoc/`, `quest/`, `labcorp/`, `surescripts/`,
  `quickbooks/`, `xero/`, plus the payroll and spend wordmarks above. Products with no mark of their own (Google
  Calendar, Microsoft 365, Apple Health) stay as text.

## Kept for reference

Files Yaniv supplied earlier on Dec 9 2026, with the owners' guides. No longer used in the app or on the site, but the
guides still apply.

- `cards/`: American Express acceptance rows and the "All major cards accepted" lockup.
- `amex/`: the Amex logo, checkout lockup and the Digital POP How-To Guide.
- `gusto/`: the Gusto logotype from its brand guidelines zip. At least 30px high; never recolor or re-space it.
- `whatsapp/`: the WhatsApp glyph and inline logo (2026).
- `payers/`: Aetna, UnitedHealthcare (stacked), Optum and UnitedHealth Group.
