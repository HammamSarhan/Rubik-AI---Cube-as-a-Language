import { useEffect, useRef, useState } from 'react'
import CubeView from './CubeView'
import { solveCube } from '../cube/solver'
import { turnFace } from '../cube/state'
import { generateCubeArtwork } from '../ai/gateway'
import { tutorialPrompt } from '../cube/tutorial'

export default function SimulatorPage({
  cube,
  onTurn,
  onReplace,
  onShuffle,
  onReset,
  isArabic,
  authUser,
  onSignIn,
  autoSolve = false,
}) {
  const [moves, setMoves] = useState([])
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const [image, setImage] = useState('')
  const [imageBusy, setImageBusy] = useState(false)
  const [computed, setComputed] = useState(false)
  const [speed, setSpeed] = useState(750)
  const expected = useRef(cube)
  const original = useRef(cube)
  const current = useRef(cube)
  useEffect(() => {
    current.current = cube
  }, [cube])
  useEffect(() => {
    if (autoSolve) solve()
  }, []) // eslint-disable-line
  useEffect(() => {
    if (cube !== expected.current) {
      setMoves([])
      setStep(0)
      setPlaying(false)
      setComputed(false)
      setImage('')
    }
  }, [cube])
  function advance() {
    if (step >= moves.length) {
      setPlaying(false)
      return
    }
    const m = moves[step]
    const next = turnFace(current.current, m[0], !m.endsWith("'"))
    expected.current = next
    onReplace(next)
    setStep((s) => s + 1)
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(advance, speed)
    return () => clearTimeout(timer)
  }, [playing, step, speed]) // eslint-disable-line
  async function solve() {
    setBusy(true)
    setError('')
    setPlaying(false)
    setImage('')
    original.current = cube
    try {
      const result = await solveCube(cube)
      if (current.current !== original.current) return
      expected.current = cube
      setMoves(result)
      setStep(0)
      setComputed(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  function backward() {
    if (!step) return
    setPlaying(false)
    const m = moves[step - 1]
    const next = turnFace(current.current, m[0], m.endsWith("'"))
    expected.current = next
    onReplace(next)
    setStep((s) => s - 1)
  }
  function restart() {
    setPlaying(false)
    expected.current = original.current
    onReplace(original.current)
    setStep(0)
  }
  async function illustrate() {
    if (!authUser) {
      onSignIn()
      return
    }
    setImageBusy(true)
    setError('')
    try {
      setImage(await generateCubeArtwork(tutorialPrompt(original.current, moves)))
    } catch (e) {
      setError(e.message)
    } finally {
      setImageBusy(false)
    }
  }
  return (
    <main className="sim-page page-wrap">
      <div className="sim-heading">
        <span className="eyebrow">RUBIK AI / SIMULATOR</span>
        <h1>{isArabic ? 'مكعبك. كل حركة محسوبة.' : 'Your cube. Every turn matters.'}</h1>
        <p>
          {isArabic
            ? 'حرّك الأوجه بالسحب، أو استخدم الأزرار. اسحب الخلفية لتغيير المنظور وقرّب بعجلة الفأرة.'
            : 'Swipe faces to turn. Drag the background to orbit. Scroll to zoom. Shift + click reverses a turn.'}
        </p>
      </div>
      <div className="sim-layout">
        <section className="sim-board">
          <CubeView isArabic={isArabic} cube={cube} onTurn={onTurn} disabled={busy || playing} />
          <div className="sim-actions">
            <button className="quiet-button" disabled={busy || playing} onClick={onShuffle}>
              {isArabic ? 'خلط المكعب' : 'Scramble'}
            </button>
            <button className="quiet-button" disabled={busy || playing} onClick={onReset}>
              {isArabic ? 'إعادة ضبط' : 'Reset'}
            </button>
            <button className="primary-button" disabled={busy} onClick={solve}>
              {busy
                ? isArabic
                  ? 'جاري حساب الحل…'
                  : 'Computing solution…'
                : isArabic
                  ? 'احسب الحل'
                  : 'Find solution'}
            </button>
          </div>
        </section>
        <aside className="solution-panel">
          <span className="eyebrow">VERIFIED SOLUTION</span>
          <h2>{isArabic ? 'خطوة بخطوة' : 'One move at a time'}</h2>
          <p>
            {isArabic
              ? 'ثبّت اتجاه المكعب: U الأعلى، F الأمام، R اليمين. الرمز ′ يعني عكس الساعة عند النظر إلى الوجه مباشرة.'
              : 'Keep U on top, F in front and R on the right. A prime (′) means counterclockwise when looking directly at that face.'}
          </p>
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}
          {!computed ? (
            <p>
              {isArabic
                ? 'اضغط «احسب الحل» لتحليل الحالة الحالية. يتم الحساب على جهازك.'
                : 'Find a solution for the current state. Calculation runs on your device.'}
            </p>
          ) : moves.length === 0 ? (
            <h3>{isArabic ? 'المكعب محلول بالفعل!' : 'Already solved!'}</h3>
          ) : (
            <>
              <div className="next-move">
                <span>
                  {step === moves.length
                    ? isArabic
                      ? 'اكتمل الحل'
                      : 'Solved'
                    : isArabic
                      ? 'الحركة التالية'
                      : 'NEXT MOVE'}
                </span>
                <b>{moves[step] || '✓'}</b>
                <small>
                  {step} / {moves.length}
                </small>
              </div>
              <div className="sim-actions">
                <button
                  className="primary-button"
                  disabled={step === moves.length}
                  onClick={() => setPlaying(!playing)}
                >
                  {playing
                    ? isArabic
                      ? 'إيقاف'
                      : 'Pause'
                    : isArabic
                      ? 'تشغيل الحل'
                      : 'Play solution'}
                </button>
                <button
                  className="quiet-button"
                  disabled={playing || step === moves.length}
                  onClick={advance}
                >
                  {isArabic ? 'خطوة' : 'Step'}
                </button>
                <button className="quiet-button" onClick={restart}>
                  {isArabic ? 'من البداية' : 'Restart'}
                </button>
              </div>
              <div className="playback-settings">
                <button
                  className="quiet-button"
                  disabled={playing || step === 0}
                  onClick={backward}
                >
                  {isArabic ? 'الخطوة السابقة' : 'Previous step'}
                </button>
                <label>
                  {isArabic ? 'سرعة العرض' : 'Playback speed'}
                  <input
                    type="range"
                    min="350"
                    max="1600"
                    step="50"
                    value={1950 - speed}
                    onChange={(e) => setSpeed(1950 - Number(e.target.value))}
                  />
                </label>
              </div>
              <div className="solution-moves" dir="ltr">
                {moves.map((m, i) => (
                  <span className={i < step ? 'done' : i === step ? 'current' : ''} key={i}>
                    {m}
                  </span>
                ))}
              </div>
              <button className="primary-button" disabled={imageBusy} onClick={illustrate}>
                {imageBusy
                  ? isArabic
                    ? 'جاري رسم الشرح…'
                    : 'Illustrating…'
                  : isArabic
                    ? 'صورة شرح عبر Cloudflare'
                    : 'Illustrate with Cloudflare'}
              </button>
              <p className="solution-disclaimer">
                {isArabic
                  ? 'الصورة توضيح مولّد وقد تخطئ في الألوان أو الرموز. اتبع الحركات المحسوبة أعلاه والمحاكاة.'
                  : 'AI illustrations can misplace colors or labels. Follow the verified moves and simulator for the exact solution.'}
              </p>
              {image && (
                <a href={image} download="cube-solution.jpg">
                  <img
                    className="solution-image"
                    src={image}
                    alt="AI visual companion to the verified cube solution"
                  />
                </a>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  )
}
