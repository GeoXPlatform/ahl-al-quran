const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * Converts Western digits to Eastern Arabic-Indic digits for authentic Mushaf display.
 */
export function toArabicDigits(value) {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/**
 * Normalizes Arabic text strictly for search comparison.
 * Never use this for displaying Quranic verses; always render the untouched Uthmani text.
 */
export function normalizeArabicForSearch(text) {
  if (!text) return '';
  return text
    // Remove Uthmani diacritics, small letters, and waqf marks
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // Normalize Alif variants (including Alif Wasla ٱ)
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize Alif Maqsura / Ya
    .replace(/ى/g, 'ي')
    // Normalize Ta Marbuta
    .replace(/ة/g, 'ه')
    // Remove tatweel
    .replace(/\u0640/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Returns the verified verse-by-verse MP3 audio URL from Islamic Network CDN.
 */
export function getAyahAudioUrl(reciterId, globalAyahNumber) {
  return `https://cdn.islamic.network/quran/audio/128/${reciterId}/${globalAyahNumber}.mp3`;
}

/**
 * Safely reads JSON from localStorage with fallback.
 */
export function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Safely saves JSON to localStorage.
 */
export function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
