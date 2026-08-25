# Competition submission kit

## Summary (under 250 words)

Disha is an independent, unofficial student public-service assistant for India. The MVP focuses on a high-friction wedge: helping Class 11 through undergraduate students discover possible scholarships and prepare the right next steps without surrendering sensitive identifiers.

A student can ask in English, Hindi, Hinglish, Bengali, Tamil, or Telugu. If essential context is missing, Disha asks one short question card with no more than five non-identifying fields. It then searches current approved official domains, explains possible matches rather than promising eligibility, identifies what still needs confirmation, presents document and deadline readiness, and links directly to the official service.

Trust is enforced in the backend, not left to the prompt. Aadhaar, PAN, OTR/application IDs, passwords, OTPs, phone numbers, and bank details are rejected before the model. OpenAI moderation runs before one focused StudentAssistant agent. The agent uses hosted web search and typed Structured Outputs; the server rebuilds a source registry from raw search results and removes any citation or action that does not match a retrieved approved URL. Unverified answers fail closed.

The React interface consumes the documented Open-JSON-UI envelope. The agent can freely compose rich task interfaces or invent semantic component names; bounded properties and a safe generic renderer preserve that freedom without executing model-authored code or URLs. FastAPI streams progress and validated turns, stores no profile or server session, logs no conversation content, and serves the production frontend from one deployment. All demo personas and evaluation inputs are synthetic.

## Two-minute video script

**0:00–0:08 — Problem.** “Students do not need another scheme list. They need to understand what may fit, what is missing, and exactly what to do next.”

**0:08–0:48 — Journey.** Use a synthetic first-year student. Ask the scholarship prompt. Complete the short clarification card. Show possible matches, unresolved checks, documents, next steps, visible citations, and the official handoff.

**0:48–0:58 — Language and mobile.** Switch to Hindi or Hinglish. Show the same compact interface at mobile width and point out the translation-authority notice.

**0:58–1:14 — Privacy.** Paste a synthetic Aadhaar-shaped number. Show that Disha refuses before any AI call. Briefly show the under-18 disclosure and no-profile promise.

**1:14–1:35 — Evidence design.** Show the source-policy code and explain: hosted search is limited to versioned official domains; citations must match raw retrieved URLs; fabricated links cannot render; missing evidence becomes `no_source`.

**1:35–1:48 — Generative UI.** Show the Open-JSON-UI envelope, free component composition, safe generic fallback, and Pydantic/Zod validation. Emphasize that the model cannot execute scripts, event handlers, raw CSS, or arbitrary URLs.

**1:48–1:57 — Codex.** Show tests and the implementation history: Codex built the app, safety pipeline, renderer, multilingual fixtures, mobile E2E tests, and deployment configuration.

**1:57–2:00 — Close.** “Disha: a safer route from a student’s question to the right official next step.”

## Disclosure and limitations

- Independent prototype; not affiliated with or endorsed by any government body.
- All personas, identifiers, responses shown in fixtures, and application states are synthetic.
- No application submission, private status lookup, document upload, OCR, notification, saved profile, or government-account automation.
- Possible matches are not eligibility decisions. The cited official service controls.
- Bengali, Tamil, and Telugu are beta translations pending native-speaker review.
- In-memory abuse limits are prototype-only.
