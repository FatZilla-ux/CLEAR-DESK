"""One-shot low-cost smoke test for live Sarvam STT + LLM + TTS.

NOT collected by pytest — run manually only when verifying live Sarvam wiring.
Reuses the saved WAV fixture so reruns avoid paying for TTS again.
Total first-run cost: ~₹0.08 (one short phrase).
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings
from app.pack_loader import PackRegistry
from app.services.sarvam_client import LiveSarvamClient

FIXTURE_WAV = REPO_ROOT / "backend" / "data" / "fixtures" / "smoke_pct_en.wav"
SAMPLE_PHRASE = "Seventy two point five percent"


def main() -> None:
    parser = argparse.ArgumentParser(description="One-shot live Sarvam STT/LLM/TTS smoke test")
    parser.add_argument("--refresh-tts", action="store_true", help="Re-generate TTS WAV fixture")
    args = parser.parse_args()

    settings = Settings(sarvam_mode="live")
    if not settings.sarvam_api_key:
        print("Error: SARVAM_API_KEY is missing in .env", file=sys.stderr)
        sys.exit(1)

    client = LiveSarvamClient(settings)
    total_cost = 0.0

    # 1. TTS (cached to fixture file for reuse)
    if FIXTURE_WAV.exists() and not args.refresh_tts:
        audio_bytes = FIXTURE_WAV.read_bytes()
        print(f"[TTS] Reused cached fixture: {FIXTURE_WAV.name} ({len(audio_bytes)} bytes, INR 0.0000)")
    else:
        FIXTURE_WAV.parent.mkdir(parents=True, exist_ok=True)
        tts = client.synthesize(SAMPLE_PHRASE, "en")
        assert tts.audio_bytes is not None and len(tts.audio_bytes) > 0
        FIXTURE_WAV.write_bytes(tts.audio_bytes)
        audio_bytes = tts.audio_bytes
        total_cost += tts.estimated_cost_inr
        print(f"[TTS] OK ({tts.voice}, {len(audio_bytes)} bytes, est. INR {tts.estimated_cost_inr:.4f})")

    # 2. STT on that saved WAV
    stt = client.transcribe(audio_bytes, "audio/wav", "en")
    total_cost += stt.estimated_cost_inr
    print(f"[STT] OK ({stt.duration_seconds}s, est. INR {stt.estimated_cost_inr:.4f}): {stt.transcript!r}")

    # 3. LLM field extraction with sarvam-105b-conversations (reasoning_tokens=0)
    registry = PackRegistry(REPO_ROOT / "packs")
    pack = registry.get_pack("wb_students")
    assert pack is not None
    pct_question = next(q for q in pack.pack.questions if q.id == "q_last_exam_percentage")

    extraction = client.extract_field(stt.transcript, pct_question, "en")
    total_cost += extraction.estimated_cost_inr
    print(
        f"[LLM] OK ({settings.sarvam_llm_model}, in={extraction.input_tokens}, "
        f"out={extraction.output_tokens}, est. INR {extraction.estimated_cost_inr:.4f}): "
        f"value={extraction.value!r}, confidence={extraction.confidence:.2f}"
    )

    print(f"[DONE] Total estimated cost: INR {total_cost:.4f}")


if __name__ == "__main__":
    main()
