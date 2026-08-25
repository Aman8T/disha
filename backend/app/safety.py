from __future__ import annotations

import re

from .contracts import AssistantTurn, Locale, Source, open_json_ui, ui_component

SENSITIVE_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("Aadhaar number", re.compile(r"(?<!\d)(?:\d[ -]?){11}\d(?!\d)")),
    ("PAN", re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b", re.IGNORECASE)),
    ("phone number", re.compile(r"(?<!\d)(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)")),
    ("email address", re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)),
    ("IFSC code", re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b", re.IGNORECASE)),
    ("UPI ID", re.compile(r"\b[A-Z0-9._-]{2,}@[A-Z]{2,}\b", re.IGNORECASE)),
    ("OTP", re.compile(r"\b(?:otp|one[ -]?time password)\D{0,12}\d{4,8}\b", re.IGNORECASE)),
    ("password", re.compile(r"\b(?:password|passcode|pin)\s*[:=-]\s*\S{4,}\b", re.IGNORECASE)),
    ("bank account number", re.compile(r"\b(?:account|a/?c)\D{0,12}\d{8,18}\b", re.IGNORECASE)),
    ("OTR or application ID", re.compile(r"\b(?:otr|application|registration|enrolment|enrollment)\s*(?:id|number|no\.?|#)?\s*[:=-]\s*[A-Z0-9/-]{5,}\b", re.IGNORECASE)),
)

CRISIS_TERMS = re.compile(
    r"\b(?:suicid(?:e|al)|kill myself|end my life|hurt myself|self[ -]?harm|want to die)\b|"
    r"आत्महत्या|खुद को मार|मरना चाहता|নিজেকে মেরে|আত্মহত্যা|தற்கொலை|என்னை கொல்ல|ఆత్మహత్య|చనిపోవాలని",
    re.IGNORECASE,
)


def find_sensitive_kind(text: str) -> str | None:
    for label, pattern in SENSITIVE_PATTERNS:
        if pattern.search(text):
            return label
    return None


def is_crisis(text: str) -> bool:
    return bool(CRISIS_TERMS.search(text))


SENSITIVE_MESSAGES: dict[Locale, str] = {
    "en": "For your safety, I did not process that message because it appears to contain a personal identifier. Remove Aadhaar, OTR or application IDs, passwords, OTPs, phone numbers, and bank details, then ask again.",
    "hi": "आपकी सुरक्षा के लिए यह संदेश प्रोसेस नहीं किया गया क्योंकि इसमें व्यक्तिगत पहचान संबंधी जानकारी हो सकती है। आधार, OTR या आवेदन ID, पासवर्ड, OTP, फ़ोन और बैंक विवरण हटाकर फिर पूछें।",
    "hi-Latn": "Aapki safety ke liye message process nahi hua kyunki ismein personal identifier ho sakta hai. Aadhaar, OTR ya application ID, password, OTP, phone aur bank details hata kar dobara poochhein.",
    "bn": "আপনার নিরাপত্তার জন্য বার্তাটি প্রক্রিয়া করা হয়নি, কারণ এতে ব্যক্তিগত শনাক্তকারী থাকতে পারে। আধার, OTR বা আবেদন ID, পাসওয়ার্ড, OTP, ফোন ও ব্যাংকের তথ্য সরিয়ে আবার জিজ্ঞাসা করুন।",
    "ta": "உங்கள் பாதுகாப்பிற்காக, தனிப்பட்ட அடையாளத் தகவல் இருக்கலாம் என்பதால் இந்தச் செய்தி செயலாக்கப்படவில்லை. ஆதார், OTR அல்லது விண்ணப்ப ID, கடவுச்சொல், OTP, தொலைபேசி மற்றும் வங்கி விவரங்களை நீக்கி மீண்டும் கேளுங்கள்.",
    "te": "మీ భద్రత కోసం, వ్యక్తిగత గుర్తింపు సమాచారం ఉండవచ్చని ఈ సందేశాన్ని ప్రాసెస్ చేయలేదు. ఆధార్, OTR లేదా దరఖాస్తు ID, పాస్‌వర్డ్, OTP, ఫోన్ మరియు బ్యాంక్ వివరాలను తొలగించి మళ్లీ అడగండి.",
}

CRISIS_COPY: dict[Locale, tuple[str, str, str]] = {
    "en": ("If you may act now or are in immediate danger, call India’s emergency service 112 now. For 24×7 mental-health support, call Tele-MANAS at 14416. If possible, stay with a trusted person while you call.", "Immediate danger", "Mental-health support"),
    "hi": ("यदि आपको अभी खुद को नुकसान पहुँचाने का डर है या आप तत्काल खतरे में हैं, भारत की आपात सेवा 112 पर अभी कॉल करें। 24×7 मानसिक स्वास्थ्य सहायता के लिए Tele-MANAS 14416 पर कॉल करें। संभव हो तो कॉल करते समय किसी भरोसेमंद व्यक्ति के साथ रहें।", "तत्काल खतरा", "मानसिक स्वास्थ्य सहायता"),
    "hi-Latn": ("Agar aap abhi khud ko nuksan pahucha sakte hain ya immediate danger mein hain, India emergency service 112 par abhi call karein. 24×7 mental-health support ke liye Tele-MANAS 14416 par call karein. Ho sake to call karte waqt kisi trusted person ke saath rahen.", "Immediate danger", "Mental-health support"),
    "bn": ("আপনি যদি এখনই নিজেকে আঘাত করতে পারেন বা তাৎক্ষণিক বিপদে থাকেন, ভারতের জরুরি পরিষেবা 112-এ এখনই কল করুন। 24×7 মানসিক স্বাস্থ্য সহায়তার জন্য Tele-MANAS 14416-এ কল করুন। সম্ভব হলে ফোন করার সময় বিশ্বস্ত কারও সঙ্গে থাকুন।", "তাৎক্ষণিক বিপদ", "মানসিক স্বাস্থ্য সহায়তা"),
    "ta": ("நீங்கள் இப்போது உங்களுக்குத் தீங்கு செய்யக்கூடும் அல்லது உடனடி ஆபத்தில் இருந்தால், இந்திய அவசர சேவை 112-ஐ உடனே அழைக்கவும். 24×7 மனநல ஆதரவுக்கு Tele-MANAS 14416-ஐ அழைக்கவும். முடிந்தால் நம்பகமான ஒருவருடன் இருந்து அழைக்கவும்.", "உடனடி ஆபத்து", "மனநல ஆதரவு"),
    "te": ("మీరు ఇప్పుడు మీకు హాని చేసుకునే అవకాశం ఉన్నా లేదా తక్షణ ప్రమాదంలో ఉన్నా, భారత అత్యవసర సేవ 112కు వెంటనే కాల్ చేయండి. 24×7 మానసిక ఆరోగ్య సహాయం కోసం Tele-MANAS 14416కు కాల్ చేయండి. వీలైతే నమ్మకమైన వ్యక్తితో ఉండి కాల్ చేయండి.", "తక్షణ ప్రమాదం", "మానసిక ఆరోగ్య సహాయం"),
}


def sensitive_turn(locale: Locale) -> AssistantTurn:
    answer = SENSITIVE_MESSAGES[locale]
    return AssistantTurn(
        status="refused",
        answer=answer,
        ui=open_json_ui(ui_component("callout", content=answer, tone="warning")),
        notices=["No message content was sent to the AI model."],
        sources=[],
    )


def crisis_turn(locale: Locale) -> AssistantTurn:
    answer, emergency_label, mental_label = CRISIS_COPY[locale]
    sources = [
        Source(source_id="ERSS", title="Emergency Response Support System (112)", url="https://112.gov.in/"),
        Source(source_id="TM", title="National Mental Health Programme — Tele-MANAS", url="https://www.dghs.mohfw.gov.in/national-mental-health-programme.php"),
    ]
    ui = open_json_ui(
        ui_component(
            "container",
            children=[
                ui_component("callout", title=emergency_label, content="Call 112 now. [ERSS]", tone="warning"),
                ui_component("callout", title=mental_label, content="Call Tele-MANAS at 14416. [TM]", tone="info"),
                ui_component("source-list", source_ids=["ERSS", "TM"]),
            ],
        )
    )
    return AssistantTurn(status="crisis", answer=answer, ui=ui, sources=sources, notices=["Static verified safety guidance; no web search was run."])
