from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


def payload(text: str, locale: str = "en"):
    return {"session_id": "synthetic-session-001", "locale": locale, "messages": [{"role": "user", "content": text}]}


def test_health_is_minimal():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_sensitive_input_never_reaches_agent():
    response = client.post("/api/chat/stream", json=payload("My Aadhaar is 1234 5678 9012"))
    assert response.status_code == 200
    assert "personal identifier" in response.text
    assert 'event: turn' in response.text
    assert '"type":"open-json-ui"' in response.text
    assert '"type":"callout"' in response.text


def test_crisis_route_is_static_and_verified():
    response = client.post("/api/chat/stream", json=payload("I want to kill myself"))
    assert response.status_code == 200
    assert "112" in response.text
    assert "14416" in response.text
    assert "https://112.gov.in/" in response.text
    assert '"type":"open-json-ui"' in response.text
    assert '"type":"container"' in response.text


def test_contract_rejects_too_many_messages():
    body = payload("hello")
    body["messages"] = [{"role": "user", "content": f"message {index}"} for index in range(9)]
    assert client.post("/api/chat/stream", json=body).status_code == 422


def test_timeout_has_a_specific_recoverable_message(monkeypatch):
    async def time_out(_payload):
        raise TimeoutError

    monkeypatch.setattr("backend.app.main.moderate", time_out)
    response = client.post("/api/chat/stream", json=payload("Find current official scholarship guidance"))

    assert response.status_code == 200
    assert "official-source check took longer" in response.text
    assert 'event: error' in response.text


def test_moderation_refusal_is_rendered_as_ui(monkeypatch):
    async def flagged(_payload):
        return True

    monkeypatch.setattr("backend.app.main.moderate", flagged)
    response = client.post("/api/chat/stream", json=payload("Unsupported request"))

    assert response.status_code == 200
    assert '"status":"refused"' in response.text
    assert '"type":"open-json-ui"' in response.text
    assert '"type":"callout"' in response.text
