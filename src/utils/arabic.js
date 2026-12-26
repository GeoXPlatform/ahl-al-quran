const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * Distinct harmonious colors for participant initial avatars in live Halaqat.
 */
export const AVATAR_COLORS = [
  '#0E6B4F', // Mosque Emerald
  '#1E5F9E', // Royal Sapphire
  '#9A6318', // Burnished Gold
  '#8B3A62', // Damask Plum
  '#1B7A78', // Deep Teal
  '#B44C32', // Terracotta
  '#4A5598', // Indigo Ink
  '#5D732A', // Olive Grove
  '#7D4E2D', // Cedar Wood
  '#2D6A8E', // Aegean Blue
];

export function getAvatarColor(indexOrName) {
  if (typeof indexOrName === 'number') {
    return AVATAR_COLORS[Math.abs(indexOrName) % AVATAR_COLORS.length];
  }
  const str = String(indexOrName || 'أ');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 10000;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function getFirstArabicLetter(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'ق';
  return Array.from(trimmed)[0];
}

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
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\u0640/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Produces both Imla'i-expanded (dagger alif -> ا) and dagger-stripped variants
 * of an Uthmani Quranic word so Arabic SpeechRecognition matches accurately across all voices.
 */
export function getUthmaniVoiceVariants(uthmaniWord) {
  if (!uthmaniWord) return [''];

  const cleanBase = (raw) =>
    raw
      .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED]/g, '')
      .replace(/\u0640/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[ؤئء]/g, 'ا')
      .replace(/[^\u0621-\u064A]/g, '')
      .trim();

  // Variant 1: Expand Uthmani dagger alif (e.g. ٱلْعَٰلَمِينَ -> العالمين, ٱلصَّلَوٰةَ -> الصلاه)
  const expandedRaw = uthmaniWord
    .replace(/\u0648\u0670/g, 'ا') // وٰ -> ا (الصَّلَوٰةَ)
    .replace(/\u0649\u0670/g, 'ي') // ىٰ -> ي (عَلَىٰ)
    .replace(/\u0670/g, 'ا'); // dagger alif -> ا
  const v1 = cleanBase(expandedRaw);

  // Variant 2: Strip dagger alif (e.g. ٱلرَّحْمَٰنِ -> الرحمن, ذَٰلِكَ -> ذلك)
  const v2 = cleanBase(uthmaniWord.replace(/\u0670/g, ''));

  // Variant 3: Strip trailing silent alif after waw (قَالُوا۟ -> قالو)
  const v3 = v2.endsWith('وا') ? v2.slice(0, -1) : v2;

  return Array.from(new Set([v1, v2, v3].filter(Boolean)));
}

/**
 * Phonetic normalization for forgiving Arabic accent matching (ث/س, ذ/ز, ظ/ز/ض, ه/ت).
 */
function phoneticArabic(str) {
  return str
    .replace(/[أإآٱا]/g, 'ا')
    .replace(/[ةه]/g, 'ه')
    .replace(/[يى]/g, 'ي')
    .replace(/ث/g, 'س')
    .replace(/[ذظ]/g, 'ز');
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/**
 * Evaluates whether a spoken Arabic word matches an authentic Uthmani target word.
 * Returns { matched: boolean, score: number, quality: 'exact' | 'close' | 'mismatch' }.
 */
export function matchSpokenToUthmani(spokenRaw, uthmaniTarget) {
  const spokenVariants = getUthmaniVoiceVariants(spokenRaw);
  const targetVariants = getUthmaniVoiceVariants(uthmaniTarget);

  if (!spokenVariants.length || !targetVariants.length) {
    return { matched: false, score: 0, quality: 'mismatch' };
  }

  let bestScore = 0;

  for (const s of spokenVariants) {
    for (const t of targetVariants) {
      if (s === t) {
        return { matched: true, score: 1, quality: 'exact' };
      }
      const ps = phoneticArabic(s);
      const pt = phoneticArabic(t);
      if (ps === pt) {
        return { matched: true, score: 0.96, quality: 'exact' };
      }

      const maxLen = Math.max(ps.length, pt.length);
      if (maxLen > 0) {
        const dist = levenshtein(ps, pt);
        const sim = 1 - dist / maxLen;
        if (sim > bestScore) bestScore = sim;
      }
    }
  }

  // Short words (1-3 letters like في، من، هو، قل) require tighter match; longer words allow gentle STT variance
  const minTargetLen = Math.min(...targetVariants.map((v) => v.length));
  const threshold = minTargetLen <= 2 ? 0.85 : minTargetLen === 3 ? 0.72 : 0.68;

  if (bestScore >= threshold) {
    return { matched: true, score: bestScore, quality: bestScore >= 0.88 ? 'exact' : 'close' };
  }
  return { matched: false, score: bestScore, quality: 'mismatch' };
}

/**
 * Splits an Arabic spoken transcript into clean non-empty words.
 */
export function tokenizeArabicTranscript(transcript) {
  return String(transcript || '')
    .replace(/[.,،؛؟!()﴿﴾[\]«»"'-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && /[\u0621-\u064A]/.test(w));
}

/**
 * Filters standalone Quranic stop marks that shouldn't be treated as spoken words.
 */
export function isStandaloneWaqfToken(word) {
  const stripped = word.replace(/[\u06D6-\u06ED\u0640\s]/g, '');
  return stripped.length === 0;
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
