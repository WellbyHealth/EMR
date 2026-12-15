"""Google tag for runonarrow.com and its sites (container GTM-MXV5BMX2, from Yaniv on Dec 15, 2026).

Google's instructions: paste it immediately after the opening <head> tag on every page, and never more than once on a
page. Each page template puts GTAG right after "<head>" (website-src/build.py page(), surgery-src/build.py head()).
What the tag sends (Google Analytics, Google Ads conversions) is set in Google Tag Manager, not in this code.
PostHog (/api/ph) and the Meta Pixel load separately and are unaffected.
"""

GTAG_ID = "GTM-MXV5BMX2"

GTAG = (f'<script async src="https://www.googletagmanager.com/gtm.js?id={GTAG_ID}"></script>'
        "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());</script>")
