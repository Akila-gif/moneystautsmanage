import re

# Zero-PII Scrubber: Strips emails, Sri Lankan NICs, phone numbers, card/account digits, and OTP codes
# before any prompt or snippet is logged or sent to an external LLM API.

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_SL_NIC_OLD_RE = re.compile(r"\b\d{9}[vVxX]\b")
_SL_NIC_NEW_RE = re.compile(r"\b(?:19|20)\d{10}\b")
_CARD_RE = re.compile(r"\b(?:\d[ -]*?){13,19}\b")
_PHONE_RE = re.compile(r"(?:\+94|0)\s*7\d[\s-]?\d{3}[\s-]?\d{4}\b")
_OTP_RE = re.compile(r"(?i)\b(otp|code|passcode|pin)\s*(?:is|:)?\s*\d{4,8}\b")
_ACCT_RE = re.compile(r"(?i)\b(a/c|acct|account)\s*(?:no\.?|#|:)?\s*[\d*xX-]{4,18}\b")


def scrub_pii(text: str) -> str:
    if not text:
        return ""
    cleaned = _EMAIL_RE.sub("[REDACTED_EMAIL]", text)
    cleaned = _SL_NIC_OLD_RE.sub("[REDACTED_NIC]", cleaned)
    cleaned = _SL_NIC_NEW_RE.sub("[REDACTED_NIC]", cleaned)
    cleaned = _PHONE_RE.sub("[REDACTED_PHONE]", cleaned)
    cleaned = _OTP_RE.sub(r"\1 [REDACTED_OTP]", cleaned)
    cleaned = _ACCT_RE.sub(r"\1 [REDACTED_ACCOUNT]", cleaned)
    cleaned = _CARD_RE.sub("[REDACTED_CARD]", cleaned)
    return cleaned
