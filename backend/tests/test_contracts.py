import pytest
from pydantic import ValidationError

from backend.app.contracts import AssistantDraft, ChatRequest, OpenJsonUiComponent, open_json_ui, ui_component


def test_question_form_has_at_most_five_fields():
    fields = [{"id": f"field_{index}", "label": "Question", "type": "text", "required": False, "placeholder": None, "options": None} for index in range(6)]
    with pytest.raises(ValidationError):
        ui_component("question-form", fields=fields)


def test_form_values_are_constrained_primitives():
    with pytest.raises(ValidationError):
        ChatRequest(session_id="synthetic-01", locale="en", messages=[{"role": "user", "content": "Hello"}], form_values={f"f{i}": i for i in range(6)})


def test_model_draft_requires_open_json_ui():
    with pytest.raises(ValidationError):
        AssistantDraft(status="answered", answer="Possible match.", sources=[], notices=[])


def test_clarification_requires_a_question_form_but_allows_composition():
    with pytest.raises(ValidationError):
        AssistantDraft(status="clarify", answer="One detail needed.", ui=open_json_ui(ui_component("callout", content="Choose one.")), sources=[], notices=[])

    draft = AssistantDraft(
        status="clarify",
        answer="One detail needed.",
        ui=open_json_ui(ui_component("card", children=[ui_component("question-form", fields=[{"id": "state", "label": "State", "type": "text", "required": True}])])),
        sources=[],
        notices=[],
    )
    assert draft.ui.type == "open-json-ui"
    assert draft.ui.spec.version == "1.0"


def test_answered_turn_accepts_a_novel_semantic_component():
    draft = AssistantDraft(
        status="answered",
        answer="Ready.",
        ui=open_json_ui(ui_component("government-task-navigator", title="Your route", content="Start here.")),
        sources=[],
        notices=[],
    )
    assert draft.ui.spec.components[0].type == "government-task-navigator"


def test_raw_css_and_event_handlers_are_rejected():
    with pytest.raises(ValidationError):
        OpenJsonUiComponent.model_validate({"type": "card", "properties": {"content": "Safe", "onClick": "steal()"}, "style": {"css": "position:fixed"}})


def test_source_links_require_a_registry_reference():
    with pytest.raises(ValidationError):
        ui_component("source-link", label="Open official page")
