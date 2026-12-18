import { systemPrompt, RESPONSE_SCHEMA } from './prompt.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Tried in order. Individual Gemini models are often briefly overloaded (503)
// or slow, so a request is hedged: if the first model has not answered within
// HEDGE_MS, the next one is started alongside it and the first good answer wins.
export const DEFAULT_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
];
const HEDGE_MS = 2200;
const TOTAL_MS = 14000;

let cachedSystem = null;

async function callModel(model, apiKey, contents, signal) {
  cachedSystem ??= systemPrompt();
  const res = await fetch(`${BASE}/${model}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: cachedSystem }] },
      contents,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  });
  if (!res.ok) throw new Error(`${model}: HTTP ${res.status}`);
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  if (!text) throw new Error(`${model}: empty response`);
  const parsed = JSON.parse(text);
  if (!parsed.say_ur) throw new Error(`${model}: missing say_ur`);
  return { ...parsed, model };
}

/**
 * Ask Gemini for the agent's next move.
 * contents: Gemini "contents" array (conversation so far, newest user turn last).
 * Resolves with the parsed decision, or rejects if every model failed or timed out.
 */
export function decide({ apiKey, contents, models = DEFAULT_MODELS, signal }) {
  if (!apiKey) return Promise.reject(new Error('no api key'));
  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    const timers = [];
    const errors = [];
    let pending = 0;
    let next = 0;
    let settled = false;

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      timers.forEach(clearTimeout);
      controller.abort();
      fn(value);
    };

    const launch = () => {
      if (settled || next >= models.length) return;
      const model = models[next++];
      pending++;
      callModel(model, apiKey, contents, controller.signal)
        .then((r) => finish(resolve, r))
        .catch((e) => {
          errors.push(e.message);
          pending--;
          if (next < models.length) launch();
          else if (pending === 0) finish(reject, new Error(errors.join(' · ')));
        });
      // Start a backup if this one is slow.
      if (next < models.length) timers.push(setTimeout(launch, HEDGE_MS));
    };

    timers.push(setTimeout(() => finish(reject, new Error('gemini timeout')), TOTAL_MS));
    signal?.addEventListener('abort', () => finish(reject, new Error('aborted')));
    launch();
  });
}
