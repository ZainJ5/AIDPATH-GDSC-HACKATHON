// Text-to-speech. Order of preference for Urdu:
//   1. a native Urdu voice (Edge ships natural ur-PK voices; Android has one)
//   2. Amazon Polly, if AWS keys are present in the env (neural Hindi voice
//      reading the Devanagari form of the same Urdu sentence)
//   3. a native Hindi voice reading the Devanagari form (Chrome's "Google हिन्दी")
//   4. no audio: the caption stays on screen for a reading-length pause
// Spoken Urdu and Hindi are close enough that 2 and 3 are understood as Urdu.

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const DEVANAGARI = /[ऀ-ॿ]/;

const AWS = {
  key: import.meta.env?.VITE_AWS_ACCESS_KEY_ID,
  secret: import.meta.env?.VITE_AWS_SECRET_ACCESS_KEY,
  region: import.meta.env?.VITE_AWS_REGION || 'us-east-1',
  voice: import.meta.env?.VITE_AWS_POLLY_VOICE || 'Kajal',
};
let pollyOk = Boolean(AWS.key && AWS.secret);
let pollyClient = null;
const pollyCache = new Map();

let voices = [];
const listeners = new Set();
function refresh() {
  voices = synth ? synth.getVoices() : [];
  listeners.forEach((fn) => fn());
}
if (synth) {
  refresh();
  synth.addEventListener?.('voiceschanged', refresh);
}

function pick(prefix) {
  const list = voices.filter((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(prefix));
  if (!list.length) return null;
  const score = (v) => (/natural/i.test(v.name) ? 3 : 0) + (/online|google/i.test(v.name) ? 1 : 0) + (v.localService ? 0.5 : 0);
  return [...list].sort((a, b) => score(b) - score(a))[0];
}

/** What will actually be used to speak this UI language. */
export function voicePlan(lang) {
  if (lang === 'en') {
    const v = pick('en-in') || pick('en-gb') || pick('en');
    return v ? { kind: 'native', field: 'en', voice: v, label: v.name } : { kind: 'none', field: 'en', label: '' };
  }
  const ur = pick('ur');
  if (ur) return { kind: 'native', field: 'ur', voice: ur, label: ur.name };
  if (pollyOk) return { kind: 'polly', field: 'hi', label: `Amazon Polly · ${AWS.voice}` };
  const hi = pick('hi');
  if (hi) return { kind: 'native', field: 'hi', voice: hi, label: hi.name };
  return { kind: 'none', field: 'ur', label: '' };
}

export function onVoicesChanged(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function chunks(text) {
  const parts = text.match(/[^۔।.!?؟]+[۔।.!?؟]*/g) || [text];
  const out = [];
  for (const p of parts) {
    const s = p.trim();
    if (!s) continue;
    if (out.length && out[out.length - 1].length + s.length < 160) out[out.length - 1] += ` ${s}`;
    else out.push(s);
  }
  return out;
}

let token = 0; // bumps on every speak/stop so stale callbacks are ignored
let audioEl = null;

export function stopSpeaking() {
  token++;
  try { synth?.cancel(); } catch { /* ignore */ }
  if (audioEl) { audioEl.pause(); audioEl = null; }
}

/** Call once from a tap so browsers allow speech later in the session. */
export function unlockSpeech() {
  try {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  } catch { /* ignore */ }
}

function speakNative(text, voice, mine, done, rate) {
  const list = chunks(text);
  let i = 0;
  const next = () => {
    if (mine !== token) return;
    if (i >= list.length) return done();
    const u = new SpeechSynthesisUtterance(list[i++]);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = rate;
    let finished = false;
    const end = () => { if (!finished) { finished = true; clearTimeout(guard); next(); } };
    // Chrome sometimes never fires onend; do not let the agent hang on it.
    const guard = setTimeout(end, 4000 + u.text.length * 140);
    u.onend = end;
    u.onerror = end;
    synth.speak(u);
  };
  next();
}

async function speakPolly(text, mine, done, fallback) {
  try {
    let url = pollyCache.get(text);
    if (!url) {
      const { PollyClient, SynthesizeSpeechCommand } = await import('@aws-sdk/client-polly');
      pollyClient ??= new PollyClient({
        region: AWS.region,
        credentials: { accessKeyId: AWS.key, secretAccessKey: AWS.secret },
      });
      const res = await pollyClient.send(new SynthesizeSpeechCommand({
        Engine: 'neural', VoiceId: AWS.voice, LanguageCode: 'hi-IN', OutputFormat: 'mp3', Text: text,
      }));
      const bytes = await res.AudioStream.transformToByteArray();
      url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
      pollyCache.set(text, url);
    }
    if (mine !== token) return;
    audioEl = new Audio(url);
    audioEl.onended = () => { if (mine === token) done(); };
    audioEl.onerror = () => { if (mine === token) fallback(); };
    await audioEl.play();
  } catch (err) {
    console.warn('[tts] Polly unavailable, using the browser voice instead:', err?.message || err);
    pollyOk = false;
    if (mine === token) fallback();
  }
}

/**
 * Speak one line ({ur, hi, en}) in the given UI language.
 * onEnd always fires exactly once unless stopSpeaking() is called first.
 */
export function speak(line, lang, { onEnd = () => {}, muted = false, rate = 0.95 } = {}) {
  stopSpeaking();
  const mine = token;
  const shown = lang === 'en' ? line.en : line.ur;
  const silent = () => setTimeout(() => { if (mine === token) onEnd(); }, Math.min(9000, 1400 + (shown || '').length * 55));
  if (muted || !synth) return silent();

  const plan = voicePlan(lang);
  const text = line[plan.field];
  if (plan.kind === 'none' || !text) return silent();
  // A Hindi voice cannot read Urdu or Roman script; stay silent rather than garble it.
  if (plan.field === 'hi' && !DEVANAGARI.test(text)) return silent();

  const native = () => {
    const p = plan.kind === 'native' ? plan : voicePlan(lang);
    if (p.kind !== 'native') return silent();
    // cancel() followed immediately by speak() can drop the utterance in Chrome.
    setTimeout(() => speakNative(line[p.field], p.voice, mine, onEnd, rate), 60);
  };
  if (plan.kind === 'polly') speakPolly(text, mine, onEnd, native);
  else native();
}
