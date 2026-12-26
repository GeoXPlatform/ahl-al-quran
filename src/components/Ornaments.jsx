import { toArabicDigits } from '../utils/arabic';

/**
 * Traditional 8-pointed Rub el Hizb Islamic geometric emblem.
 */
export function RubElHizbEmblem({ size = 24, color = '#E8C97E' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect
        x="11"
        y="11"
        width="26"
        height="26"
        rx="2"
        stroke={color}
        strokeWidth="2.2"
      />
      <rect
        x="11"
        y="11"
        width="26"
        height="26"
        rx="2"
        stroke={color}
        strokeWidth="2.2"
        transform="rotate(45 24 24)"
      />
      <circle cx="24" cy="24" r="5.5" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.16" />
      <circle cx="24" cy="24" r="2" fill={color} />
    </svg>
  );
}

/**
 * Ornate gilded Surah header banner inspired by the Medina Mushaf.
 */
export function SurahHeaderBanner({ name, type, count, number }) {
  return (
    <div className="surah-banner" role="heading" aria-level={2}>
      <span className="surah-banner-side">{type}</span>
      <div className="surah-banner-title">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <RubElHizbEmblem size={18} color="var(--gold-600)" />
          <span>{name}</span>
          <RubElHizbEmblem size={18} color="var(--gold-600)" />
        </span>
      </div>
      <span className="surah-banner-side">
        {toArabicDigits(count)} آية • رقم {toArabicDigits(number)}
      </span>
    </div>
  );
}

/**
 * Authentic centered Basmalah header (only rendered for Surahs 2–8 and 10–114).
 */
export function BismillahBanner({ basmalah }) {
  return (
    <div className="bismillah-line quran-text" aria-label="البسملة">
      {basmalah}
    </div>
  );
}

/**
 * Ornate Islamic Ayah end mark ﴿١﴾ matching printed Medina Mushaf conventions.
 */
export function AyahEndMark({ number, isSajdah }) {
  return (
    <span className="ayah-end-mark" title={`الآية ${toArabicDigits(number)}`}>
      {isSajdah && (
        <span className="sajdah-indicator" title="موضع سجدة تلاوة">
          ۩
        </span>
      )}
      <span>﴿{toArabicDigits(number)}﴾</span>
    </span>
  );
}
