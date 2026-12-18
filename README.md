# AidPath — رہبر

**An Urdu voice agent that gets an ambulance moving and talks a bystander through first aid until it arrives.**

In an emergency people freeze: they don't know which ambulance service to call, and they don't know what to do while they wait. AidPath replaces both decisions with one button. Tap it, say what happened in Urdu, and the agent ("Rahbar") does the rest:

1. **Listens first.** The greeting is four words long, so the caller can start talking at once.
2. **Asks one question — "shall I send an ambulance?"** — and on a yes broadcasts an SOS with your location to every ambulance service at once. The nearest crew that accepts is sent. Say *"send the ambulance back"* at any time and it turns around.
3. **Alerts nearby volunteers** (CPR-trained neighbours, someone with a car) who can reach you before the ambulance does.
4. **Guides you step by step**, out loud and in Urdu, in words that fit *your* case: say your brother's leg is burnt and every step is about "your brother" and "the leg", with shoes instead of rings to take off. Each step has an illustration, and there is a CPR metronome, timers, and a "never do this" list that tackles local myths (toothpaste on burns, a shoe for a seizure).
5. **Looks through the camera** when seeing the injury would change the advice.
6. **Hands over** to the crew with a timeline of what happened and what first aid was given.

> **The responder network is simulated.** Ambulances, volunteers and their movements on the map are mock data placed around your real location. Nothing is actually dispatched. The call buttons (1122, 115, 1020) are real `tel:` links.

## Run it

```bash
npm install
cp .env.example .env.local   # then add your Gemini key
npm run dev
```

Open the printed URL in **Edge or Chrome**, allow location and microphone, and tap the red button.

| Variable | Needed? | Purpose |
| --- | --- | --- |
| `VITE_GEMINI_API_KEY` | recommended | Free-form understanding and camera analysis. Without it the app still works from on-device triage. |
| `VITE_GEMINI_MODELS` | optional | Comma-separated models to try, in order. |
| `VITE_AWS_ACCESS_KEY_ID`, `VITE_AWS_SECRET_ACCESS_KEY`, `VITE_AWS_REGION` | optional | Amazon Polly voice, used only when the browser has no Urdu voice. |

`VITE_` variables are compiled into the browser bundle. That is fine for a demo; before a public deployment, move the Gemini and AWS calls behind a small server so the keys are not shipped to users.

### Which browser?

Speech uses the browser's own engines, so the voice depends on where you run it:

| Browser | Hears Urdu | Speaks |
| --- | --- | --- |
| Edge (desktop) | yes | Natural Urdu voices (best for a demo) |
| Chrome (desktop) | yes | Hindi voice reading the same Urdu sentence in Devanagari |
| Chrome (Android) | yes | Urdu voice if the Urdu speech pack is installed |
| Firefox | no | Type or tap instead; captions only |

## A two-minute demo

1. Load the page. The first-visit tour explains the four things on screen. (Replay it from the **?** button.)
2. Tap **مدد** and say *"میرے بھائی کی ٹانگ جل گئی ہے"*. Rahbar repeats what it understood and asks *"کیا ایمبولینس بھیج دوں؟"*. Say *"ہاں"*: the SOS goes out to four services, the nearest one accepts, and the ambulance starts driving along real roads. Notice that the steps talk about the leg, not a hand.
3. Ask *"ایمبولینس کب آئے گی؟"*. The minutes Rahbar says are the minutes on the map.
4. Say *"ایمبولینس واپس بھیج دو"*. Every service is stood down and the ambulance drives back.
5. Start again with *"میرے والد بے ہوش ہو گئے ہیں"* and say *"ہاں"*. Say *"ہو گیا"* to move through the steps; when asked if he is breathing, say *"نہیں"*. CPR starts with a 110 bpm beat.
6. Ask something off-script, e.g. *"کیا میں پانی پلا دوں؟"*. The answer comes from the first-aid library.
7. Tap the camera and show a (pretend) injury.
8. The volunteer arrives, then the ambulance. The handover summary appears, and the ambulance drives to the nearest real hospital.

The **Demo** badge on the map has a speed control (1×/2×/4×) for short pitches. No microphone? Every step also works by tapping.

## How it works

```
 voice / tap / photo
        │
        ▼
 ┌──────────────┐   clear emergency    ┌──────────────────┐
 │ on-device    │ ───────────────────▶ │                  │
 │ triage (ms)  │                      │  agent decision  │──▶ SOS broadcast / recall
 └──────┬───────┘                      │  { say, protocol,│──▶ volunteer alert
        │ anything else                │    severity,     │──▶ illustrated guide
        ▼                              │    actions }     │──▶ camera / metronome
 ┌──────────────┐   structured JSON    │                  │──▶ spoken Urdu reply
 │ Gemini       │ ───────────────────▶ └──────────────────┘
 │ (hedged)     │
 └──────────────┘
```

- **The agent never invents medical advice.** `src/data/protocols.js` holds 15 hand-written protocols based on standard lay-rescuer guidance (not yet reviewed by a clinician). The model's job is to understand the caller, choose a protocol, and answer questions from that library. The steps themselves are read from the file.
- **Personal, but still from the library.** `src/agent/context.js` picks out who is hurt (father, child, the caller…) and which part of the body (18 of them) from what the caller says, or from what the model reports. Steps that depend on it have hand-written variants: a burnt face is cooled under a shower and left uncovered, a broken leg is tied to the other leg, a wound on the stomach is pressed, not bandaged.
- **The ambulance is the caller's decision.** It is sent on an explicit request or a yes to the agent's question, never on the agent's own guess, and it can be sent back by voice or from the map until it arrives.
- **One number for the ETA.** The voice, the status card and the map label all use the same whole-minute figure, read from the simulation at the moment the sentence is spoken. If the model mentions a time of its own, it is corrected or removed before it is spoken.
- **Fast first, smart second.** A clear report ("he's unconscious", "burn", "accident") is handled on the device in milliseconds, with no network. Everything else goes to Gemini with a structured-output schema, so every reply is both speech and a list of app actions.
- **Built for a flaky network.** Gemini models are often briefly overloaded, so each request is hedged across several models and the first good answer wins. If all fail, the on-device brain answers.
- **Safe defaults.** A life-threatening case and no answer to "shall I send an ambulance?" → it is sent, and the caller is told. Not sure if they are breathing → asked once more, then treated as not breathing. "Not breathing" alone goes through a response-and-airway check before CPR. Anything the caller has already said (breathing, awake) is not asked again.

```
src/
  agent/      useAgent.js (conversation loop) · gemini.js · prompt.js · localBrain.js · context.js (who / where)
  data/       protocols.js (first-aid library) · network.js (mock responders) · firstAidImages.json
  sim/        useDispatch.js (dispatch + movement) · routing.js (OSRM, hospitals) · geo.js
  speech/     tts.js · stt.js · beat.js (CPR metronome)
  components/ LiveMap · MapOverlay · Hero · Session · GuideCard · CameraSheet · Handover · Tour
```

Map data © OpenStreetMap contributors. Routes come from the public OSRM demo server and hospitals from Nominatim; both are fine for a demo and should be replaced with your own instance for real traffic. Illustration sources and licences are listed in `public/first-aid/CREDITS.md`.

## Before real-world use

- Integrate real dispatch (the simulation lives entirely in `src/sim` and `src/data/network.js`).
- Have a clinician review `src/data/protocols.js`, including the Urdu wording.
- Proxy the API keys through a server.
- This is first-aid guidance, not a medical device or a diagnosis.
