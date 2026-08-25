from types import SimpleNamespace

from backend.app.contracts import AssistantDraft, DraftSource, open_json_ui, ui_component
from backend.app.source_policy import approved_domain, normalize_url, retrieved_sources, validate_draft


def raw_response(url: str, title: str = "Official page"):
    return SimpleNamespace(output=[{"type": "message", "content": [{"type": "output_text", "annotations": [{"type": "url_citation", "url": url, "title": title}]}]}])


def result_ui(*children):
    return open_json_ui(ui_component("container", children=list(children)))


def test_official_domain_policy_blocks_lookalikes():
    assert approved_domain("https://scholarships.gov.in/Students")
    assert approved_domain("https://example.ac.in/notices")
    assert not approved_domain("https://scholarships.gov.in.evil.example/path")
    assert not approved_domain("http://scholarships.gov.in/Students")


def test_url_normalization_removes_tracking_and_fragments():
    value = normalize_url("https://Scholarships.Gov.In/Students/?utm_source=x&b=2&a=1#top")
    assert value == "https://scholarships.gov.in/Students?a=1&b=2"


def test_retrieved_registry_uses_raw_search_output():
    registry = retrieved_sources([raw_response("https://scholarships.gov.in/Students", "NSP Students")])
    assert registry["https://scholarships.gov.in/Students"].title == "NSP Students"


def test_fabricated_source_cannot_render():
    draft = AssistantDraft(
        status="answered",
        answer="This is a possible match. [S1]",
        ui=result_ui(ui_component("steps", title="Possible match", items=[{"title": "Check this match. [S1]"}])),
        sources=[DraftSource(source_id="S1", title="Fake", url="https://scholarships.gov.in/fabricated")],
    )
    turn = validate_draft(draft, [raw_response("https://scholarships.gov.in/Students")], "en")
    assert turn.status == "no_source"
    assert turn.sources == []
    assert turn.ui.type == "open-json-ui"


def test_answer_keeps_only_exact_retrieved_approved_source():
    url = "https://scholarships.gov.in/Students"
    draft = AssistantDraft(
        status="answered",
        answer="Check the official student service.",
        ui=result_ui(
            ui_component("steps", title="Next step", items=[{"title": "Check the official student service. [S1]"}]),
            ui_component("source-button", source_id="S1", label="Verify officially"),
        ),
        sources=[DraftSource(source_id="S1", title="Model title", url=url)],
    )
    turn = validate_draft(draft, [raw_response(url, "NSP student services")], "en")
    assert turn.status == "answered"
    assert turn.sources[0].title == "NSP student services"
    assert turn.ui.spec.components


def test_invalid_ui_source_reference_is_removed():
    url = "https://scholarships.gov.in/Students"
    draft = AssistantDraft(
        status="answered",
        answer="Verified.",
        ui=result_ui(
            ui_component("steps", title="Next step", items=[{"title": "Use the official page. [S1]"}]),
            ui_component("source-button", source_id="S2", label="Bad action"),
        ),
        sources=[DraftSource(source_id="S1", title="NSP", url=url)],
    )
    turn = validate_draft(draft, [raw_response(url)], "en")
    assert turn.status == "answered"
    root = turn.ui.spec.components[0]
    assert all(child.type != "source-button" for child in root.children or [])


def test_invalid_card_source_reference_cannot_become_a_link():
    url = "https://scholarships.gov.in/Students"
    draft = AssistantDraft(
        status="answered",
        answer="Verified. [S1]",
        ui=open_json_ui(ui_component("card", title="Official resource", content="Use the verified page. [S1]", source_id="S2")),
        sources=[DraftSource(source_id="S1", title="NSP", url=url)],
    )
    turn = validate_draft(draft, [raw_response(url)], "en")
    assert turn.status == "answered"
    assert turn.ui.spec.components[0].properties.source_id is None


def test_answered_turn_accepts_validated_sources_without_inline_markers():
    url = "https://scholarships.gov.in/Students"
    draft = AssistantDraft(
        status="answered",
        answer="Possible match. [S1]",
        ui=result_ui(ui_component("government-task-route", title="Next step", items=[{"title": "Check the possible match."}])),
        sources=[DraftSource(source_id="S1", title="NSP", url=url)],
    )

    turn = validate_draft(draft, [raw_response(url)], "en")

    assert turn.status == "answered"
    assert turn.ui.type == "open-json-ui"
    assert turn.sources[0].url == url
