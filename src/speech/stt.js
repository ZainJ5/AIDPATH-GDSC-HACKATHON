// Speech-to-text through the browser's Web Speech API (Chrome, Edge, Safari).
// Urdu recognition uses ur-PK. Where the API is missing (Firefox) the app falls
// back to the text box and tap targets.

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const sttSupported = Boolean(SR);

/**
 * Listen for one utterance.
 * Exactly one of onFinal(text) / onEnd(reason) is called, unless stop() is
 * called first. reason: 'silence' | 'denied' | 'error'.
 */
export function listen({ lang, onInterim, onFinal, onEnd }) {
  if (!SR) {
    onEnd?.('unsupported');
    return () => {};
  }
  const rec = new SR();
  rec.lang = lang === 'en' ? 'en-US' : 'ur-PK';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;

  let finalText = '';
  let interim = '';
  let reason = 'silence';
  let cancelled = false;

  rec.onresult = (e) => {
    interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    onInterim?.((finalText + interim).trim());
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') reason = 'denied';
    else if (e.error !== 'no-speech' && e.error !== 'aborted') reason = 'error';
  };
  rec.onend = () => {
    if (cancelled) return;
    const text = (finalText || interim).trim();
    if (text) onFinal?.(text);
    else onEnd?.(reason);
  };

  try {
    rec.start();
  } catch {
    onEnd?.('error');
  }
  return () => {
    cancelled = true;
    try { rec.abort(); } catch { /* ignore */ }
  };
}
