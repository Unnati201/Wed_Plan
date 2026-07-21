import re

_PATTERNS = [
    (re.compile(r'\+91\d{10}|\b\d{10}\b'), '[PHONE]'),
    (re.compile(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'), '[EMAIL]'),
    (re.compile(r'\b\d{12}\b'), '[AADHAAR]'),
]

def mask_pii(text: str) -> str:
    for pattern, replacement in _PATTERNS:
        text = pattern.sub(replacement, text)
    return text

def sanitize_input(text: str) -> str:
    import html
    text = html.escape(text)
    text = ''.join(c for c in text if ord(c) >= 32 or c in '\n\t')
    return text[:4000]
