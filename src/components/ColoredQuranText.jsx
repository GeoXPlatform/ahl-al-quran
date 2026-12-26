import { useMemo } from 'react';

// Arabic combining diacritics & Quranic mark ranges
const COMBINING_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/;

const FATHA_SET = new Set(['\u064E', '\u064B']); // الفتحة وتنوين الفتح
const DAMMA_SET = new Set(['\u064F', '\u064C']); // الضمة وتنوين الضم
const KASRA_SET = new Set(['\u0650', '\u064D']); // الكسرة وتنوين الكسر
const SUKUN_SET = new Set(['\u0652', '\u06E1']); // السكون
const MADD_WAQF_SET = new Set([
  '\u0653', // Maddah above (ٓ)
  '\u0670', // Dagger Alif (ٰ)
  '\u06E5', // Small Waw
  '\u06E6', // Small Ya
  '\u06D6', '\u06D7', '\u06D8', '\u06D9', '\u06DA', '\u06DB', '\u06DC', // Waqf signs
  '\u06E2', '\u06ED', // Authentic Iqlab small meem
]);

/**
 * Determines the primary Tashkeel color class for a grapheme cluster (base letter + its marks).
 * Grouping base letter + combining marks ensures Chrome, Android, and Safari actually paint
 * the Harakah color clearly while keeping HarfBuzz Arabic cursive letter joining 100% intact.
 */
function classifyCluster(cluster) {
  let hasMaddWaqf = false;
  let hasFatha = false;
  let hasDamma = false;
  let hasKasra = false;
  let hasSukun = false;

  for (const ch of cluster) {
    if (MADD_WAQF_SET.has(ch)) hasMaddWaqf = true;
    else if (FATHA_SET.has(ch)) hasFatha = true;
    else if (DAMMA_SET.has(ch)) hasDamma = true;
    else if (KASRA_SET.has(ch)) hasKasra = true;
    else if (SUKUN_SET.has(ch)) hasSukun = true;
  }

  // Madd/Waqf marks take priority (so مد لازم/متصل/ألف خنجرية/علامات الوقف stand out clearly)
  if (hasMaddWaqf) return 'tk-madd';
  // Primary vowel colors (even when combined with Shadda so reader knows فتحة vs ضمة vs كسرة)
  if (hasFatha) return 'tk-fatha';
  if (hasDamma) return 'tk-damma';
  if (hasKasra) return 'tk-kasra';
  if (hasSukun) return 'tk-sukun';
  // Unvoweled / silent / madd letters remain in classic dark ink
  return null;
}

/**
 * Renders authentic Uthmani Quranic text with optional color-coded Tashkeel.
 * Only CSS color is applied on cluster spans so Arabic cursive joining is completely preserved.
 */
export function ColoredQuranText({ text, colorize = true }) {
  const clusters = useMemo(() => {
    if (!colorize || !text) return null;
    const rawClusters = [];

    for (const ch of text) {
      if (COMBINING_RE.test(ch) && rawClusters.length > 0) {
        rawClusters[rawClusters.length - 1] += ch;
      } else {
        rawClusters.push(ch);
      }
    }

    // Merge consecutive clusters that share the exact same color class for minimal DOM nodes
    const merged = [];
    for (const cl of rawClusters) {
      const cls = classifyCluster(cl);
      const prev = merged[merged.length - 1];
      if (prev && prev.cls === cls) {
        prev.t += cl;
      } else {
        merged.push({ t: cl, cls });
      }
    }
    return merged;
  }, [text, colorize]);

  if (!colorize || !clusters) {
    return <>{text}</>;
  }

  return (
    <>
      {clusters.map((seg, idx) =>
        seg.cls ? (
          <span key={idx} className={seg.cls}>
            {seg.t}
          </span>
        ) : (
          <span key={idx}>{seg.t}</span>
        )
      )}
    </>
  );
}

/**
 * Compact visual key explaining the Tashkeel color palette using clean full Arabic letters.
 */
export function TashkeelLegend() {
  return (
    <div className="tashkeel-legend" aria-label="دليل ألوان التشكيل">
      <span className="legend-item">
        <span className="legend-dot" style={{ background: 'var(--tk-fatha)' }} />
        <span>
          الفتحة (<strong className="tk-fatha">بَ بً</strong>)
        </span>
      </span>
      <span className="legend-item">
        <span className="legend-dot" style={{ background: 'var(--tk-damma)' }} />
        <span>
          الضمة (<strong className="tk-damma">بُ بٌ</strong>)
        </span>
      </span>
      <span className="legend-item">
        <span className="legend-dot" style={{ background: 'var(--tk-kasra)' }} />
        <span>
          الكسرة (<strong className="tk-kasra">بِ بٍ</strong>)
        </span>
      </span>
      <span className="legend-item">
        <span className="legend-dot" style={{ background: 'var(--tk-sukun)' }} />
        <span>
          السكون (<strong className="tk-sukun">بْ</strong>)
        </span>
      </span>
      <span className="legend-item">
        <span className="legend-dot" style={{ background: 'var(--tk-madd)' }} />
        <span>
          المد والوقف (<strong className="tk-madd">بَٰ ۖ</strong>)
        </span>
      </span>
    </div>
  );
}
