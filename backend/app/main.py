from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import secrets
import time
from collections import defaultdict, deque
from collections.abc import AsyncIterator
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse, StreamingResponse

from .agent import MissingApiKey, REFUSAL_MESSAGES, moderate, run_student_agent
from .contracts import AssistantTurn, ChatRequest, Locale, open_json_ui, ui_component
from .safety import crisis_turn, find_sensitive_kind, is_crisis, sensitive_turn
from .source_policy import validate_draft

logging.basicConfig(level=logging.INFO, format="%(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("openai").setLevel(logging.WARNING)
logger = logging.getLogger("disha")
app = FastAPI(title="Disha", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(GZipMiddleware, minimum_size=500, compresslevel=5)

_RATE_WINDOW_SECONDS = 60
_RATE_REQUESTS = 12
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_rate_salt = secrets.token_bytes(32)

PHASES: dict[Locale, tuple[str, str, str]] = {
    "en": ("Reviewing your question.", "Checking official sources.", "Validating citations."),
    "hi": ("आपका सवाल देखा जा रहा है।", "आधिकारिक स्रोत जाँचे जा रहे हैं।", "स्रोतों की पुष्टि की जा रही है।"),
    "hi-Latn": ("Aapka sawaal review ho raha hai.", "Official sources check ho rahe hain.", "Citations validate ho rahe hain."),
    "bn": ("আপনার প্রশ্ন পর্যালোচনা করা হচ্ছে।", "সরকারি উৎস যাচাই করা হচ্ছে।", "উদ্ধৃতি যাচাই করা হচ্ছে।"),
    "ta": ("உங்கள் கேள்வி பரிசீலிக்கப்படுகிறது.", "அதிகாரப்பூர்வ ஆதாரங்கள் சரிபார்க்கப்படுகின்றன.", "மேற்கோள்கள் சரிபார்க்கப்படுகின்றன."),
    "te": ("మీ ప్రశ్నను పరిశీలిస్తున్నాము.", "అధికారిక మూలాలను తనిఖీ చేస్తున్నాము.", "ఉదాహరణ మూలాలను ధృవీకరిస్తున్నాము."),
}

ERRORS: dict[Locale, dict[str, str]] = {
    "en": {"generic": "Disha could not complete that check. Please try again.", "timeout": "The official-source check took longer than expected. Please try again.", "rate": "Too many requests. Please wait a minute and try again.", "config": "Live source checking is not configured yet. Add the server API key and try again."},
    "hi": {"generic": "दिशा यह जाँच पूरी नहीं कर सकी। कृपया फिर कोशिश करें।", "timeout": "आधिकारिक स्रोतों की जाँच में अपेक्षा से अधिक समय लगा। कृपया फिर कोशिश करें।", "rate": "बहुत अधिक अनुरोध हुए हैं। एक मिनट रुककर फिर कोशिश करें।", "config": "लाइव स्रोत जाँच अभी कॉन्फ़िगर नहीं है। सर्वर API key जोड़कर फिर कोशिश करें।"},
    "hi-Latn": {"generic": "Disha check complete nahi kar saki. Dobara try karein.", "timeout": "Official sources check karne mein expected se zyada samay laga. Dobara try karein.", "rate": "Bahut zyada requests hain. Ek minute baad dobara try karein.", "config": "Live source checking abhi configure nahi hai. Server API key add karke dobara try karein."},
    "bn": {"generic": "দিশা যাচাইটি সম্পূর্ণ করতে পারেনি। আবার চেষ্টা করুন।", "timeout": "সরকারি উৎস যাচাই করতে প্রত্যাশার চেয়ে বেশি সময় লেগেছে। আবার চেষ্টা করুন।", "rate": "অনেক অনুরোধ হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।", "config": "লাইভ উৎস যাচাই এখনো কনফিগার করা হয়নি। সার্ভার API key যোগ করে আবার চেষ্টা করুন।"},
    "ta": {"generic": "திஷாவால் சரிபார்ப்பை முடிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.", "timeout": "அதிகாரப்பூர்வ ஆதாரங்களைச் சரிபார்க்க எதிர்பார்த்ததைவிட அதிக நேரம் ஆனது. மீண்டும் முயற்சிக்கவும்.", "rate": "அதிக கோரிக்கைகள் வந்துள்ளன. ஒரு நிமிடம் காத்திருந்து மீண்டும் முயற்சிக்கவும்.", "config": "நேரடி ஆதாரச் சரிபார்ப்பு இன்னும் அமைக்கப்படவில்லை. சேவையக API key-ஐச் சேர்த்து மீண்டும் முயற்சிக்கவும்."},
    "te": {"generic": "దిశ ఈ తనిఖీని పూర్తి చేయలేకపోయింది. మళ్లీ ప్రయత్నించండి.", "timeout": "అధికారిక మూలాల తనిఖీకి ఊహించిన దానికంటే ఎక్కువ సమయం పట్టింది. మళ్లీ ప్రయత్నించండి.", "rate": "చాలా అభ్యర్థనలు వచ్చాయి. ఒక నిమిషం ఆగి మళ్లీ ప్రయత్నించండి.", "config": "ప్రత్యక్ష మూల తనిఖీ ఇంకా కాన్ఫిగర్ కాలేదు. సర్వర్ API key జోడించి మళ్లీ ప్రయత్నించండి."},
}


def _sse(event: str, value: object) -> str:
    return f"event: {event}\ndata: {json.dumps(value, ensure_ascii=False, separators=(',', ':'))}\n\n"


def _client_key(request: Request) -> str:
    address = request.client.host if request.client else "unknown"
    return hashlib.blake2b(address.encode(), key=_rate_salt, digest_size=16).hexdigest()


def _rate_limited(request: Request) -> bool:
    now = time.monotonic()
    bucket = _rate_buckets[_client_key(request)]
    while bucket and now - bucket[0] > _RATE_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= _RATE_REQUESTS:
        return True
    bucket.append(now)
    return False


@app.middleware("http")
async def security_headers(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit() and int(content_length) > 32_768:
        return JSONResponse({"detail": "Request too large"}, status_code=413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    return response


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.post("/api/chat/stream")
async def chat_stream(payload: ChatRequest, request: Request):
    request_id = secrets.token_hex(6)
    started = time.monotonic()

    async def stream() -> AsyncIterator[str]:
        outcome = "error"
        try:
            if _rate_limited(request):
                outcome = "rate_limited"
                yield _sse("error", {"message": ERRORS[payload.locale]["rate"]})
                return

            yield _sse("phase", {"label": PHASES[payload.locale][0]})
            latest_user = next((message.content for message in reversed(payload.messages) if message.role == "user"), "")
            all_text = "\n".join(message.content for message in payload.messages)
            if payload.form_values:
                all_text += "\n" + " ".join(str(value) for value in payload.form_values.values())

            if is_crisis(latest_user):
                turn = crisis_turn(payload.locale)
                outcome = turn.status
                yield _sse("turn", turn.model_dump(mode="json"))
                return

            if find_sensitive_kind(all_text):
                turn = sensitive_turn(payload.locale)
                outcome = turn.status
                yield _sse("turn", turn.model_dump(mode="json"))
                return

            async with asyncio.timeout(45):
                if await moderate(payload):
                    answer = REFUSAL_MESSAGES[payload.locale]
                    turn = AssistantTurn(
                        status="refused",
                        answer=answer,
                        ui=open_json_ui(ui_component("callout", content=answer, tone="warning")),
                        sources=[],
                        notices=["The request was not sent to the student-information agent."],
                    )
                    outcome = turn.status
                    yield _sse("turn", turn.model_dump(mode="json"))
                    return

                yield _sse("phase", {"label": PHASES[payload.locale][1]})
                result = await run_student_agent(payload)
            yield _sse("phase", {"label": PHASES[payload.locale][2]})
            turn = validate_draft(result.draft, result.raw_responses, payload.locale)
            outcome = turn.status
            yield _sse("turn", turn.model_dump(mode="json"))
        except MissingApiKey:
            outcome = "not_configured"
            yield _sse("error", {"message": ERRORS[payload.locale]["config"]})
        except TimeoutError:
            outcome = "timeout"
            logger.warning(json.dumps({"event": "chat_timeout", "request_id": request_id}))
            yield _sse("error", {"message": ERRORS[payload.locale]["timeout"]})
        except Exception:
            logger.error(json.dumps({"event": "chat_failure", "request_id": request_id}))
            yield _sse("error", {"message": ERRORS[payload.locale]["generic"]})
        finally:
            logger.info(json.dumps({"event": "chat_complete", "request_id": request_id, "outcome": outcome, "duration_ms": round((time.monotonic() - started) * 1000)}))

    return StreamingResponse(stream(), media_type="text/event-stream", headers={"Cache-Control": "no-cache, no-store", "X-Accel-Buffering": "no"})


_FRONTEND = Path(__file__).parents[2] / "frontend" / "out"
if _FRONTEND.exists():
    app.frontend("/", directory=str(_FRONTEND))
