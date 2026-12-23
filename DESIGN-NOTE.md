# CareConnect AI — Margaret
**Design note | Internship assignment**

**Goal.** A fictional 82-year-old resident with mild memory loss helps students practise respectful communication about showering. Refusal is a valid outcome, not failure.

**Design.** Browser speech recognition → Python/FastAPI → safety check → Gemini 3.5 Flash-Lite → browser speech synthesis. A persona prompt defines Margaret's preferences, autonomy and response style. Full bounded session history is sent per turn, so earlier choices remain available. The backend validates structured mood and feedback categories; explicit pressure keeps Margaret guarded. The same UI offers optional transcript review, typed input and a clearly labelled rule-based fallback on API failure. No database or audio recording.

**Safety & feedback.** A narrow pre-model distress gate and contextual model check pause the session and direct the student to a trainer. A manual pause is always available in active practice. End-session feedback covers communication, consent and dignity, based on detected supportive/concerning actions. It is formative, not a clinical assessment or a measure of whether the resident agrees to shower.

**Cost per session.** Eligible free-tier text requests cost $0 within quotas (no separate paid STT/TTS API). Illustrative paid estimate: 8,000 input tokens × $0.30/M + 1,500 output/thinking tokens × $2.50/M = $0.00615; usage depends on history and model. Excludes hosting, taxes and unreported failed requests. The app shows reported token counts and equivalent model cost, not a bill. Source: Google Gemini API pricing, 23 Dec 2026.

**Limitations.** Speech recognition may use browser-provider servers; Gemini receives text and free-tier data may be used for service improvements. Fictional dialogue only. Detection is fallible, transcript-based and not clinically validated. Turn-based interaction has variable latency; no production auth, persistence, avatar or real-time streaming. No real student/resident data.

**Next steps.** Trainer-reviewed scenario/rubric validation, diverse synthetic tests and false-positive analysis; measure end-to-end latency and cost, then evaluate accessible multilingual streaming voices and privacy-reviewed deployment.

**Verification.** 13 automated backend tests passed, including mocked Gemini transport. Manual Mac testing showed real Gemini replies, voice transcription, memory after prompt refinement, respectful recovery, refusal under coercion (local fallback), feedback and immediate trainer pause. In one six-turn run: 2,410 input + 305 output tokens, 825 ms last server reply, 2 fallback turns; equivalent paid cost $0.001486 (reported tokens only). Intermittent API failures and speech-recognition errors remain possible. AI coding assistance was used as allowed.

Sources: https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite ; https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
