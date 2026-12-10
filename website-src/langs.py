"""Languages Anna speaks: the section on /platform/ai-receptionist (#languages) and the short mention on the home page.

Source (checked Dec 10, 2026): Anna runs on ElevenLabs Agents, whose default voice model is Eleven v4 Turbo. ElevenLabs
says an agent can speak every language its voice model supports, and lists Eleven v4 as "90+ languages":
  https://elevenlabs.io/docs/help-center/product/eleven-agents/which-languages-can-i-use-with-eleven-agents
  https://elevenlabs.io/docs/help-center/other/what-languages-do-you-support   (the Eleven v4 list, copied into ALL)
  https://elevenlabs.io/blog/eleven-v4-turbo-in-elevenagents
Only claim what is on that list. If the voice model changes, update ALL from the new list (and the count words).
The greetings in TOP are short, plain translations of the English line; have a native speaker check any you add.
"""
import html

E = html.escape

# The full Eleven v4 list, as ElevenLabs names them.
ALL = ("Aceh, Afrikaans, Amharic, Antillean Creole, Arabic, Armenian, Assamese, Asturian, Azerbaijani, Bali, Baoulé, Bashkir, "
       "Basque, Belarusian, Bengali, Betawi, Bhili, Bicolano, Bosnian, Bulgarian, Burmese, Cantonese, Catalan, Cebuano, Croatian, "
       "Czech, Danish, Dogri-Kangri, Dutch, English, Estonian, Ewe, Fang, Filipino, Finnish, French, Fula (Pulaar), Galician, "
       "Georgian, German, Greek, Gujarati, Hausa, Hebrew, Hindi, Hungarian, Icelandic, Ilocano, Indonesian, Irish, Italian, "
       "Jamaican Creole, Japanese, Javanese, Kabyle, Kamba, Kannada, Kashmiri, Kazakh, Khmer, Kinyarwanda, Konkani, Korean, "
       "Kyrgyz, Lao, Latvian, Lingala, Lithuanian, Luganda, Luxembourgish, Macedonian, Makasar, Malagasy, Malay, Malayalam, "
       "Maltese, Mandarin Chinese, Māori, Marathi, Mongolian, Morisyen, Nepali, Norwegian, Occitan, Odia, Okinawan, Oluluyia, "
       "Papiamentu, Pashto, Persian, Polish, Portuguese, Punjabi, Romanian, Russian, Sasak, Serbian, Shona, Sindhi, Sinhalese, "
       "Slovak, Slovenian, Somali, Sorani Kurdish, Spanish, Sukuma, Sunda, Swahili, Swedish, Tajik, Tamil, Tatar, Telugu, Thai, "
       "Tibetan, Tigrigna, Tswana, Turkish, Ukrainian, Urdu, Uyghur, Uzbek, Vietnamese, Welsh, Wolof, Yoruba, Zaza, Zulu").split(", ")

COUNT = "more than 90"   # ElevenLabs' own wording for Eleven v4 ("90+ languages")

EN = "Thanks for calling Harbor Dental. This is Anna. How can I help?"

# The languages U.S. practices hear most on the phone after English (all on the list above), with Anna's greeting in each.
# (code, native name, English name, greeting, rtl)
TOP = [
    ("es", "Español", "Spanish", "Gracias por llamar a Harbor Dental. Habla Anna. ¿En qué le puedo ayudar?", False),
    ("zh-Hans", "普通话", "Mandarin", "感谢致电 Harbor Dental，我是 Anna。请问有什么可以帮您？", False),
    ("yue-Hant", "粵語", "Cantonese", "多謝致電 Harbor Dental，我係 Anna。有咩可以幫到你？", False),
    ("vi", "Tiếng Việt", "Vietnamese", "Cảm ơn quý vị đã gọi đến Harbor Dental. Tôi là Anna. Tôi có thể giúp gì ạ?", False),
    ("fil", "Filipino", "Tagalog", "Salamat sa pagtawag sa Harbor Dental. Ako si Anna. Paano kita matutulungan?", False),
    ("ar", "العربية", "Arabic", "شكرًا لاتصالك بـ Harbor Dental. معك آنا. كيف يمكنني مساعدتك؟", True),
    ("ko", "한국어", "Korean", "Harbor Dental에 전화해 주셔서 감사합니다. 저는 Anna입니다. 무엇을 도와드릴까요?", False),
    ("ru", "Русский", "Russian", "Спасибо, что позвонили в Harbor Dental. Меня зовут Анна. Чем могу помочь?", False),
    ("fr", "Français", "French", "Merci d’avoir appelé Harbor Dental. Ici Anna. Comment puis-je vous aider ?", False),
    ("pt", "Português", "Portuguese", "Obrigada por ligar para a Harbor Dental. Aqui é a Anna. Como posso ajudar?", False),
    ("hi", "हिन्दी", "Hindi", "Harbor Dental में कॉल करने के लिए धन्यवाद। मैं Anna हूँ। मैं आपकी क्या मदद कर सकती हूँ?", False),
    ("ja", "日本語", "Japanese", "お電話ありがとうございます。Harbor Dental の Anna です。ご用件をお伺いします。", False),
    ("uk", "Українська", "Ukrainian", "Дякуємо, що зателефонували до Harbor Dental. Мене звати Анна. Чим можу допомогти?", False),
    ("fa", "فارسی", "Persian", "از تماس شما با Harbor Dental سپاسگزاریم. من آنا هستم. چطور می‌توانم کمکتان کنم؟", True),
    ("ur", "اردو", "Urdu", "Harbor Dental کو کال کرنے کا شکریہ۔ میں اینا ہوں۔ میں آپ کی کیا مدد کر سکتی ہوں؟", True),
]
_ON_LIST = {"Spanish", "Cantonese", "Vietnamese", "Arabic", "Korean", "Russian", "French", "Portuguese", "Hindi", "Japanese",
            "Ukrainian", "Persian", "Urdu"}
assert _ON_LIST <= set(ALL) and "Mandarin Chinese" in ALL and "Filipino" in ALL


def _attrs(code, rtl):
    return f' lang="{code}"' + (' dir="rtl"' if rtl else "")


def section():
    """The languages section on /platform/ai-receptionist. Without script it shows Spanish and the full list still opens."""
    code, nat, eng, hi, rtl = TOP[0]
    btns = "".join(
        f'<li><button type="button" class="lg-b" aria-pressed="{"true" if i == 0 else "false"}" data-i="{i}">'
        f'<b{_attrs(c, r)}>{E(n)}</b><small>{E(e)}</small></button></li>'
        for i, (c, n, e, g, r) in enumerate(TOP))
    data = "".join(f'<template data-l="{c}" data-r="{1 if r else 0}" data-n="{E(e)}">{E(g)}</template>' for c, n, e, g, r in TOP)
    items = "".join(f"<li>{E(x)}</li>" for x in sorted(ALL, key=lambda s: s.replace("Ā", "A").replace("ā", "a")))
    return f'''
<section class="sx-sec lg-sec" id="languages"><div class="sx-head"><h2>Speaks your patients’ language.</h2>
<p>Anna answers in the language the caller speaks, {COUNT} of them, and your team reads the summary in English.</p></div>
<div class="lg" data-lg>
<div class="lg-stage"><div class="lg-call">
<p class="lg-top"><span class="lg-av" aria-hidden="true">A</span><span class="lg-who"><b>Anna</b><small>Harbor Dental · AI receptionist</small></span>
<span class="lg-tag" aria-hidden="true"><span class="lg-dot"></span><span class="lg-tn">{E(eng)}</span></span></p>
<p class="lg-say" aria-live="polite"><span class="lg-q"{_attrs(code, rtl)}>{E(hi)}</span></p>
<div class="lg-en"><p class="lg-k"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3.5h10v7H7l-3 2.5v-2.5H3z"/></svg>Your team reads</p><p>{E(EN)}</p></div>
</div></div>
<div class="lg-pick"><p class="lg-k">Most asked for in U.S. practices</p><ul class="lg-grid" aria-label="Hear Anna's greeting in">{btns}</ul></div>
{data}</div>
<details class="lg-all"><summary><span>See every language Anna speaks</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></summary>
<div class="lg-body"><label class="lg-find"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>
<span class="sr-only">Find a language</span><input type="search" placeholder="Find a language" autocomplete="off" spellcheck="false"></label>
<ul class="lg-list">{items}</ul><p class="lg-none" hidden>Not on the list yet. <a href="/demo">Ask us</a> and we’ll tell you when it’s added.</p>
<p class="lg-fine">The list follows the voice model behind Anna and grows as it does. Callers can talk to a person at any time, in any language your team speaks.</p></div></details>
</section>'''


def mention():
    """One line for the home page call strip: a few native names and a link to the full list."""
    few = "".join(f'<span{_attrs(c, r)}>{E(n)}</span>' for c, n, e, g, r in TOP[:5])
    return (f'<a class="cs-lang" href="/platform/ai-receptionist#languages"><span class="cs-ln">{few}</span>'
            f'<span class="cs-lt">Answers in {COUNT} languages</span></a>')
