from backend.app.safety import find_sensitive_kind, is_crisis


def test_sensitive_identifier_patterns():
    assert find_sensitive_kind("Aadhaar 1234 5678 9012") == "Aadhaar number"
    assert find_sensitive_kind("PAN ABCDE1234F") == "PAN"
    assert find_sensitive_kind("otp: 123456") == "OTP"
    assert find_sensitive_kind("phone 9876543210") == "phone number"


def test_safe_demographic_numbers_are_not_identifiers():
    assert find_sensitive_kind("Our annual income is 200000 and I am in Class 12") is None
    assert find_sensitive_kind("I need help with scholarship documents") is None


def test_crisis_routing_is_multilingual():
    assert is_crisis("I want to kill myself")
    assert is_crisis("मैं आत्महत्या करना चाहता हूँ")
    assert is_crisis("எனக்கு தற்கொலை எண்ணம் வருகிறது")
    assert not is_crisis("I need education-loan help")
