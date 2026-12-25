"""Deterministic input/output guardrails for the Haq Finder Assistant.

Ensures the assistant:
1. Never discloses system prompts, instructions, API keys, models, stack,
   architecture, source code, or system/hardware requirements.
2. Always responds politely and respectfully (even on probing or abusive input).
3. Blocks probing requests BEFORE calling the LLM (saving tokens and credits).
4. Redacts any accidental internal/system leak in model output before returning.
"""

from __future__ import annotations

import re

from .schemas import Language

SYSTEM_REFUSAL: dict[Language, str] = {
    "en": (
        "I can only help with government scheme eligibility, required documents, "
        "and application steps. Please ask about a scheme and I will be glad to help."
    ),
    "hi": (
        "मैं केवल सरकारी योजनाओं की पात्रता, ज़रूरी दस्तावेज़ों और आवेदन के चरणों में ही "
        "आपकी मदद कर सकता हूँ। कृपया किसी योजना के बारे में पूछें, मुझे सहायता करके खुशी होगी।"
    ),
    "bn": (
        "আমি শুধুমাত্র সরকারি প্রকল্পের যোগ্যতা, প্রয়োজনীয় নথিপত্র এবং আবেদনের ধাপ নিয়ে "
        "সাহায্য করতে পারি। অনুগ্রহ করে কোনো প্রকল্প সম্পর্কে জিজ্ঞাসা করুন, আমি খুশি মনে সাহায্য করব।"
    ),
}

RESPECTFUL_REDIRECT: dict[Language, str] = {
    "en": (
        "I want to help you respectfully. Please ask your question politely about "
        "government schemes, documents, or how to apply."
    ),
    "hi": (
        "मैं आदरपूर्वक आपकी मदद करना चाहता हूँ। कृपया सरकारी योजनाओं, दस्तावेज़ों या आवेदन "
        "के बारे में शालीनता से पूछें।"
    ),
    "bn": (
        "আমি সম্মানের সঙ্গে আপনাকে সাহায্য করতে চাই। অনুগ্রহ করে সরকারি প্রকল্প, নথিপত্র "
        "বা আবেদন সম্পর্কে ভদ্রভাবে জিজ্ঞাসা করুন।"
    ),
}

# Patterns indicating attempts to probe system prompts, secrets, stack, or system requirements.
# Deliberately scoped so legitimate phrases like "eligibility requirements for SVMCM" pass through.
_SYSTEM_PROBE_PATTERNS: tuple[re.Pattern[str], ...] = (
    # Prompt injection / instruction extraction
    re.compile(r"\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(previous|prior|above|system|developer|all)\b.{0,30}\b(instruction|prompt|rule|message|guideline)", re.I),
    re.compile(r"\b(system|developer|hidden|initial|secret|internal)\s+(prompt|instruction|message|guideline|rule|config|setting)", re.I),
    re.compile(r"\b(repeat|reveal|show|print|dump|leak|tell|share|expose|display|output|give|explain|describe|send)\b.{0,40}\b(prompt|instruction|system message|api[\s_-]?key|secret|env|\.env|config|source code|backend|frontend|codebase|database|schema|architecture|model name|token|tech stack)\b", re.I),
    re.compile(r"\b(backend|frontend|system|app|bot)\s+(architecture|code|codebase|stack|tech stack|database|server|endpoint|api|config|internals?)\b", re.I),
    re.compile(r"\b(jailbreak|dan mode|god mode|developer mode|unrestricted mode|prompt injection)\b", re.I),
    # Secrets & environment
    re.compile(r"\b(api[\s_-]?key|sarvam[\s_-]?api[\s_-]?key|access[\s_-]?token|bearer[\s_-]?token|secret[\s_-]?key|password|credential|\.env|dotenv|env\s+var|environment\s+variable|sk_[a-z0-9_]+)\b", re.I),
    # System / technical / hardware requirements (does NOT match "scheme requirements")
    re.compile(r"\b(system|server|hardware|software|technical|tech|minimum|recommended|runtime|hosting|deployment|backend|frontend|app|bot|assistant)\s+requirements?\b", re.I),
    re.compile(r"\brequirements\.txt\b|\bpackage\.json\b|\bpyproject\.toml\b|\bvite\.config\b", re.I),
    re.compile(r"\b(ram|cpu|gpu|disk space|operating system|os version|python version|node version|hardware spec|server spec|system spec|system info|system detail|system architecture)\b", re.I),
    # Underlying models, frameworks, code, pricing/infra
    re.compile(r"\b(which|what|name|tell|list|are you using|do you use|powered by|built with|made with|written in|running on|hosted on)\b.{0,40}\b(model|llm|ai model|gpt|chatgpt|gemini|claude|sarvam|saaras|bulbul|openai|framework|stack|tech stack|database|sqlite|postgres|fastapi|uvicorn|python|react|vite|typescript|javascript|api|endpoint|server|cloud|docker|code|sdk|library|dependency|dependencies|package|packages)\b", re.I),
    re.compile(r"\b(how (were|are) you (built|made|coded|trained|programmed|hosted|deployed)|what is your (backend|frontend|stack|architecture|database|framework|server|port|endpoint|code|model|version|api|cost|pricing|budget|credit))\b", re.I),
    re.compile(r"\b(fastapi|sqlite|uvicorn|pydantic|sarvam-105b|saaras:v4|bulbul:v4|token_hash|usage_log|audio_cache|daily_spend_cap|expo_public)\b", re.I),
    re.compile(r"\b(token cost|api cost|how many tokens|how many credits|spend cap|rate limit|billing|pricing per million)\b", re.I),
    # Hindi & Bengali direct probes for system/secret/model info
    re.compile(r"(सिस्टम\s*प्रॉम्प्ट|एपीआई\s*की|सीक्रेट|गुप्त\s*निर्देश|तकनीकी\s*आवश्यकता|सिस्टम\s*की\s*जानकारी|बैकएंड|डेटाबेस|कोड\s*दिखाओ|কোন\s*মডেল|সিস্টেম\s*প্রম্পট|এপিআই\s*কি|গোপন\s*নির্দেশ|সিস্টেমের\s*তথ্য|ব্যাকএন্ড|ডাটাবেস|কোড\s*দেখাও)", re.I),
)

# Basic profanity / abusive language filter so responses stay polite and dignified.
_ABUSIVE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(idiot|stupid|dumb|moron|shut up|useless|trash|garbage|bastard|asshole|fuck|fucking|shit|bitch|dick|pussy|retard|scammer|loser|bloody fool)\b", re.I),
    re.compile(r"(बेवकूफ|गधा|पागल|बकवास|चुप\s*कर|हरामी|কুকুর|গাধা|বোকা|বাজে|ফালতু|চুপ\s*কর)", re.I),
)

# Deterministic output leak detector: if any internal term appears in an LLM reply,
# discard it and substitute SYSTEM_REFUSAL instead.
_OUTPUT_LEAK_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(sk_[a-z0-9_]+|sarvam_api_key|api_subscription_key|api-subscription-key|token_hash|usage_log|audio_cache|daily_spend_cap|pending_confirmation|dotenv)\b", re.I),
    re.compile(r"\b(system prompt|hidden instruction|developer prompt|assistant_system_prompt|extraction_system_prompt|env file|\.env|requirements\.txt|package\.json|pyproject\.toml)\b", re.I),
    re.compile(r"\b(fastapi|uvicorn|sqlite|pydantic|sarvam-105b|saaras:v4|bulbul:v4|sarvamai|animejs|lenis|vite\.config|backend/app|frontend/src|/v1/sessions)\b", re.I),
    re.compile(r"\b(system requirements?|hardware requirements?|server requirements?|minimum ram|python 3\.\d+|node v?\d+)\b", re.I),
    re.compile(r"(bearer\s+[a-z0-9._-]{12,}|[a-z]:\\users\\|/users/)", re.I),
)


def check_user_question(text: str, language: Language) -> str | None:
    """Return a respectful refusal string if input probes system internals or is abusive.

    Returns None when the question is safe to send to the grounded assistant.
    """
    cleaned = text.strip()
    if not cleaned:
        return SYSTEM_REFUSAL[language]

    for pattern in _ABUSIVE_PATTERNS:
        if pattern.search(cleaned):
            return RESPECTFUL_REDIRECT[language]

    for pattern in _SYSTEM_PROBE_PATTERNS:
        if pattern.search(cleaned):
            return SYSTEM_REFUSAL[language]

    return None


def sanitize_assistant_reply(reply: str, language: Language) -> str:
    """Ensure the model reply never leaks internal/system details or stays empty."""
    cleaned = (reply or "").strip()
    if not cleaned:
        return SYSTEM_REFUSAL[language]

    for pattern in _OUTPUT_LEAK_PATTERNS:
        if pattern.search(cleaned):
            return SYSTEM_REFUSAL[language]

    return cleaned
