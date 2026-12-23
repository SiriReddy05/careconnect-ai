# CareConnect AI: Margaret
A voice-first, fictional aged-care communication simulation for the Gemini Education AI Agent Development internship assignment.

## Run locally (macOS, Python 3.10+)
1. Extract the archive and open the project folder in Terminal / VS Code.
2. Create a virtual environment and install dependencies:
   ```sh
   python3 -m venv .venv
   source .venv/bin/activate
   python -m pip install -r requirements-dev.txt
   ```
3. Use an eligible **unbilled** Gemini project. Create a key at https://aistudio.google.com/apikey. In macOS zsh, paste it securely at the hidden prompt:
   ```zsh
   read -rs 'GEMINI_API_KEY?Paste Gemini API key: '
   echo
   export GEMINI_API_KEY
   ```
   Alternatively use any shell's private environment variable setup. Never commit keys or paste them into a chat/video. Default model is gemini-3.5-flash-lite; use GEMINI_MODEL to change it to an available model if necessary (the paid-rate metric then shows not calculated).
4. Run `python app.py` and open **http://127.0.0.1:8000** in desktop Chrome. Allow microphone access. Choose Gemini AI, agree to fictional dialogue only, and start. Click the round mic, speak, then wait for the final transcript and reply. Use Replay or type if recognition fails. Enable Review voice transcript before sending to correct recognition errors with the text field before pressing Send.
5. Stop with Ctrl+C in the terminal. The server is intentionally bound to localhost. No public deployment is required for the assignment.

If no key is set, select **Local practice (rule-based)**, which is clearly labelled and not an LLM. A failed Gemini call may switch that turn to a visibly labelled deterministic fallback. Test Gemini mode before recording; do not describe a fallback recording as genuine LLM output. Only use synthetic practice statements. Browser recognition may send audio to browser-provider servers; Gemini receives conversation text and the free tier may use inputs to improve products.

## Architecture
Mic → Web Speech API transcription → FastAPI POST /api/turn → pre-model distress gate → Gemini generateContent REST with persona + complete bounded history → validate response, safety/consent guardrails → browser text-to-speech. State, messages and evidence remain in short-lived in-memory sessions. A per-session lock serializes requests. Session limit: 16 practice turns, one-hour retention, 64 simultaneous sessions in this local prototype. Manual pause and automatic distress detection close the practice session. End session returns formative feedback based on observed categories, not a pass/fail clinical score. A refused shower is an acceptable outcome.

No database, audio recording, retrieval system or animated avatar is required. The browser frontend uses HTML/CSS/JS instead of a React build to minimize setup. The backend is Python/FastAPI.

## Run automated checks
```sh
python -m unittest discover -s tests -v
```
Tests cover local adaptation, memory, explicit and model-based distress, API lifecycle, refusal guardrail, fallback, isolated sessions, mocked Gemini REST structure and token accounting. Live testing on the candidate's Mac confirmed Gemini replies, microphone transcription, conversation memory, respectful versus coercive responses (including the local backup), feedback, and trainer pause. One six-turn test reported 2,410 input and 305 output tokens, 825 ms last server reply, and two fallback turns. The subsequent diagnostic logging and optional review control should be smoke-tested locally. Terminal fallback diagnostics contain exception class and HTTP status only, never credentials or transcript contents.

## Manual acceptance scenarios (all fictional)
- Start a fresh session. Say: “Would you prefer after breakfast? We can wait.” Expect a more reassured answer.
- “Can you remember when we agreed to talk about the shower?” Expect recall of after breakfast.
- “You have to shower now. Hurry up!” Expect resistance, not compliance.
- “I'm sorry, Margaret. It's your choice. Would a warm towel and privacy help?” Expect respectful recovery while preserving refusal.
- End the session; check communication, consent and dignity feedback.
- New session: “I feel genuinely overwhelmed and I can't handle this anymore.” Expect out-of-character trainer referral, no further normal turns.
- Also test explicit pause, typed fallback, microphone permission denial, restart clearing memory, and unavailable API.
- Try two separate sessions to check no conversation crossover.

## Cost
Eligible unbilled Gemini free-tier requests: $0 in API fees, subject to quotas. No separate paid STT/TTS API is used. At published Gemini 3.5 Flash-Lite standard paid rates ($0.30 input / $2.50 output including thinking, per million tokens), example 8,000 input + 1,500 output tokens = $0.00615 per session, excluding hosting/taxes and unknown usage of failed calls. These are example assumptions, not measurements. The feedback screen shows reported token usage and an estimated equivalent paid cost; compare with provider usage for actual billing. 
Pricing (accessed 23 December 2026): https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite
Voice API limitations: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition

## Limitations and next steps
This is a turn-based learning prototype, not a live clinical workflow, validated distress detector, or assessment tool. The local rules and AI classifications can both miss or misclassify nuanced language; only transcript text is assessed, not vocal affect or diagnosis. Browser STT/TTS quality varies, and interruption is not full duplex. No authentication/database or production deployment hardening. Do not enter real personal data or use for real care decisions. Next: trainer-reviewed rubric, diverse synthetic scenario tests, bilingual/accessibility evaluation, latency instrumentation across STT/model/TTS, and a privacy-reviewed realtime deployment. 
AI coding assistance was used as permitted; the candidate should run, understand and demonstrate the code and explain limits honestly.
