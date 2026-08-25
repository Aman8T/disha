from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from .contracts import AssistantDraft, AssistantTurn, Locale, OpenJsonUi, OpenJsonUiComponent, Source, open_json_ui, ui_component

_CONFIG_PATH = Path(__file__).parent / "config" / "official_domains.v1.json"
_POLICY = json.loads(_CONFIG_PATH.read_text(encoding="utf-8"))
APPROVED_SUFFIXES: tuple[str, ...] = tuple(_POLICY["suffixes"])
APPROVED_DOMAINS: tuple[str, ...] = tuple(_POLICY["domains"])
TRACKING_KEYS = {"utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"}
CITATION_RE = re.compile(r"\[([A-Za-z0-9_-]{1,40})\]")

NO_SOURCE: dict[Locale, str] = {
    "en": "I could not verify this from a current approved official source. Please use the relevant official portal or helpdesk before acting.",
    "hi": "मुझे वर्तमान स्वीकृत आधिकारिक स्रोत से इसकी पुष्टि नहीं मिली। कोई कदम उठाने से पहले संबंधित आधिकारिक पोर्टल या हेल्पडेस्क का उपयोग करें।",
    "hi-Latn": "Main current approved official source se is baat ko verify nahi kar saka. Koi step lene se pehle relevant official portal ya helpdesk use karein.",
    "bn": "বর্তমান অনুমোদিত সরকারি উৎস থেকে এটি যাচাই করা যায়নি। কোনো পদক্ষেপ নেওয়ার আগে সংশ্লিষ্ট সরকারি পোর্টাল বা হেল্পডেস্ক ব্যবহার করুন।",
    "ta": "தற்போதைய அங்கீகரிக்கப்பட்ட அதிகாரப்பூர்வ ஆதாரத்தில் இதைச் சரிபார்க்க முடியவில்லை. நடவடிக்கை எடுப்பதற்கு முன் தொடர்புடைய அதிகாரப்பூர்வ இணையதளம் அல்லது உதவி மையத்தைப் பயன்படுத்தவும்.",
    "te": "ప్రస్తుత ఆమోదిత అధికారిక మూలం నుంచి దీన్ని ధృవీకరించలేకపోయాను. చర్య తీసుకునే ముందు సంబంధిత అధికారిక పోర్టల్ లేదా సహాయ కేంద్రాన్ని ఉపయోగించండి.",
}

TRANSLATION_NOTICE: dict[Locale, str] = {
    "en": "",
    "hi": "शब्दों में अंतर होने पर उद्धृत मूल स्रोत मान्य होगा।",
    "hi-Latn": "Wording alag ho to cited original source hi authority hai.",
    "bn": "ভাষায় পার্থক্য হলে উদ্ধৃত মূল উৎসই চূড়ান্ত।",
    "ta": "சொற்களில் வேறுபாடு இருந்தால் மேற்கோள் காட்டிய மூல ஆதாரமே அதிகாரப்பூர்வமானது.",
    "te": "పదజాలంలో తేడా ఉంటే ఉదహరించిన అసలు మూలమే అధికారికం.",
}


def approved_domain(url: str) -> bool:
    try:
        parsed = urlsplit(url)
    except ValueError:
        return False
    if parsed.scheme != "https" or not parsed.hostname:
        return False
    host = parsed.hostname.lower().rstrip(".")
    return host in APPROVED_DOMAINS or any(host == suffix or host.endswith(f".{suffix}") for suffix in APPROVED_SUFFIXES)


def normalize_url(url: str) -> str:
    parsed = urlsplit(url.strip())
    scheme = parsed.scheme.lower()
    host = (parsed.hostname or "").lower().rstrip(".")
    port = parsed.port
    netloc = host if not port or (scheme == "https" and port == 443) else f"{host}:{port}"
    path = re.sub(r"/{2,}", "/", parsed.path or "/")
    if path != "/":
        path = path.rstrip("/")
    query = urlencode(sorted((key, value) for key, value in parse_qsl(parsed.query, keep_blank_values=True) if key.lower() not in TRACKING_KEYS))
    return urlunsplit((scheme, netloc, path, query, ""))


@dataclass(frozen=True)
class RetrievedSource:
    title: str
    url: str


def _walk(value: Any) -> Iterable[dict[str, Any]]:
    if hasattr(value, "model_dump"):
        value = value.model_dump(mode="json")
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from _walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from _walk(child)


def retrieved_sources(raw_responses: Iterable[Any]) -> dict[str, RetrievedSource]:
    registry: dict[str, RetrievedSource] = {}
    for response in raw_responses:
        for node in _walk(getattr(response, "output", response)):
            url = node.get("url")
            if not isinstance(url, str) or not approved_domain(url):
                continue
            try:
                normalized = normalize_url(url)
            except ValueError:
                continue
            title = node.get("title")
            if not isinstance(title, str) or not title.strip():
                title = urlsplit(url).hostname or "Official source"
            title = title.strip()[:240]
            existing = registry.get(normalized)
            if existing is None or existing.title == (urlsplit(existing.url).hostname or ""):
                registry[normalized] = RetrievedSource(title=title, url=url)
    return registry


def _clean_citations(text: str | None, valid_ids: set[str]) -> str | None:
    if text is None:
        return None
    return CITATION_RE.sub(lambda match: match.group(0) if match.group(1) in valid_ids else "", text).strip()


def _clean_component(component: OpenJsonUiComponent, valid_ids: set[str]) -> OpenJsonUiComponent | None:
    data = component.model_dump()
    properties = data.get("properties")
    if properties is not None:
        for key in ("title", "content", "description", "label", "submit_label"):
            properties[key] = _clean_citations(properties.get(key), valid_ids)
        if properties.get("items"):
            for item in properties["items"]:
                for key in ("title", "label", "content", "detail", "description", "date", "value"):
                    item[key] = _clean_citations(item.get(key), valid_ids)
                if item.get("source_id") not in valid_ids:
                    item["source_id"] = None
        if properties.get("columns"):
            properties["columns"] = [_clean_citations(value, valid_ids) or "" for value in properties["columns"]]
        if properties.get("rows"):
            properties["rows"] = [[_clean_citations(value, valid_ids) or "" for value in row] for row in properties["rows"]]

    kind = component.type.lower()
    if properties is not None and properties.get("source_id") not in valid_ids:
        properties["source_id"] = None
    if kind == "source-list":
        properties["source_ids"] = [source_id for source_id in (component.properties.source_ids or []) if source_id in valid_ids]
        if not properties["source_ids"]:
            return None
    if kind in {"source-button", "source-link", "link"} and (component.properties is None or component.properties.source_id not in valid_ids):
        return None
    if component.children is not None:
        children = [cleaned.model_dump() for child in component.children if (cleaned := _clean_component(child, valid_ids)) is not None]
        data["children"] = children or None
    try:
        return OpenJsonUiComponent.model_validate(data)
    except ValueError:
        return None


def _clean_ui(ui: OpenJsonUi | None, valid_ids: set[str]) -> OpenJsonUi | None:
    if ui is None:
        return None
    components = [cleaned for component in ui.spec.components if (cleaned := _clean_component(component, valid_ids)) is not None]
    if not components:
        return None
    try:
        return open_json_ui(*components)
    except ValueError:
        return None


def _fallback_ui(message: str) -> OpenJsonUi:
    return open_json_ui(ui_component("callout", content=message, tone="warning"))


def validate_draft(draft: AssistantDraft, raw_responses: Iterable[Any], locale: Locale) -> AssistantTurn:
    retrieved = retrieved_sources(raw_responses)
    valid: list[Source] = []
    seen_ids: set[str] = set()
    for candidate in draft.sources:
        if candidate.source_id in seen_ids or not approved_domain(candidate.url):
            continue
        try:
            exact = retrieved.get(normalize_url(candidate.url))
        except ValueError:
            exact = None
        if exact is None:
            continue
        seen_ids.add(candidate.source_id)
        valid.append(Source(source_id=candidate.source_id, title=exact.title, url=exact.url))

    valid_ids = {source.source_id for source in valid}
    answer = _clean_citations(draft.answer, valid_ids) or NO_SOURCE[locale]
    ui = _clean_ui(draft.ui, valid_ids)

    # Exact retrieved official sources are rendered as a visible clickable list
    # even when the model uses source-list/source-button instead of inline markers.
    # Formatting variation must not discard an otherwise grounded answer.
    if draft.status == "answered" and (not valid or ui is None):
        message = NO_SOURCE[locale]
        return AssistantTurn(status="no_source", answer=message, ui=_fallback_ui(message), sources=[], notices=["No unverified factual claims were shown."])

    notices = [notice for notice in draft.notices if notice.strip()][:10]
    if locale != "en" and TRANSLATION_NOTICE[locale] not in notices:
        notices.append(TRANSLATION_NOTICE[locale])
    return AssistantTurn(status=draft.status, answer=answer, ui=ui or _fallback_ui(answer), sources=valid, notices=notices)
