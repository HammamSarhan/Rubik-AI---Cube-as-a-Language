import CubeView from '../components/CubeView'
import StudioSidebar from '../components/StudioSidebar'

export default function StudioPage({
  isArabic,
  title,
  cube,
  history,
  canUndo,
  canRedo,
  actions,
  analysis,
  analysisOpen,
  onToggleAnalysis,
  interpretation,
  aiBusy,
  message,
  onDismissMessage,
  artworkCount,
  authUser,
  onGenerate,
  onGallery,
  onScan,
}) {
  return (
    <main className="studio-layout">
      <section className="studio-main">
        <div className="page-kicker">
          <div>
            <span className="eyebrow">
              <i /> {isArabic ? 'مساحة الإبداع' : 'CREATIVE WORKSPACE'}{' '}
              <span className="live-chip">{isArabic ? 'مباشر' : 'LIVE'}</span>
            </span>
            <h1>
              {title === 'Cube Studio' ? (
                <>
                  Cube <em>Studio</em>
                </>
              ) : (
                title
              )}
            </h1>
          </div>
          <div className="session-label">
            {isArabic ? 'الجلسة' : 'SESSION'} <span>01</span>
            <b className="session-dot" />
          </div>
        </div>
        <div className="workspace-grid">
          <section className="panel cube-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-index">01</span>
                <div>
                  <h2>{isArabic ? 'المكعب التفاعلي' : 'The instrument'}</h2>
                  <p>
                    {isArabic ? 'حرّك وجهًا واكتشف نمطًا جديدًا.' : 'Turn a face. Change the signal.'}
                  </p>
                </div>
              </div>
              <button
                className="icon-button"
                title={isArabic ? 'إعادة ضبط المكعب' : 'Reset cube'}
                onClick={actions.reset}
              >
                ↻
              </button>
            </div>
            <CubeView isArabic={isArabic} cube={cube} onTurn={actions.move} />
            <div className="cube-toolbar">
              <button onClick={actions.undo} disabled={!canUndo}>
                ↶ <span>{isArabic ? 'تراجع' : 'Undo'}</span>
              </button>
              <button onClick={actions.redo} disabled={!canRedo}>
                ↷ <span>{isArabic ? 'إعادة' : 'Redo'}</span>
              </button>
              <div className="toolbar-divider" />
              <button onClick={actions.shuffle}>
                ✣ <span>{isArabic ? 'خلط' : 'Shuffle'}</span>
              </button>
              <button onClick={actions.reset}>
                □ <span>{isArabic ? 'إعادة ضبط' : 'Reset'}</span>
              </button>
            </div>
            <div className="history-strip">
              <span>{isArabic ? 'سجل الحركات' : 'MOVE HISTORY'}</span>
              <div>
                {history.length ? (
                  history.slice(-9).map((m, i) => (
                    <i dir="ltr" key={`${m}-${i}`}>
                      {m}
                    </i>
                  ))
                ) : (
                  <small>{isArabic ? 'ابدأ بأول حركة' : 'Make your first move'}</small>
                )}
              </div>
              <span className="history-count">{history.length.toString().padStart(2, '0')}</span>
            </div>
          </section>
        </div>
        <section className="panel analysis-panel">
          <button className="analysis-toggle" onClick={onToggleAnalysis}>
            <div>
              <span className="panel-index">03</span>
              <div>
                <h2>{isArabic ? 'قراءة المكعب' : 'Read the cube'}</h2>
                <p>
                  {isArabic
                    ? 'قياسات محسوبة من حالة المكعب وتسلسل حركاتك.'
                    : 'Computed from the current arrangement and move sequence.'}
                </p>
              </div>
            </div>
            <span className="toggle-chevron">{analysisOpen ? '−' : '+'}</span>
          </button>
          {analysisOpen && (
            <div className="analysis-content">
              <div className="analysis-stats grid">
                <div>
                  <span>{isArabic ? 'إنتروبيا الألوان' : 'COLOR ENTROPY'}</span>
                  <b>
                    {analysis.colorEntropy.toFixed(2)}
                    <small>{isArabic ? ' بت' : ' bits'}</small>
                  </b>
                  <div className="stat-track">
                    <i style={{ width: `${(analysis.colorEntropy / 2.6) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <span>{isArabic ? 'التناظر' : 'SYMMETRY'}</span>
                  <b>
                    {analysis.symmetryScore}
                    <small> /100</small>
                  </b>
                  <div className="stat-track">
                    <i style={{ width: `${analysis.symmetryScore}%` }} />
                  </div>
                </div>
                <div>
                  <span>{isArabic ? 'تغيّر الحالة' : 'STATE DELTA'}</span>
                  <b>
                    {analysis.stateDifference.toString().padStart(2, '0')}
                    <small>{isArabic ? ' قطعة' : ' cubies'}</small>
                  </b>
                  <div className="stat-track">
                    <i style={{ width: `${(analysis.stateDifference / 27) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <span>{isArabic ? 'كثافة الحركة' : 'MOVE INTENSITY'}</span>
                  <b>
                    {analysis.moveIntensity}
                    <small> /100</small>
                  </b>
                  <div className="stat-track">
                    <i style={{ width: `${analysis.moveIntensity}%` }} />
                  </div>
                </div>
              </div>
              <div className="color-distribution">
                {Object.entries(analysis.colorDistribution).map(([color, value]) => (
                  <span key={color}>
                    <i style={{ '--swatch': color }} />
                    {value}
                  </span>
                ))}
              </div>
              <div className="analysis-footer">
                <span>
                  {isArabic
                    ? 'تحليل محلي دون طلب API لكل حركة'
                    : 'DETERMINISTIC MAPPING · NO API CALLS PER MOVE'}
                </span>
                <button className="ai-button" disabled={aiBusy} onClick={onGenerate}>
                  {aiBusy ? (
                    <>
                      <i className="spinner" /> {isArabic ? 'جاري قراءة النمط…' : 'Reading signal…'}
                    </>
                  ) : (
                    <>
                      ✦ {isArabic ? 'تفسير النمط بالذكاء الاصطناعي' : 'Ask AI to interpret'}{' '}
                      <span>↗</span>
                    </>
                  )}
                </button>
              </div>
              {interpretation && (
                <div className="interpretation">
                  <span className="eyebrow">
                    {isArabic ? 'تفسير الذكاء الاصطناعي' : 'AI INTERPRETATION'}
                  </span>
                  <b>{interpretation.title}</b>
                  <p>{interpretation.description}</p>
                  <small>
                    {isArabic
                      ? 'يفسّر Gemini نمط المكعب وتولّد Cloudflare الصورة.'
                      : 'Gemini interprets your cube; Cloudflare Workers AI generates the artwork.'}
                  </small>
                </div>
              )}
            </div>
          )}
        </section>
        {message && (
          <div className="notice" role="status">
            {message}
            <button onClick={onDismissMessage}>×</button>
          </div>
        )}
      </section>
      <StudioSidebar
        isArabic={isArabic}
        analysis={analysis}
        authUser={authUser}
        artworkCount={artworkCount}
        aiBusy={aiBusy}
        onGenerate={onGenerate}
        onGallery={onGallery}
        onScan={onScan}
      />
    </main>
  )
}
