// Text matching shared by the on-device brain: Urdu script, Roman Urdu and English.

/** Lower-case, strip Urdu diacritics, unify letter variants, pad with spaces. */
export const norm = (t) =>
  ` ${String(t || '')
    .toLowerCase()
    .replace(/[ً-ْٰ]/g, '') // Urdu diacritics
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ھه]/g, 'ہ')
    .replace(/[.,!?؟،۔"'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;

/** Urdu fragments match as substrings; Latin words must match whole words. `text` is already normalised. */
export const has = (text, list) =>
  list.some((k) => (/^[a-z0-9 ]+$/.test(k) ? text.includes(` ${k} `) || text.includes(` ${k}s `) : text.includes(norm(k).trim())));

/** Whole-word (or whole-phrase) match in any script. `text` is already normalised. */
export const hasWord = (text, list) => list.some((k) => text.includes(norm(k)));

export const wordCount = (text) => text.trim().split(' ').filter(Boolean).length;
