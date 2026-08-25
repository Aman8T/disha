from backend.app.agent import MODEL, _agent


def test_default_agent_uses_sol_in_instant_mode():
    agent = _agent("synthetic-test-key")

    assert MODEL == "gpt-5.6-sol"
    assert agent.model == "gpt-5.6-sol"
    assert agent.model_settings.reasoning is not None
    assert agent.model_settings.reasoning.effort == "none"
