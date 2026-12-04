# Image understanding via a Groq-hosted vision model (replaces TrOCR)
import base64
import re
from groq import Groq

PROMPT = (
    "Transcribe all text in this image exactly. If it contains a diagram, equation, chart or "
    "code, describe it precisely in plain text (include equations in LaTeX). "
    "Output only the transcription/description."
)


class ImageTextExtractor:
    def __init__(self, api_key: str, model: str):
        self._client = Groq(api_key=api_key)
        self._model = model

    def extract(self, image_bytes: bytes, mime_type: str = "image/png") -> str:
        b64 = base64.b64encode(image_bytes).decode()
        resp = self._client.chat.completions.create(
            model=self._model,
            temperature=0,
            messages=[{
                "role": "user",
                "content": [
                    {"type": "text", "text": PROMPT},
                    {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{b64}"}},
                ],
            }],
        )
        text = resp.choices[0].message.content or ""
        # Reasoning models may wrap their thinking in <think> tags; keep only the answer.
        return re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()
