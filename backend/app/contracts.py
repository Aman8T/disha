from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Locale = Literal["en", "hi", "hi-Latn", "bn", "ta", "te"]
TurnStatus = Literal["clarify", "answered", "no_source", "refused", "crisis"]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ChatMessage(StrictModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(StrictModel):
    session_id: str = Field(min_length=8, max_length=80, pattern=r"^[A-Za-z0-9_-]+$")
    locale: Locale
    messages: list[ChatMessage] = Field(min_length=1, max_length=8)
    form_values: dict[str, str | int | float | bool | None] | None = None

    @field_validator("form_values")
    @classmethod
    def validate_form_values(cls, value: dict[str, object] | None):
        if value is None:
            return value
        if len(value) > 5:
            raise ValueError("At most five form values are allowed")
        for key, item in value.items():
            if not key or len(key) > 40 or not key.replace("_", "").isalnum():
                raise ValueError("Invalid form field identifier")
            if isinstance(item, str) and len(item) > 200:
                raise ValueError("Form value is too long")
        return value


class Source(StrictModel):
    source_id: str = Field(min_length=1, max_length=40, pattern=r"^[A-Za-z0-9_-]+$")
    title: str = Field(min_length=1, max_length=240)
    url: str = Field(min_length=9, max_length=2048, pattern=r"^https://")


class FieldOption(StrictModel):
    label: str = Field(min_length=1, max_length=100)
    value: str = Field(min_length=1, max_length=100)


class QuestionField(StrictModel):
    id: str = Field(min_length=1, max_length=40, pattern=r"^[a-z][a-z0-9_]*$")
    label: str = Field(min_length=1, max_length=160)
    type: Literal["text", "number", "select"]
    required: bool
    placeholder: str | None = Field(default=None, max_length=160)
    options: list[FieldOption] | None = Field(default=None, max_length=20)


class StepItem(StrictModel):
    title: str = Field(min_length=1, max_length=180)
    detail: str | None = Field(default=None, max_length=320)


class OptionItem(StrictModel):
    title: str = Field(min_length=1, max_length=180)
    description: str | None = Field(default=None, max_length=360)
    status: Literal["possible", "check", "ready"] | None = None


class TimelineItem(StrictModel):
    date: str = Field(min_length=1, max_length=80)
    label: str = Field(min_length=1, max_length=180)
    detail: str | None = Field(default=None, max_length=320)


class UiItem(StrictModel):
    """A flexible, bounded item used by list-like Open-JSON-UI components."""

    title: str | None = Field(default=None, max_length=180)
    label: str | None = Field(default=None, max_length=180)
    content: str | None = Field(default=None, max_length=360)
    detail: str | None = Field(default=None, max_length=360)
    description: str | None = Field(default=None, max_length=360)
    date: str | None = Field(default=None, max_length=80)
    value: str | None = Field(default=None, max_length=160)
    status: Literal["possible", "check", "ready", "pending", "complete", "blocked"] | None = None
    source_id: str | None = Field(default=None, max_length=40)

    @model_validator(mode="after")
    def has_visible_value(self):
        if not any((self.title, self.label, self.content, self.detail, self.description, self.date, self.value)):
            raise ValueError("UI items need visible content")
        return self


class UiProperties(StrictModel):
    """Shared safe properties for freely composed declarative components."""

    title: str | None = Field(default=None, max_length=220)
    content: str | None = Field(default=None, max_length=700)
    description: str | None = Field(default=None, max_length=500)
    label: str | None = Field(default=None, max_length=160)
    tone: Literal["neutral", "info", "success", "warning", "danger"] | None = None
    variant: Literal["plain", "outlined", "soft", "emphasis"] | None = None
    items: list[UiItem] | None = Field(default=None, max_length=10)
    fields: list[QuestionField] | None = Field(default=None, min_length=1, max_length=5)
    submit_label: str | None = Field(default=None, max_length=100)
    source_ids: list[str] | None = Field(default=None, max_length=8)
    source_id: str | None = Field(default=None, max_length=40)
    value: float | None = Field(default=None, ge=0, le=100)
    max_value: float | None = Field(default=None, gt=0, le=100)
    columns: list[str] | None = Field(default=None, max_length=6)
    rows: list[list[str]] | None = Field(default=None, max_length=8)

    @field_validator("rows")
    @classmethod
    def validate_rows(cls, value: list[list[str]] | None):
        if value is None:
            return value
        for row in value:
            if len(row) > 6 or any(len(cell) > 220 for cell in row):
                raise ValueError("Table rows are bounded to six short cells")
        return value


class UiStyle(StrictModel):
    """Design-token styling only; raw CSS is never accepted from a model."""

    layout: Literal["stack", "row", "grid"] | None = None
    columns: Literal[1, 2, 3, 4] | None = None
    gap: Literal["xs", "sm", "md", "lg"] | None = None
    align: Literal["start", "center", "end", "stretch"] | None = None
    emphasis: Literal["muted", "normal", "strong"] | None = None


class OpenJsonUiComponent(StrictModel):
    """Open-JSON-UI component shape from the CopilotKit specification."""

    id: str | None = Field(default=None, max_length=80, pattern=r"^[A-Za-z][A-Za-z0-9_-]*$")
    type: str = Field(min_length=1, max_length=60, pattern=r"^[A-Za-z][A-Za-z0-9_-]*$")
    properties: UiProperties | None = None
    children: list[OpenJsonUiComponent] | None = Field(default=None, max_length=16)
    style: UiStyle | None = None

    @model_validator(mode="after")
    def validate_known_interactions(self):
        kind = self.type.lower()
        properties = self.properties
        has_properties = properties is not None and any(value not in (None, [], "") for value in properties.model_dump().values())
        if kind != "divider" and not self.children and not has_properties:
            raise ValueError("Components need visible properties or children")
        if kind == "question-form" and (properties is None or properties.fields is None):
            raise ValueError("question-form requires properties.fields")
        if kind == "source-list" and (properties is None or properties.source_ids is None):
            raise ValueError("source-list requires properties.source_ids")
        if kind in {"source-button", "source-link", "link"} and (properties is None or properties.source_id is None):
            raise ValueError(f"{kind} requires properties.source_id")
        if kind in {"progress", "progress-bar"} and (properties is None or properties.value is None):
            raise ValueError("progress requires properties.value")
        return self


class OpenJsonUiSpec(StrictModel):
    version: Literal["1.0"] = "1.0"
    components: list[OpenJsonUiComponent] = Field(min_length=1, max_length=8)


class OpenJsonUi(StrictModel):
    type: Literal["open-json-ui"] = "open-json-ui"
    spec: OpenJsonUiSpec


def open_json_ui(*components: OpenJsonUiComponent) -> OpenJsonUi:
    return OpenJsonUi(spec=OpenJsonUiSpec(components=list(components)))


def ui_component(component_type: str, *, children: list[OpenJsonUiComponent] | None = None, style: UiStyle | None = None, **properties: object) -> OpenJsonUiComponent:
    return OpenJsonUiComponent(
        type=component_type,
        properties=UiProperties.model_validate(properties) if properties else None,
        children=children,
        style=style,
    )


class DraftSource(Source):
    pass


class AssistantDraft(StrictModel):
    status: TurnStatus
    answer: str = Field(min_length=1, max_length=320)
    ui: OpenJsonUi
    sources: list[DraftSource] = Field(default_factory=list, max_length=8)
    notices: list[str] = Field(default_factory=list, max_length=6)

    @model_validator(mode="after")
    def validate_turn_ui(self):
        def walk(components: list[OpenJsonUiComponent]):
            for component in components:
                yield component
                yield from walk(component.children or [])

        if self.status == "clarify" and not any(component.type.lower() == "question-form" for component in walk(self.ui.spec.components)):
            raise ValueError("Clarification turns require an interactive question-form")
        return self


class AssistantTurn(StrictModel):
    status: TurnStatus
    answer: str = Field(min_length=1, max_length=8000)
    ui: OpenJsonUi
    sources: list[Source] = Field(default_factory=list, max_length=8)
    notices: list[str] = Field(default_factory=list, max_length=12)

OpenJsonUiComponent.model_rebuild()
