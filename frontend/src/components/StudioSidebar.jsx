export default function StudioSidebar({
  isArabic,
  analysis,
  authUser,
  artworkCount,
  aiBusy,
  onGenerate,
  onGallery,
  onScan,
}) {
  const t = (ar, en) => (isArabic ? ar : en)
  return (
    <aside className="side-rail">
      <section className="rail-card generate-card">
        <div className="rail-card-top">
          <span className="eyebrow">{t('مساحة الإبداع', 'CREATIVE OUTPUT')}</span>
          <span className="rail-icon" aria-hidden="true">
            ✳
          </span>
        </div>
        <h3>{t('حوّل نمط المكعب إلى عمل فني.', 'Make the signal visible.')}</h3>
        <p>
          {t(
            'اطلب من Gemini تفسير حالة مكعبك، ثم حوّل الفكرة إلى صورة عبر Cloudflare.',
            'Ask Gemini to interpret your cube, then turn its art direction into a Cloudflare image.',
          )}
        </p>
        <button className="primary-button wide-button" onClick={onGenerate} disabled={aiBusy}>
          {aiBusy ? t('جاري الإنشاء…', 'Creating…') : t('إنشاء عمل فني', 'Generate artwork')}
        </button>
        <small>
          {t(
            'المحادثة عبر Gemini والصور عبر Cloudflare. قد تُحتسب رسوم حسب الاستخدام.',
            'Gemini chat and Cloudflare images. Usage charges may apply.',
          )}
        </small>
      </section>
      <section className="rail-card analysis-mini">
        <div className="rail-heading">
          <span className="eyebrow">{t('ملامح النمط', 'SIGNAL PROFILE')}</span>
          <span className="equalizer" aria-hidden="true">
            ▂ ▅ ▃ ▇ ▄
          </span>
        </div>
        <div className="mini-stat">
          <span>{t('التعقيد البصري', 'VISUAL COMPLEXITY')}</span>
          <b dir="ltr">{analysis.visualComplexity}%</b>
        </div>
        <div className="mini-stat">
          <span>{t('درجة النمط', 'PATTERN SCORE')}</span>
          <b dir="ltr">{analysis.patternScore}%</b>
        </div>
        <div className="mini-stat">
          <span>{t('إنتروبيا الألوان', 'COLOR ENTROPY')}</span>
          <b dir="ltr">{analysis.colorEntropy.toFixed(2)}</b>
        </div>
        <div className="mini-bars" aria-hidden="true">
          {[
            analysis.symmetryScore,
            analysis.visualComplexity,
            analysis.patternScore,
            analysis.moveIntensity,
            analysis.warmColorRatio * 100,
            analysis.colorEntropy * 38,
            analysis.visualComplexity,
            analysis.symmetryScore,
          ].map((v, i) => (
            <i key={i} style={{ height: `${Math.max(12, v)}%` }} />
          ))}
        </div>
      </section>
      <section className="rail-card save-card">
        <div className="save-symbol" aria-hidden="true">
          ▧
        </div>
        <div className="save-copy">
          <b>
            {authUser
              ? t('معرضك جاهز', 'Your gallery is ready')
              : t('احتفظ بإبداعاتك', 'Keep your favorite states')}
          </b>
          <p>
            {authUser
              ? t(
                  `الأعمال المحفوظة: ${artworkCount.toLocaleString('ar')}`,
                  `${artworkCount} saved ${artworkCount === 1 ? 'study' : 'studies'}`,
                )
              : t(
                  'سجّل الدخول لحفظ أعمالك في معرضك الخاص.',
                  'Sign in to save cube studies privately.',
                )}
          </p>
        </div>
        <button
          className="gallery-open"
          onClick={onGallery}
          aria-label={t('فتح المعرض', 'Open gallery')}
        >
          {t('فتح', 'Open')}
        </button>
      </section>
      <section className="rail-card scan-promo">
        <div className="scan-promo-copy">
          <span className="eyebrow">{t('مكعبك الحقيقي', 'IN THE REAL WORLD')}</span>
          <h3>{t('أحضر مكعبك إلى المشهد.', 'Bring a cube in.')}</h3>
          <p>
            {t(
              'صوّر الأوجه أو حدّد ألوانها يدويًا.',
              'Photograph each face or choose its colors manually.',
            )}
          </p>
          <button className="text-button" onClick={onScan}>
            {t('فتح ماسح المكعب', 'Open scanner')}
          </button>
        </div>
        <div className="scan-art" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </section>
      <div className="rail-foot">
        <span>{t('روبيك AI · مساحة التجربة', 'RUBIK AI / FIELD NOTES')}</span>
        <span>{t('حرّك · لاحظ · ابتكر', 'MOVE · NOTICE · CREATE')}</span>
      </div>
    </aside>
  )
}
