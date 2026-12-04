# Speech-to-text via Groq-hosted Whisper (no local model, no torch needed for this)
from groq import Groq


class SpeechToText:
    def __init__(self, api_key: str, model: str = "whisper-large-v3-turbo"):
        self._client = Groq(api_key=api_key)
        self._model = model

    def transcribe(self, audio_path: str) -> str:
        with open(audio_path, "rb") as f:
            result = self._client.audio.transcriptions.create(
                file=(audio_path, f.read()), model=self._model, response_format="text", language="en"
            )
        return (result if isinstance(result, str) else getattr(result, "text", "")).strip()
