# VoiceMate — AI Voice-Enabled Personal Assistant v2.0

## New professional features
- Modern responsive sign-in and registration screens.
- Passwords stored as salted PBKDF2-SHA256 hashes, never plain text.
- Signed bearer-token authentication.
- Private reminders and conversation history for each user.
- Redesigned dashboard, profile panel, logout, voice toggle and mobile layout.
- Voice input/output, web search, website opening, reminder management.
- Optional OpenAI-compatible conversational AI.
- Free sherpa-onnx streaming wake-word detection for “Hey Voicy”, with browser fallback; Sarvam Bulbul v4 Flash text-to-speech with selectable Hindi/English voices; optional Azure/Groq transcription alternatives.

## Run on Windows

Use Python 3.10 or newer and Node.js 18 or newer.

Backend terminal:
```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
# One-time download for the free "Hey Voicy" wake-word model (recommended)
python scripts/setup_wakeword.py
uvicorn app.main:app --reload --port 8000
```

To run the backend tests, install the development requirements and run:
```powershell
pip install -r requirements-dev.txt
python -m pytest -q
```

Frontend terminal:
```powershell
cd frontend
npm ci
npm run dev
```
Open http://localhost:5173, choose Create account, provide your name, city, time zone, assistant language, email, and password, then sign in. City and time zone fields support searching their suggestions.

## Configure the database and AI
The backend reads `DATABASE_URL` from `backend/.env`. The default SQLite URL below
stores data in `backend/voicemate.db`, independent of the directory used to start
Uvicorn. Back up existing data before changing database paths in other
installations.

Set `SECRET_KEY` to a unique random value before running the backend. For Groq,
configure `backend/.env`:
```env
SECRET_KEY=use-a-long-random-secret
DATABASE_URL=sqlite:///./voicemate.db
GROQ_API_KEY=your_key
GROQ_MODEL=your_model
FRONTEND_ORIGIN=http://localhost:5173
```
Generate a secret with `python -c "import secrets; print(secrets.token_hex(32))"`.
Never commit .env or put API keys in frontend code.

Alternatively, configure `OPENAI_API_KEY`, `OPENAI_MODEL`, and
`OPENAI_BASE_URL` for an OpenAI-compatible service. If both provider keys are
set, Groq is used. Without either key, general assistant questions use web
search instead. The frontend defaults to `http://localhost:8000`; set
`VITE_API_BASE` in the frontend environment if the API runs elsewhere.

Registration does not verify ownership of an email address. Sign-in rejects
addresses that have not been registered or have an incorrect password, but a
valid-looking fake address can be registered. Email verification and delivery
are not enabled.

### Higher-quality voice mode

#### Free `Hey Voicy` wake-word engine (recommended)

See [`WAKEWORD_SETUP.md`](WAKEWORD_SETUP.md) for complete Windows and deployment instructions.

VoiceMate now includes an optional authenticated WebSocket wake-word service using **sherpa-onnx**. The browser captures mono audio, resamples it to 16 kHz, and streams small float32 audio frames to your own FastAPI backend. The backend runs the open-source keyword spotter locally; no wake-word API key or paid provider is needed. The model is downloaded once and is not committed to the source ZIP.

From the `backend` directory, after installing `requirements.txt`, run:
```powershell
python scripts/setup_wakeword.py
```
Then restart FastAPI. Copy `frontend/.env.example` to `frontend/.env` and keep `VITE_WAKEWORD_ENGINE=sherpa`. The custom keyword is stored in `backend/app/assets/hey_voicy_keywords.txt` as the phonetic sequence for **Hey Voicy**. The selected 3M sherpa-onnx model supports English and Chinese keyword spotting; it is not a Hindi-trained wake model. It is intended to detect the English phrase spoken with an Indian accent, but accuracy must be measured with real recordings from the target users. Hindi commands after activation are handled by the separate `hi-IN` speech-recognition setting.

The websocket is authenticated using the user's access token in the first message (not in the URL). Audio is streamed to the FastAPI host, so this is free of per-request API charges but is not device-local: use HTTPS/WSS in deployment, disclose microphone streaming, and review hosting CPU/bandwidth limits. When the model is not installed or the WebSocket is unavailable, VoiceMate falls back to the browser speech-recognition listener. A web page must remain open and the user must start the microphone; browsers do not allow a website to secretly or automatically listen before permission/user interaction.

Voice input records audio locally and sends it to the protected `/api/voice/transcribe` endpoint. Groq Whisper or Azure Speech can provide server-side transcription when configured; otherwise the browser speech-recognition engine is used. Sarvam is used for generated speech output, not for wake-word detection or command transcription.


## Sarvam AI text-to-speech

VoiceMate uses Sarvam Bulbul v4 Flash for generated assistant replies. The Sarvam key is stored only in `backend/.env`; never put it in frontend environment variables or commit it to source control.

1. Create an API key in the [Sarvam Dashboard](https://dashboard.sarvam.ai/).
2. In `backend/.env`, set:
   ```env
   SARVAM_API_KEY=your_sarvam_api_key
   SARVAM_TTS_MODEL=bulbul:v4-flash
   ```
3. Restart FastAPI.
4. Open Profile, select Hindi or English, then choose Female or Male. Use Preview voice to hear the selected voice.

Voice options:
- Hindi female: `ritu_hi_customer`
- Hindi male: `shubh_hi_customer`
- English female: `simran_en_customer`
- English male: `shubh_en_recovery`

Speech-to-text is separate. Configure `GROQ_API_KEY` or Azure Speech credentials for server-side transcription; otherwise the browser speech-recognition engine is used. Sarvam TTS does not detect “Hey Voicy”.

## Important browser and operating-system limits

- Wake-word listening requires the VoiceMate page to remain open, microphone permission, and a user action to start it. Browser/OS power-saving can suspend background tabs.
- The current sherpa model is English/Chinese, not Hindi-trained. Indian-accent “Hey Voicy” detection needs real-device testing and threshold tuning; it cannot be guaranteed from code inspection alone.
- Voice commands can create reminders and use the assistant's supported search, website and music-search flows. A web app cannot silently place phone calls, control every desktop app, or bypass operating-system permissions. Phone calls must use a user-confirmed `tel:` link or a supported calling integration; media playback may require a user click because of browser autoplay restrictions.
- Browser notifications and reminder alarms require the browser/app to be running unless a separate push-notification service and server scheduler are configured.
