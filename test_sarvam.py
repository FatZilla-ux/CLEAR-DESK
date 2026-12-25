import os
import sys

from dotenv import load_dotenv
from sarvamai import SarvamAI

load_dotenv()

api_key = os.getenv("SARVAM_API_KEY", "").strip()
if not api_key:
    print("Error: SARVAM_API_KEY is not set in .env.", file=sys.stderr)
    sys.exit(1)

client = SarvamAI(api_subscription_key=api_key)

response = client.chat.completions(
    model="sarvam-105b",
    messages=[
        {"role": "user", "content": "Say hello in one short sentence as Haq Finder."}
    ],
    max_tokens=512,
)

print(response.choices[0].message.content)
