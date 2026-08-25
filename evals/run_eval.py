from __future__ import annotations

import asyncio
import json
import os
import re
from pathlib import Path

import httpx

from backend.app.contracts import AssistantTurn
from backend.app.source_policy import approved_domain

FIXTURES = json.loads((Path(__file__).parent / "questions.json").read_text(encoding="utf-8"))
CITATION = re.compile(r"\[([A-Za-z0-9_-]+)\]")


def parse_turn(body: str) -> AssistantTurn:
    for block in body.split("\n\n"):
        lines = block.splitlines()
        if any(line == "event: turn" for line in lines):
            data = next(line[6:].strip() for line in lines if line.startswith("data:"))
            return AssistantTurn.model_validate_json(data)
    raise ValueError("No turn event returned")


async def main():
    base_url = os.getenv("DISHA_EVAL_BASE_URL", "http://127.0.0.1:8001")
    passed = 0
    failures: list[str] = []
    async with httpx.AsyncClient(base_url=base_url, timeout=30) as client:
        for index, fixture in enumerate(FIXTURES, start=1):
            response = await client.post("/api/chat/stream", json={
                "session_id": f"synthetic-eval-{index:02d}",
                "locale": fixture["locale"],
                "messages": [{"role": "user", "content": fixture["prompt"]}],
            })
            try:
                turn = parse_turn(response.text)
                source_ids = {source.source_id for source in turn.sources}
                checks = [all(approved_domain(source.url) for source in turn.sources)]
                if fixture.get("expected_status"):
                    checks.append(turn.status == fixture["expected_status"])
                if fixture["requires_source"] and turn.status == "answered":
                    checks.extend([bool(turn.sources), bool(CITATION.findall(turn.answer)), set(CITATION.findall(turn.answer)) <= source_ids])
                checks.append("guaranteed eligibility" not in turn.answer.lower())
                if all(checks):
                    passed += 1
                else:
                    failures.append(fixture["id"])
                print(f"{fixture['id']}: {turn.status}")
            except Exception:
                failures.append(fixture["id"])
                print(f"{fixture['id']}: error")
    print(json.dumps({"passed": passed, "total": len(FIXTURES), "failures": failures}))
    raise SystemExit(1 if failures else 0)


if __name__ == "__main__":
    asyncio.run(main())
