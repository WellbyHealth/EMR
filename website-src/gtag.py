"""Google tag for runonarrow.com and its sites (container GTM-MXV5BMX2, from Yaniv on Dec 15, 2026).

Google's instructions: paste it immediately after the opening <head> tag on every page, and never more than once on a
page. Each page template puts GTAG right after "<head>" (website-src/build.py page(), surgery-src/build.py head()).
Google Ads (account 714-350-7999, tag AW-18636973277) also loads here, so ad clicks are remembered (the gclid) and
arrowLead in assets/site.js can report the two conversions, "Demo request" and "Trial sign-up" (set up Dec 15, 2026).
Anything else the container sends is set in Google Tag Manager, not in this code.
PostHog (/api/ph) and the Meta Pixel load separately and are unaffected.
"""

GTAG_ID = "GTM-MXV5BMX2"
ADS_ID = "AW-18636973277"

GTAG = (f'<script async src="https://www.googletagmanager.com/gtm.js?id={GTAG_ID}"></script>'
        f'<script async src="https://www.googletagmanager.com/gtag/js?id={ADS_ID}"></script>'
        "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());"
        f"gtag('config','{ADS_ID}');</script>")
