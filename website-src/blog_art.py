"""One watercolor per blog post (FLORA, project "ARIYA website paintings", Dec 9 2026).
Golden-hour California and Israel scenes in the same style as the closing-band paintings; no scene repeats.
Self-hosted as website/img/blog/<slug>-<width>.webp; the FLORA run ids are kept as the source record."""
_B = "https://media.flora.ai/node-inputs/2026/12/{day}/px7f8y72vp0w6y64bac1g7tfp58gtdrb/gen-"
ART = {
    "what-an-ai-operating-system-means-for-a-medical-clinic": ("m175sabdtbx6ty9n1savgt7jwx8krc19", "a white lighthouse on a grassy headland at Point Reyes"),
    "one-ai-system-vs-ai-tool-sprawl-medical-practice": ("m17bp2ex0jjh0fmyvw90xmzm6d8ksam5", "the long arched stone Roman aqueduct at Caesarea"),
    "practice-owner-cockpit-not-dashboard": ("m17be2a2vx71fywq69gtng2ejn8krcyy", "the view from the top of the Mount Arbel cliffs in Israel"),
    "clinicians-decide-ai-agents-execute-guardrails": ("m170e4yebweddeh4rn3006gnzn8ksjes", "a winding coastal road with a low stone wall along cliffs above the Pacific near Malibu"),
    "ehr-migration-checklist-group-practices": ("m172msqpgbcz703f7xnt41nmyn8krefp", "a flock of grey cranes flying in a long line over the Hula Valley wetlands in northern Israel at dawn"),
    "practice-ai-last-mile-not-the-model": ("m17cx14sw2d5mxq4r019psdzzd8kr47j", "a dirt trail through yellow desert wildflowers climbing the last stretch to a ridge in Anza-Borrego"),
    "how-many-software-tools-does-a-medical-practice-need": ("m173qcc4m1n3j8q1z9dj5xre498kskz5", "the old sea walls and harbor of Akko"),
    "ambient-ai-scribe-buyers-guide": ("m17cqtbk6atta51kw9xmh5d7418krxmz", "gnarled Torrey pines on sandstone bluffs above the ocean at Torrey Pines"),
    "reduce-claim-denials-checklist": ("m17e9fr1fytpnxxh0ceey1t0qd8krxfh", "a slender waterfall falling into a green pool at the Ein Gedi oasis"),
    "switching-ehr-data-migration-plan": ("m172n1mwxxwd82z78xv49gx0b98ksch1", "an arched old stone footbridge over a shallow creek among valley oaks in Sonoma"),
    "cash-pay-clinic-memberships-packages-dispensing": ("m179afrjew7zzns7h91j6gj6p18kr31b", "the old port of Jaffa"),
    "agentic-scheduling-ai-agents-book-appointments": ("m177npj9tzxyprqcvgy44qj0tx8kswg3", "rolling hills covered in orange California poppies and purple lupine in the Antelope Valley"),
    "hipaa-compliant-patient-texting-reactivation": ("m179zqnx7fdkgv3sck0hs5tbhd8ks5m7", "the white chalk cliffs and sea grottoes of Rosh Hanikra"),
    "ai-scribe-rollout-plan-for-clinicians": ("m175qq9x5dczjsnx55mqstchfn8ks5ab", "a quiet footpath through tall coast redwoods in Muir Woods"),
    "how-to-write-a-claim-denial-appeal": ("m17ax5hvrfte49knxwa6hrmqp18ksgh0", "the vast Makhtesh Ramon crater in the Negev desert"),
    "prior-authorization-workflow-small-practice": ("m17erh1dmc05akc7pb7jcv7zw58ks5r5", "an old whitewashed adobe mission arcade with terracotta roof tiles and pink bougainvillea in a garden"),
    "reduce-patient-no-shows-playbook": ("m17erseeq1gqr40b2z57wtwm2s8ksfjh", "an almond orchard in blossom on old stone terraces in the Judean hills"),
    "questions-to-ask-before-signing-an-ehr-contract": ("m1719ztefama361fds4q9vap5n8kr0fw", "Emerald Bay at Lake Tahoe"),
    "collect-patient-balances-without-awkward-conversations": ("m170am88n1nndzh0jzwwm84fwx8krm79", "the shore of the Dead Sea"),
    "practice-owner-monthly-dashboard-kpis": ("m17fad25k7bb1db7k3vk937rd58ksn0c", "a lone Monterey cypress on a rocky granite point at Point Lobos"),
    "verify-insurance-eligibility-before-the-visit": ("m1780f45ekmfpr7xmp5kes7qq58kstw2", "the Banias stream and waterfall in a green forest at the foot of the Golan"),
    "reduce-days-in-accounts-receivable": ("m17dkezrmskt2za185e81tpfcn8ksbj2", "the small sandy coves and rocky points of Laguna Beach"),
    "ai-scribe-vs-human-medical-scribe": ("m17drxaq8ghbhvnyv787bbd9z18krpdt", "snow on the peak of Mount Hermon"),
    "ai-receptionist-for-medical-practices-what-it-handles": ("m17fnvps2f2k8622vej0bszges8krww4", "a grassy headland at Mendocino"),
    "missed-calls-medical-practice-cost": ("m172h432axaxjnke3v8rs0jyrd8ksz66", "the coral beach at Eilat"),
    "get-more-google-reviews-medical-practice-hipaa": ("m17a5djf8vn4jn9b1wfz7akte58ksmbp", "a desert fan palm oasis near Palm Springs"),
    "medical-practice-overhead-benchmarks-where-to-cut": ("m17bd8z6vskqck8x0p94cdsetd8ksx0e", "a field of sunflowers in the Jezreel Valley"),
    "healthcare-payment-processing-inside-the-emr": ("m1730zgm0fnd8zyx2j1fmafka98krp2n", "the Golden Gate Bridge from the grassy Marin Headlands"),
    # Dec 17 2026: the two surgery guides (same FLORA project and prompt style).
    "ambulatory-surgery-center-operating-metrics": ("m176v8v0h1psb4jwex70jmkbsh8m9gg6", "the red sandstone pillars of the Timna Valley in the Negev"),
    "global-surgery-period-modifiers-guide": ("m17c4g70w14w7n2hbyzps66t7d8m9bcc", "Joshua trees and granite boulders in Joshua Tree"),
    # Dec 17 2026: the last four posts without a painting.
    "ai-native-ehr-pricing-models-explained": ("m17fb6qv6732z0kcrrdx373xa18m8f6h", "a grassy coastal bluff above Santa Barbara with the Channel Islands on the horizon"),
    "ehr-included-features-vs-paid-add-ons": ("m173q28xvq8b8ebs139sncc28d8m8rnr", "a summer wildflower meadow below Mount Shasta"),
    "operative-note-documentation-checklist": ("m1777bmp92mvrckyc6ernb49bs8m9cgx", "the old stone water mill on the Nahal Amud stream in the Galilee"),
    "wiser-medicare-prior-authorization-surgical-practices": ("m172gq2fgvtw6n12x68n3k045h8m9mb4", "the sandstone sea arch at Natural Bridges in Santa Cruz"),
    # Dec 17 2026: the payer-aware scribe post.
    "payer-aware-ai-scribe": ("m17fny4r27nx1eyy93xgh1vkk18m8ksx", "fishing boats on the shore of the Sea of Galilee"),
    "provider-credentialing-timeline-new-providers": ("m17crmxpq9g78dsya3nt0mj74n8ksv7h", "the limestone tufa towers of Mono Lake"),
}
WIDTHS = (640, 960, 1440, 1920)

def url(slug, w=960):
    return f"/img/blog/{slug}-{w}.webp"

DEC17 = {"ambulatory-surgery-center-operating-metrics", "global-surgery-period-modifiers-guide", "ai-native-ehr-pricing-models-explained", "ehr-included-features-vs-paid-add-ons", "operative-note-documentation-checklist", "wiser-medicare-prior-authorization-surgical-practices", "payer-aware-ai-scribe"}

def source(slug):
    day = 17 if slug in DEC17 else 9
    return f"{_B.format(day=day)}{ART[slug][0]}-0.png"

def art(slug, sizes="(max-width: 760px) 92vw, 380px", eager=False):
    """<img> of the post's painting, or "" when the post has none yet."""
    if slug not in ART: return ""
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    srcset = ", ".join(f"{url(slug, w)} {w}w" for w in WIDTHS)
    return (f'<img class="ph-bg" src="{url(slug)}" srcset="{srcset}" sizes="{sizes}" width="1920" height="1288" '
            f'alt="" {load} decoding="async">')
