import { useEffect, useRef, useState } from 'react';
import { Award, Download, Share2 } from 'lucide-react';
import { toArabicDigits } from '../utils/arabic';
import { formatAssignmentSummary } from './TeacherAdminView';

const DUAS = [
  'اللهم اجعل القرآن العظيم ربيع قلوبنا ونور صدورنا، وبارك في حفظك وثبّته في صدرك، واجعله حجةً لك لا عليك، وبلّغك به أعلى درجات الجنان.',
  'هنيئاً لك هذا الإنجاز المبارك! أسأل الله أن يلبسك به تاج الوقار، ويجعلك من أهل القرآن الذين هم أهل الله وخاصته، ويزيدك هدى وتوفيقاً.',
  'ما شاء الله تبارك الله! زادك الله علماً وإتقاناً، وثبّت كتابه في قلبك ولسانك، وجعله نوراً يضيء حياتك في الدنيا والآخرة.',
];

function wrapArabicCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export default function CertificateGenerator({
  quranData,
  students,
  adminName,
  todayAssignment,
}) {
  const canvasRef = useRef(null);
  const [selectedId, setSelectedId] = useState(students[0]?.id || '');
  const [recipientName, setRecipientName] = useState(students[0]?.name || 'طالبة أهل القرآن');
  const [wirdLabel, setWirdLabel] = useState(() =>
    formatAssignmentSummary(students[0]?.assignment || todayAssignment, quranData)
  );
  const [scorePct, setScorePct] = useState(
    students[0]?.liveProgress?.accuracyPct || 100
  );
  const [duaText, setDuaText] = useState(DUAS[0]);
  const [shareNote, setShareNote] = useState('');

  function handleSelectStudent(id) {
    setSelectedId(id);
    const st = students.find((s) => s.id === id);
    if (!st) return;
    setRecipientName(st.name);
    setWirdLabel(formatAssignmentSummary(st.assignment || todayAssignment, quranData));
    setScorePct(st.liveProgress?.accuracyPct || 100);
  }

  // Render high-resolution (1080x1350) luxury Islamic certificate onto HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const W = 1080;
      const H = 1350;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';

      // 1. Rich Emerald & Warm Parchment Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#082E22');
      bgGrad.addColorStop(0.5, '#0E4D3A');
      bgGrad.addColorStop(1, '#07271D');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle Islamic geometric watermark pattern
      ctx.save();
      ctx.strokeStyle = 'rgba(225, 192, 114, 0.08)';
      ctx.lineWidth = 1.5;
      for (let x = 60; x < W; x += 120) {
        for (let y = 60; y < H; y += 120) {
          ctx.strokeRect(x - 24, y - 24, 48, 48);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-24, -24, 48, 48);
          ctx.restore();
        }
      }
      ctx.restore();

      // 2. Inner Illuminated Ivory Manuscript Card
      const pad = 64;
      ctx.fillStyle = '#FBF6E9';
      ctx.beginPath();
      ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 34);
      ctx.fill();

      // Double Gilded Gold Borders
      ctx.strokeStyle = '#C59B43';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2, 26);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(14, 77, 58, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad + 28, pad + 28, W - (pad + 28) * 2, H - (pad + 28) * 2, 20);
      ctx.stroke();

      // 3. Top Emerald Arch Banner
      ctx.fillStyle = '#0E4D3A';
      ctx.beginPath();
      ctx.roundRect(pad + 60, pad + 56, W - (pad + 60) * 2, 148, 22);
      ctx.fill();
      ctx.strokeStyle = '#D9B667';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Top Rub el Hizb Star Emblem
      ctx.save();
      ctx.translate(W / 2, pad + 56);
      ctx.fillStyle = '#0A3629';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E8C97E';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.restore();

      ctx.fillStyle = '#F5DCA0';
      ctx.font = '700 34px "Amiri", serif';
      ctx.fillText('بسم الله الرحمن الرحيم', W / 2, pad + 118);

      ctx.fillStyle = '#FFFAF0';
      ctx.font = '700 46px "Aref Ruqaa", "Amiri", serif';
      ctx.fillText('أهل القرآن وخاصته', W / 2, pad + 178);

      // 4. Certificate Title
      ctx.fillStyle = '#8C661C';
      ctx.font = '700 44px "Amiri", serif';
      ctx.fillText('✦  شهادة تهنئة وتكريم  ✦', W / 2, 355);

      ctx.fillStyle = '#52493A';
      ctx.font = '500 30px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('تتقدّم إدارة الحلقة بخالص التهنئة والتقدير إلى', W / 2, 420);

      // 5. Recipient Name Banner
      ctx.fillStyle = '#0E4D3A';
      ctx.font = '700 68px "Aref Ruqaa", "Amiri", serif';
      ctx.fillText(recipientName || 'حافظ القرآن', W / 2, 515);

      // Gold decorative underline
      const lineGrad = ctx.createLinearGradient(280, 0, 800, 0);
      lineGrad.addColorStop(0, 'transparent');
      lineGrad.addColorStop(0.5, '#C59B43');
      lineGrad.addColorStop(1, 'transparent');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(280, 545);
      ctx.lineTo(800, 545);
      ctx.stroke();

      // 6. Achievement Score Medallion (e.g. ١٠٠٪)
      ctx.save();
      ctx.fillStyle = '#F7EED8';
      ctx.beginPath();
      ctx.roundRect(220, 580, W - 440, 155, 24);
      ctx.fill();
      ctx.strokeStyle = '#C59B43';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#0E4D3A';
      ctx.font = '700 58px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(`نسبة الإتقان: ${toArabicDigits(scorePct)}٪`, W / 2, 650);

      ctx.fillStyle = '#7A5918';
      ctx.font = '600 30px "Amiri", serif';
      const cleanWird = `في تسميع ومراجعة: ${wirdLabel}`;
      const wirdLines = wrapArabicCanvasText(ctx, cleanWird, W - 480);
      ctx.fillText(wirdLines[0] || cleanWird, W / 2, 706);
      ctx.restore();

      // 7. Heartfelt Islamic Dua Box
      ctx.fillStyle = '#2B241A';
      ctx.font = '400 34px "Amiri", serif';
      const duaLines = wrapArabicCanvasText(ctx, `«${duaText.trim()}»`, W - 260);
      let y = 825;
      for (const line of duaLines.slice(0, 5)) {
        ctx.fillText(line, W / 2, y);
        y += 58;
      }

      // 8. Footer: Date & Teacher Signature
      const todayStr = new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      ctx.strokeStyle = 'rgba(197, 155, 67, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(150, 1110);
      ctx.lineTo(W - 150, 1110);
      ctx.stroke();

      ctx.fillStyle = '#6D6250';
      ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('بإشراف وتقدير', W - 270, 1160);
      ctx.fillText('التاريخ', 270, 1160);

      ctx.fillStyle = '#0E4D3A';
      ctx.font = '700 32px "Amiri", serif';
      ctx.fillText(adminName || 'إدارة حلقة أهل القرآن', W - 270, 1210);
      ctx.fillText(todayStr, 270, 1210);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw);
    } else {
      draw();
    }
  }, [recipientName, wirdLabel, scorePct, duaText, adminName]);

  function downloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `تكريم-${recipientName.replace(/\s+/g, '-')}.png`;
    a.click();
    setShareNote('تم تحميل صورة الشهادة بجودة عالية ✓');
  }

  async function shareToWhatsApp() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const message = `🌟 تهنئة وتكريم من حلقة *أهل القرآن وخاصته* 🌟\n\nمبارك لـ *${recipientName}* تحقيق نسبة *${toArabicDigits(scorePct)}٪* في ورد: ${wirdLabel}\n\n🤲 ${duaText}\n\n— ${adminName}`;

    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const file = blob ? new File([blob], `تكريم-${recipientName}.png`, { type: 'image/png' }) : null;

      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'شهادة تهنئة وتكريم — أهل القرآن وخاصته',
          text: message,
          files: [file],
        });
        setShareNote('تم فتح نافذة المشاركة بالصورة مباشرة ✓');
        return;
      }
    } catch {
      // Fallback below
    }

    // Desktop / non-WebShare fallback: download image + open WhatsApp message
    downloadPng();
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setShareNote('تم تحميل الصورة وفتح واتساب — أرفق الصورة مباشرة في المحادثة ✓');
  }

  return (
    <section className="card" style={{ padding: 20, borderColor: 'var(--border-gold)' }}>
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="section-title">
            <Award size={20} color="var(--gold-600)" />
            <span>صانع بطاقة التهنئة والتكريم (صورة جاهزة لواتساب)</span>
          </h2>
          <p className="section-sub">
            اختر العضو أو اكتب اسمه ونسبة إنجازه، وأرسل له بطاقة تكريم فاخرة بالدعاء مباشرة على واتساب
          </p>
        </div>
      </div>

      <div className="cert-builder-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              اختر من قائمة الأعضاء (لتعبئة بياناته تلقائياً)
            </label>
            <select
              id="cert-student-select"
              className="select"
              value={selectedId}
              onChange={(e) => handleSelectStudent(e.target.value)}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({toArabicDigits(s.liveProgress?.accuracyPct || 100)}٪)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              الاسم الظاهر على الشهادة
            </label>
            <input
              id="cert-recipient-name"
              type="text"
              className="input"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 8 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                الورد المنجز
              </label>
              <input
                type="text"
                className="input"
                value={wirdLabel}
                onChange={(e) => setWirdLabel(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                نسبة الإنجاز (٪)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                className="input"
                value={scorePct}
                onChange={(e) => setScorePct(Math.max(1, Math.min(100, Number(e.target.value) || 100)))}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              نص الدعاء والتهنئة
            </label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              {DUAS.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  className={`filter-pill ${duaText === d ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => setDuaText(d)}
                >
                  دعاء {toArabicDigits(i + 1)}
                </button>
              ))}
            </div>
            <textarea
              className="textarea"
              rows={3}
              value={duaText}
              onChange={(e) => setDuaText(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <button
              id="cert-share-wa-btn"
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={shareToWhatsApp}
            >
              <Share2 size={16} />
              <span>مشاركة الصورة على واتساب</span>
            </button>
            <button
              id="cert-download-btn"
              type="button"
              className="btn btn-gold"
              onClick={downloadPng}
            >
              <Download size={16} />
              <span>تحميل PNG</span>
            </button>
          </div>

          {shareNote && (
            <div style={{ fontSize: '0.82rem', color: 'var(--status-success-ink)', fontWeight: 600 }}>
              {shareNote}
            </div>
          )}
        </div>

        {/* Live Certificate Preview */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <canvas
            ref={canvasRef}
            className="cert-preview-canvas"
            aria-label="معاينة شهادة التهنئة والتكريم"
          />
        </div>
      </div>
    </section>
  );
}
