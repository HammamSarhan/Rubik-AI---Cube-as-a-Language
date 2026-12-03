import { useEffect, useRef, useState } from 'react'
import CubeView from '../components/CubeView'
import { solvedCube, turnFace } from '../cube/state'
import {
  applyMoves,
  dailyChallenge,
  levels,
  nextHint,
  patterns,
  reduceTrail,
  solvedFaces,
} from './challenges'
import './arcade.css'

const STORE = 'rubik-arcade-best-v1'
function readRecords(day) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE))
    if (saved?.day !== day || !saved.levels || typeof saved.levels !== 'object') return {}
    return Object.fromEntries(
      Object.entries(saved.levels).filter(
        ([key, value]) =>
          levels.some((level) => level.id === key) &&
          value &&
          Number.isFinite(value.time) &&
          value.time > 0 &&
          Number.isInteger(value.turns) &&
          value.turns > 0,
      ),
    )
  } catch {
    return {}
  }
}
function formatTime(ms) {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(
      2,
      '0',
    )}:${(seconds % 60).toString().padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`
}

export default function ArcadePage({ isArabic, onStudio }) {
  const t = (ar, en) => (isArabic ? ar : en)
  const [day] = useState(() => new Date().toISOString().slice(0, 10))
  const [level, setLevel] = useState(levels[0])
  const [cube, setCube] = useState(solvedCube)
  const [phase, setPhase] = useState('ready')
  const [elapsed, setElapsed] = useState(0)
  const [turns, setTurns] = useState(0)
  const [trail, setTrail] = useState([])
  const [hintOpen, setHintOpen] = useState(false)
  const [assisted, setAssisted] = useState(false)
  const [records, setRecords] = useState(() => readRecords(day))
  const [storageNotice, setStorageNotice] = useState(false)
  const [selected, setSelected] = useState(null)
  const started = useRef(0)
  const live = useRef({ cube, phase, trail, turns })
  useEffect(() => {
    live.current = { cube, phase, trail, turns }
  }, [cube, phase, trail, turns])
  useEffect(() => {
    if (phase !== 'playing') return
    const interval = setInterval(() => setElapsed(performance.now() - started.current), 100)
    return () => clearInterval(interval)
  }, [phase])

  function start(target = level) {
    const challenge = dailyChallenge(day, target)
    setCube(challenge.cube)
    setTrail(challenge.moves)
    setLevel(target)
    setElapsed(0)
    setTurns(0)
    setHintOpen(false)
    setAssisted(false)
    setSelected(null)
    setPhase('playing')
    started.current = performance.now()
    live.current = { cube: challenge.cube, trail: challenge.moves, phase: 'playing', turns: 0 }
  }
  function turn(face, clockwise = true) {
    const current = live.current
    if (current.phase !== 'playing' && current.phase !== 'pattern') return
    const next = turnFace(current.cube, face, clockwise)
    const sequence = reduceTrail([...current.trail, face + (clockwise ? '' : "'")])
    const count = current.turns + 1
    const won = current.phase === 'playing' && solvedFaces(next) === 6
    live.current = { cube: next, trail: sequence, phase: won ? 'won' : current.phase, turns: count }
    setCube(next)
    setTrail(sequence)
    setTurns(count)
    setHintOpen(false)
    if (won) {
      const time = performance.now() - started.current
      setElapsed(time)
      setPhase('won')
      if (!assisted && (!records[level.id] || time < records[level.id].time)) {
        const updated = { ...records, [level.id]: { time, turns: count } }
        setRecords(updated)
        try {
          localStorage.setItem(STORE, JSON.stringify({ day, levels: updated }))
        } catch {
          setStorageNotice(true)
        }
      }
    }
  }
  function preview(pattern) {
    setPhase('pattern')
    setSelected(pattern)
    setCube(applyMoves(solvedCube(), pattern.moves))
    setTurns(0)
    setTrail([])
    setElapsed(0)
    setHintOpen(false)
  }
  function revealHint() {
    setAssisted(true)
    setHintOpen(true)
  }
  const hint = nextHint(trail)
  const faces = solvedFaces(cube)
  const record = records[level.id]
  return (
    <main className="arcade page-wrap">
      <header className="arcade-intro">
        <div>
          <span className="eyebrow">
            {t('روبيك AI / مساحة اللعب', 'RUBIK AI / PLAY SOMETHING REAL')}
          </span>
          <h1>
            {t('جرّب. ركّز.', 'Less thinking.')}
            <br />
            <em>{t('واكسب كل حركة.', 'More turning.')}</em>
          </h1>
          <p>
            {t(
              'ابدأ بخلط قصير، أعد ترتيب الألوان، وراقب تطوّرك. مساحة صغيرة للعب والتعلّم.',
              'Small scrambles, satisfying patterns, and a little friendly competition with yourself.',
            )}
          </p>
        </div>
        <div className="arcade-day">
          <span className="arcade-spark" aria-hidden="true">
            ✳
          </span>
          <div>
            <span>{t('تحدّي اليوم', 'TODAY’S CHALLENGE')}</span>
            <b dir="ltr">{day}</b>
            <small>{t('يتجدّد يوميًا بتوقيت UTC', 'A new scramble each day · UTC')}</small>
          </div>
        </div>
      </header>
      <section className="arcade-layout" aria-label={t('تحديات المكعب', 'Cube challenges')}>
        <aside className="arcade-missions">
          <span className="eyebrow">{t('اختر التحدّي', 'CHOOSE YOUR CHALLENGE')}</span>
          {levels.map((item) => (
            <button
              key={item.id}
              className={`mission ${level.id === item.id && phase !== 'pattern' ? 'selected' : ''}`}
              style={{ '--mission': item.color }}
              onClick={() => start(item)}
            >
              <span className="mission-emblem" aria-hidden="true">
                {item.moves === 3 ? '◈' : item.moves === 6 ? '✳' : '✦'}
              </span>
              <span>
                <b>{isArabic ? item.ar : item.name}</b>
                <small>{t(`خلط من ${item.moves} حركات`, `${item.moves}-move scramble`)}</small>
              </span>
              <span className="mission-play" aria-hidden="true">
                ▷
              </span>
            </button>
          ))}
          <div className="arcade-record">
            <span>{t('أفضل وقت اليوم', 'YOUR BEST TODAY')}</span>
            <b dir="ltr">{record ? formatTime(record.time) : '—'}</b>
            <p>
              {t(
                'الأوقات بدون تلميحات تُحفظ على هذا الجهاز فقط.',
                'Unassisted times are saved on this device only.',
              )}
            </p>
            {storageNotice && (
              <p role="status">
                {t('المتصفح لم يسمح بحفظ النتيجة.', 'Your browser could not save this result.')}
              </p>
            )}
          </div>
        </aside>
        <div className="arcade-board">
          <div className="arcade-board-top">
            <span className="arcade-badge">
              {phase === 'pattern'
                ? t('تجربة حرّة', 'PATTERN PLAY')
                : phase === 'won'
                  ? t('اكتمل التحدّي', 'BEAUTIFULLY SOLVED')
                  : t('تحدّي يومي', 'DAILY SCRAMBLE')}
            </span>
            <span>{t('بدون API', 'NO API NEEDED')}</span>
          </div>
          <CubeView
            cube={cube}
            onTurn={turn}
            disabled={phase === 'ready' || phase === 'won'}
            isArabic={isArabic}
          />
          <div className="arcade-board-bottom">
            <div>
              <span>{t('الوقت', 'TIME')}</span>
              <b dir="ltr">{formatTime(elapsed)}</b>
            </div>
            <div>
              <span>{t('الحركات', 'TURNS')}</span>
              <b>{turns}</b>
            </div>
            <div>
              <span>{t('أوجه مكتملة', 'SOLVED FACES')}</span>
              <b dir="ltr">
                {faces}
                <small> / 6</small>
              </b>
            </div>
          </div>
        </div>
        <aside className="arcade-coach" aria-live="polite">
          <span className="eyebrow">{t('خطوتك التالية', 'YOUR NEXT LITTLE WIN')}</span>
          <h2>
            {phase === 'won'
              ? t('كل الألوان عادت.', 'Back in perfect order.')
              : phase === 'pattern'
                ? isArabic
                  ? selected?.ar
                  : selected?.name
                : t('أعد الألوان إلى مكانها.', 'Bring the colors home.')}
          </h2>
          <p>
            {phase === 'won'
              ? t(
                  assisted
                    ? 'أكملت التحدّي بمساعدة التلميحات. جرّبه مرة ثانية بدونها لتحفظ أفضل وقت.'
                    : 'أكملت التحدّي بدون تلميحات. وقتك محفوظ على هذا الجهاز إذا كان الأفضل اليوم.',
                  assisted
                    ? 'Solved with a little help. Try again without hints to record a personal best.'
                    : 'An unassisted finish. Your best time for today is saved on this device.',
                )
              : phase === 'pattern'
                ? t(
                    'اسحب الأوجه لتعدّل النمط، أو خذه إلى الاستوديو لتصنع منه عملًا فنيًا.',
                    'Turn a face to make this pattern your own, or take it to the studio and create artwork from it.',
                  )
                : t(
                    'الهدف: ستة أوجه، لون واحد لكل وجه. اسحب الوجه لتحريكه، أو اسحب الخلفية لتدوير المنظور.',
                    'The goal: six faces, one color per face. Swipe a face to turn it, or drag the background to look around.',
                  )}
          </p>
          <div
            className="arcade-progress"
            role="progressbar"
            aria-label={t('الأوجه المكتملة', 'Solved faces')}
            aria-valuemin={0}
            aria-valuemax={6}
            aria-valuenow={faces}
          >
            {Array.from({ length: 6 }, (_, i) => (
              <i className={i < faces ? 'filled' : ''} key={i} />
            ))}
          </div>
          {phase === 'pattern' ? (
            <button className="primary-button" onClick={() => onStudio(cube)}>
              {t('جرّبه في الاستوديو', 'Take it to the studio')}
            </button>
          ) : (
            <button className="primary-button" onClick={() => start()}>
              {phase === 'ready'
                ? t('ابدأ التحدّي', 'Start challenge')
                : t('ابدأ من جديد', 'Try this scramble again')}
            </button>
          )}
          {phase === 'playing' && (
            <>
              <button className="quiet-button" onClick={revealHint}>
                {t('أحتاج تلميحًا', 'A little hint, please')}
              </button>
              {hintOpen && (
                <div className="arcade-hint">
                  <span>{t('الخطوة المقترحة', 'TRY THIS TURN')}</span>
                  <b dir="ltr">{hint || '✓'}</b>
                  <p>
                    {t(
                      'التلميح يتتبّع الحركات عكسيًا؛ ليس بالضرورة أقصر حل. استخدامه يستبعد الوقت من أفضل النتائج.',
                      'Hints retrace moves toward the solved state; they are not an optimal solver. Using hints excludes this run from personal bests.',
                    )}
                  </p>
                  {hint && (
                    <button
                      className="quiet-button"
                      onClick={() => turn(hint[0], !hint.endsWith("'"))}
                    >
                      {t('طبّق الحركة', 'Play this turn')}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
          <div className="arcade-notation">
            <b>{t('لغة الحركات', 'A LITTLE CUBE LANGUAGE')}</b>
            <p>
              {t(
                'R اليمين · L اليسار · U الأعلى · D الأسفل · F الأمام · B الخلف. الرمز ′ يعني عكس الساعة، و2 تعني نصف دورة.',
                'R right · L left · U top · D bottom · F front · B back. A prime (′) reverses a turn. A 2 means a half turn.',
              )}
            </p>
          </div>
        </aside>
      </section>
      <section className="arcade-patterns">
        <div className="arcade-shelf-heading">
          <div>
            <span className="eyebrow">{t('مكتبة الأنماط', 'THE PATTERN SHELF')}</span>
            <h2>{t('نمط جديد في بضع حركات.', 'A few moves. A different cube.')}</h2>
          </div>
          <p>{t('كل نمط يبدأ من مكعب محلول.', 'Every pattern starts from a solved cube.')}</p>
        </div>
        <div className="arcade-pattern-grid">
          {patterns.map((pattern) => (
            <button
              key={pattern.id}
              className={`arcade-pattern ${selected?.id === pattern.id ? 'active' : ''}`}
              style={{ '--pattern': pattern.color }}
              onClick={() => preview(pattern)}
            >
              <div className={`pattern-tiles ${pattern.id}`} aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
              <div>
                <span className="eyebrow">{t('نمط تفاعلي', 'PLAYABLE PATTERN')}</span>
                <h3>{isArabic ? pattern.ar : pattern.name}</h3>
                <p>{isArabic ? pattern.arDescription : pattern.description}</p>
                <code dir="ltr">{pattern.moves}</code>
                <span className="pattern-cta">
                  {t('جرّب النمط', 'Try the pattern')} <span aria-hidden="true">▷</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}
