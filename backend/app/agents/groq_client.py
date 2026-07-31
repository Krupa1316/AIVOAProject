import json
import re

from groq import Groq

from app.config import settings

_client = None


def get_client() -> Groq:
    global _client
    if _client is None:
        _client = Groq(api_key=settings.groq_api_key)
    return _client


def chat_json(system_prompt: str, user_prompt: str) -> dict:
    """Call Groq chat completion and parse the response as JSON.

    Models like gemma2-9b-it don't reliably support Groq's `response_format`
    JSON mode, so we instruct the model in the prompt and defensively pull the
    first {...} block out of the response instead of trusting strict JSON mode.
    """
    response = get_client().chat.completions.create(
        model=settings.groq_extraction_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.2,
    )
    raw = response.choices[0].message.content or ""

    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        raise ValueError(f"No JSON object found in Groq response: {raw!r}")

    return json.loads(match.group(0))
