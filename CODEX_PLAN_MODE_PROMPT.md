# Codex Plan Mode Instructions — General Student Assistant

Use the instructions below as the complete prompt for Codex in Plan Mode.

---

## Your task

Research, plan, and then build a minimal, production-usable **General Student Assistant for students in India**.

The product should let a student ask a plain-language question and receive a clear, current, trustworthy answer. Depending on the question, the answer may be ordinary text or a small generated interface that makes the information easier to understand—for example, steps, options, comparisons, timelines, warnings, or useful official links.

Start with a deliberately small and coherent MVP. Do not attempt to solve every student or government-service problem.

## Required process

Work in distinct phases:

1. **Research**
   - Read the competition brief, FAQ, rules, judging criteria, submission requirements, and linked scholarship/NSP problem material at [Build What Moves India](https://buildwhatmovesindia.com/).
   - Research real student questions, existing official services, and reliable public sources relevant to the problem.
   - Check the latest official documentation for every required technology before selecting architecture or APIs.
   - Identify what already exists and define a credible, competition-relevant product wedge.
   - Record sources and distinguish verified facts from assumptions.

2. **Plan**
   - Write the PRD yourself from the research. Include the chosen MVP scope, user journeys, non-goals, safety boundaries, source policy, architecture, evaluation plan, deployment plan, competition compliance, and definition of done.
   - Decide the smallest set of features that produces a convincing end-to-end experience for a real student.
   - Convert the PRD into an implementation plan with milestones and acceptance tests.
   - Stop after presenting the research summary, PRD, and implementation plan. Ask for approval before beginning implementation.

3. **Build after approval**
   - Implement the approved plan end to end.
   - Test with unfamiliar, realistic student questions rather than only scripted demo prompts.
   - Verify factual grounding, citations, responsive behavior, error states, privacy protections, and deployment readiness.
   - Deploy the working application and prepare the competition submission assets required by the official rules.

## Fixed product direction

- Audience: students in India.
- Experience: a minimal, mobile-first question-and-answer interface.
- Purpose: make useful public student information easier to discover and understand.
- The assistant should research the public web when current or specific information is needed and cite the sources used.
- Prefer primary and official sources. Clearly communicate uncertainty, conflicting information, or missing evidence.
- Use text by default. Generate UI only when it materially improves comprehension or actionability.
- The application must work for real public-information questions, not merely replay hardcoded demo data.
- Keep the first version narrow, safe, fast, and easy to demonstrate.

## Required technologies

Use these technologies unless current official documentation proves that a named component has been replaced or cannot satisfy the competition rules:

- OpenAI API
- OpenAI Python SDK
- OpenAI Agents SDK for Python
- OpenAI Responses API
- OpenAI hosted web search
- OpenAI Structured Outputs where structured model output is appropriate
- Open-JSON-UI for generative UI
- FastAPI and Pydantic for the backend
- React and TypeScript for the frontend
- FastAPI Cloud for deployment
- Codex as a meaningful part of research, planning, implementation, testing, and iteration

Use a newly rotated API key only through an environment secret named `OPENAI_API_KEY`. Never place secrets in source code, client code, prompts, logs, fixtures, documentation, or commits.

## Important design freedom

Do **not** treat this prompt as an architecture specification.

Research and determine the following during planning instead of assuming them now:

- agent count, responsibilities, tools, handoffs, and orchestration;
- data models, Pydantic models, JSON schemas, and API contracts;
- Open-JSON-UI component catalog and rendering contract;
- answer formats and when each format is appropriate;
- official-source allowlists, search policies, citation validation, and fallback behavior;
- application routes, project structure, storage needs, session strategy, and caching;
- model selection and model parameters;
- frontend layout, visual system, accessibility behavior, and interaction states;
- evaluation categories, datasets, metrics, thresholds, and test fixtures.

Do not hardcode scholarship names, deadlines, eligibility rules, answers, generated UI payloads, citations, or demo responses into application logic. Normal software constants are allowed when they represent validated configuration, safety policy, protocol contracts, or UI design tokens—not factual answers that should come from current evidence.

Prefer the simplest architecture that satisfies the researched requirements. Do not introduce multiple agents, a database, authentication, document upload, OCR, portal automation, or other infrastructure unless the PRD establishes a real MVP need.

## Safety and competition boundaries

- Follow every restriction in the current competition brief and FAQ.
- Do not connect to or operate live government accounts or private government systems unless the rules explicitly permit it.
- Do not request, retain, or process passwords, OTPs, Aadhaar numbers, application IDs, bank details, or other sensitive personal data for the MVP.
- Do not impersonate the Government of India or use official branding in a misleading way.
- Do not promise eligibility, selection, approval, payment, or legal certainty.
- Use mock or synthetic data wherever the competition requires it.
- Clearly label the product as an independent assistant and direct users to official services for authoritative action.
- When adequate evidence cannot be found, say so and provide a safe official next step instead of guessing.

## Product-quality expectations

- The UI should be calm, minimal, responsive, accessible, and usable on a phone.
- A new user should understand what to ask without onboarding documentation.
- Every visible control must work; remove unfinished or decorative features.
- Preserve citations in both text and generated UI.
- Handle loading, empty, refusal, no-source, conflicting-source, tool-failure, invalid-output, and network-error states.
- Validate all model-generated UI before rendering and provide a safe text fallback.
- Keep the server authoritative for OpenAI calls, tools, guardrails, and secrets.
- Add automated tests and a compact evaluation set derived from research.
- Optimize for a strong real-user experience and an honest two-minute competition demo.

## Expected Plan Mode deliverables

Before writing product code, produce:

1. A concise research report with citations.
2. A short explanation of the selected MVP wedge and why it can win.
3. A complete but lean PRD.
4. A proposed architecture based on current official documentation.
5. A phased implementation plan with acceptance criteria.
6. A risk and competition-compliance checklist.
7. A testing and evaluation plan.
8. A short list of decisions that require my approval.

Do not ask me to define schemas, response formats, component lists, agent topology, or other technical internals before doing the research. Make evidence-backed recommendations, explain important tradeoffs briefly, and ask only about choices that materially change product scope, cost, safety, or competition eligibility.
