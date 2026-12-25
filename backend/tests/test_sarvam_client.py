"""Zero-credit unit tests for LiveSarvamClient using fake SDK stubs."""

from __future__ import annotations

import base64
from types import SimpleNamespace

import pytest
from sarvamai.core.api_error import ApiError as SarvamSdkApiError

from app.config import Settings
from app.schemas import LocalizedText, QuestionDefinition
from app.services.sarvam_client import (
    LiveSarvamClient,
    SarvamServiceError,
    build_extraction_json_schema,
)


def _settings() -> Settings:
    return Settings(
        app_env="test",
        sarvam_mode="live",
        sarvam_api_key="test-placeholder",
        sarvam_llm_model="sarvam-105b-conversations",
    )


def _pct_question() -> QuestionDefinition:
    return QuestionDefinition(
        id="q_pct",
        field="last_exam_percentage",
        prompt=LocalizedText(en="Percentage?", hi="प्रतिशत?", bn="শতাংশ?"),
        answer_type="number",
        min_value=0,
        max_value=100,
    )


def test_live_transcribe_extract_synthesize_with_fake_sdk():
    fake_wav = b"RIFFfakewavbytes"
    fake_sdk = SimpleNamespace(
        speech_to_text=SimpleNamespace(
            transcribe=lambda **kwargs: SimpleNamespace(transcript="72.5 percent")
        ),
        chat=SimpleNamespace(
            completions=lambda **kwargs: SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content='{"value": 72.5, "confidence": 0.96}'))],
                usage=SimpleNamespace(
                    prompt_tokens=110,
                    completion_tokens=12,
                    prompt_tokens_details=SimpleNamespace(cached_tokens=80),
                ),
            )
        ),
        text_to_speech=SimpleNamespace(
            convert=lambda **kwargs: SimpleNamespace(
                audios=[base64.b64encode(fake_wav).decode("ascii")]
            )
        ),
    )

    client = LiveSarvamClient(_settings(), sdk_client=fake_sdk)

    stt = client.transcribe(fake_wav, "audio/wav", "en")
    assert stt.mocked is False
    assert stt.transcript == "72.5 percent"

    ext = client.extract_field(stt.transcript, _pct_question(), "en")
    assert ext.value == 72.5
    assert ext.confidence == 0.96
    assert ext.input_tokens == 110
    assert ext.output_tokens == 12
    assert ext.estimated_cost_inr > 0

    tts = client.synthesize("Hello", "bn")
    assert tts.voice == "roopa_bn_conversational"
    assert tts.audio_bytes == fake_wav
    assert tts.content_type == "audio/wav"


def test_live_extract_invalid_or_out_of_range_returns_none():
    fake_sdk = SimpleNamespace(
        chat=SimpleNamespace(
            completions=lambda **kwargs: SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content='{"value": 150, "confidence": 0.9}'))],
                usage=None,
            )
        )
    )
    client = LiveSarvamClient(_settings(), sdk_client=fake_sdk)
    ext = client.extract_field("150 percent", _pct_question(), "en")
    assert ext.value is None
    assert ext.confidence == 0.0


def test_live_quota_402_maps_cleanly():
    def raise_402(**kwargs):
        raise SarvamSdkApiError(status_code=402, body={"error": "insufficient_quota"})

    fake_sdk = SimpleNamespace(text_to_speech=SimpleNamespace(convert=raise_402))
    client = LiveSarvamClient(_settings(), sdk_client=fake_sdk)
    with pytest.raises(SarvamServiceError) as exc:
        client.synthesize("Hi", "en")
    assert exc.value.status_code == 402
    assert exc.value.quota_exhausted is True


def test_extraction_schema_for_choice_and_boolean():
    bool_q = QuestionDefinition(
        id="q_b",
        field="domicile",
        prompt=LocalizedText(en="WB?", hi="WB?", bn="WB?"),
        answer_type="boolean",
    )
    schema = build_extraction_json_schema(bool_q)
    assert schema["json_schema"]["schema"]["properties"]["value"] == {"type": ["boolean", "null"]}


def test_live_answer_question_with_fake_sdk():
    fake_sdk = SimpleNamespace(
        chat=SimpleNamespace(
            completions=lambda **kwargs: SimpleNamespace(
                choices=[
                    SimpleNamespace(
                        message=SimpleNamespace(content="You need your mark sheet and income certificate.")
                    )
                ],
                usage=SimpleNamespace(prompt_tokens=180, completion_tokens=14, prompt_tokens_details=None),
            )
        )
    )
    client = LiveSarvamClient(_settings(), sdk_client=fake_sdk)
    ans = client.answer_question("What documents?", "SVMCM docs: mark sheet, income certificate", "en")
    assert ans.mocked is False
    assert "mark sheet" in ans.reply
    assert ans.estimated_cost_inr > 0
