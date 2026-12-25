"""Approved global system messages (never free text from clients)."""

from __future__ import annotations

from .schemas import Language, LocalizedText, MessageCatalogEntry

SYSTEM_MESSAGES: dict[str, MessageCatalogEntry] = {
    "sys_consent": MessageCatalogEntry(
        message_id="sys_consent",
        category="consent",
        text=LocalizedText(
            en="Your voice and answers are used only to check eligibility. In voice mode, audio is sent to Sarvam AI for transcription. We do not store Aadhaar numbers or recordings.",
            hi="आपकी आवाज़ और उत्तर केवल पात्रता जांचने के लिए उपयोग किए जाते हैं। वॉइस मोड में ऑडियो ट्रांसक्रिप्शन के लिए सर्वम एआई को भेजा जाता है। हम आधार नंबर या रिकॉर्डिंग सेव नहीं करते।",
            bn="আপনার কণ্ঠস্বর ও উত্তর শুধুমাত্র যোগ্যতা যাচাইয়ের জন্য ব্যবহৃত হয়। ভয়েস মোডে অডিও ট্রান্সক্রিপশনের জন্য সারভাম এআই-তে পাঠানো হয়। আমরা আধার নম্বর বা রেকর্ডিং সংরক্ষণ করি না।",
        ),
    ),
    "sys_listening": MessageCatalogEntry(
        message_id="sys_listening",
        category="system",
        text=LocalizedText(
            en="Listening now. Release the button when you finish speaking.",
            hi="सुन रहा हूं। बोलना पूरा होने पर बटन छोड़ें।",
            bn="শুনছি। বলা শেষ হলে বোতামটি ছেড়ে দিন।",
        ),
    ),
    "sys_did_not_understand": MessageCatalogEntry(
        message_id="sys_did_not_understand",
        category="error",
        text=LocalizedText(
            en="I did not understand that clearly. Please try again or tap an option.",
            hi="मैं इसे स्पष्ट रूप से समझ नहीं पाया। कृपया दोबारा बोलें या कोई विकल्प चुनें।",
            bn="আমি স্পষ্টভাবে বুঝতে পারিনি। অনুগ্রহ করে আবার বলুন অথবা একটি বিকল্প বেছে নিন।",
        ),
    ),
    "sys_offline": MessageCatalogEntry(
        message_id="sys_offline",
        category="error",
        text=LocalizedText(
            en="You appear to be offline. Please check your internet connection and try again.",
            hi="आप ऑफ़लाइन प्रतीत होते हैं। कृपया इंटरनेट कनेक्शन जांचें और दोबारा प्रयास करें।",
            bn="আপনি অফলাইনে আছেন বলে মনে হচ্ছে। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
        ),
    ),
    "sys_credits_exhausted": MessageCatalogEntry(
        message_id="sys_credits_exhausted",
        category="error",
        text=LocalizedText(
            en="Voice service is temporarily unavailable. You can continue using text or tap choices.",
            hi="वॉइस सेवा अभी अस्थायी रूप से उपलब्ध नहीं है। आप टेक्स्ट या विकल्प चुनकर जारी रख सकते हैं।",
            bn="ভয়েস পরিষেবা সাময়িকভাবে অনুপলব্ধ। আপনি লেখা বা বিকল্প বেছে নিয়ে চালিয়ে যেতে পারেন।",
        ),
    ),
    "sys_help_desk": MessageCatalogEntry(
        message_id="sys_help_desk",
        category="result",
        text=LocalizedText(
            en="These scheme rules could not be verified. Please visit the official portal or ask the office help desk.",
            hi="इस योजना के नियम सत्यापित नहीं हो सके। कृपया आधिकारिक पोर्टल देखें या सहायता डेस्क से पूछें।",
            bn="এই প্রকল্পের নিয়ম যাচাই করা যায়নি। অনুগ্রহ করে সরকারি পোর্টাল দেখুন বা হেল্প ডেস্কে যোগাযোগ করুন।",
        ),
    ),
}


def resolve_approved_message(
    message_id: str,
    language: Language,
    pack_lookup,
) -> tuple[str, str] | None:
    """Resolve an approved message ID from system or pack catalogs.

    Returns (message_id, localized_text) or None if not in any approved catalog.
    """
    entry = SYSTEM_MESSAGES.get(message_id) or pack_lookup(message_id)
    if entry is None:
        return None
    return entry.message_id, entry.text.get(language)
