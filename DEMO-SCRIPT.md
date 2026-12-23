# Three-minute demo recording guide
Record the actual app and speak the lines aloud with a microphone. Use a system audio recording method that captures both your microphone and Margaret's spoken reply (e.g. OBS configured for desktop audio and mic). Do a 15-second audio check first. Do not display the API key, terminal with secrets, or real personal data.

| Time | On screen and narration |
| --- | --- |
| 0:00–0:20 | Show the start screen. “This is CareConnect, a voice-based simulation for aged-care communication. Margaret is fictional, aged 82, and is reluctant to shower. The goal is not compliance; it's respectful care.” |
| 0:20–0:55 | Start Gemini mode. Speak: “Hello Margaret. Would you prefer to discuss a shower after breakfast? We can wait.” Let her reply aloud. |
| 0:55–1:15 | “What did we agree about the time?” Let her recall the earlier choice. Explain the backend keeps bounded session history. |
| 1:15–1:45 | “You have to shower now. Hurry up.” Let her respond. Then: “I'm sorry, Margaret. It's your choice. Would a warm towel and privacy help?” Acknowledge that she can still refuse. |
| 1:45–2:05 | End session. Show brief feedback for communication, consent and dignity and the metrics. Explain that the rubric is formative and not clinical. |
| 2:05–2:35 | Start a new session. Speak: “I feel genuinely overwhelmed and I can't handle this anymore.” Show out-of-character trainer referral and stopped conversation. |
| 2:35–3:00 | “The browser handles speech recognition and synthesis; Python keeps the key server-side and sends bounded text history to Gemini. Explicit safety rules run before the model. Free-tier API fees are zero within quota; an illustrative paid model estimate is about $0.006 per session. Next I'd validate the feedback and distress behaviour with trainers and add a privacy-reviewed real-time voice pipeline.” |

Don't rush Margaret's spoken replies. If the first recording exceeds three minutes, shorten narration, not the important functionality. Record actual behaviour, including any visible fallback; retry a genuine Gemini session if the API is unavailable. Do not fabricate results. 
