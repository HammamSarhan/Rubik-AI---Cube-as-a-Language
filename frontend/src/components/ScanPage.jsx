import { useEffect, useRef, useState } from 'react'
import { FACE_COLORS, applyFaceColors, solvedCube } from '../cube/state'
import { solveCube } from '../cube/solver'
import { tutorialPrompt } from '../cube/tutorial'
import { generateCubeArtwork } from '../ai/gateway'

const names = ['U', 'R', 'F', 'D', 'L', 'B']
const colorName = {
  U: 'أبيض / White',
  R: 'أحمر / Red',
  F: 'أخضر / Green',
  D: 'أصفر / Yellow',
  L: 'برتقالي / Orange',
  B: 'أزرق / Blue',
}
function classify(r, g, b) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let hue = 0
  if (d) {
    if (max === r) hue = ((g - b) / d) % 6
    else if (max === g) hue = (b - r) / d + 2
    else hue = (r - g) / d + 4
    hue = (hue * 60 + 360) % 360
  }
  const s = max ? d / max : 0
  if (s < 0.24) return FACE_COLORS.U
  return FACE_COLORS[
    hue < 12 || hue > 345 ? 'R' : hue < 42 ? 'L' : hue < 77 ? 'D' : hue < 175 ? 'F' : 'B'
  ]
}
export default function ScanPage({ isArabic, onApply, onChat, authUser, onSignIn }) {
  const [photos, setPhotos] = useState({})
  const [busy, setBusy] = useState(false)
  const [guide, setGuide] = useState(null)
  const revision = useRef(0)
  async function prepare(action) {
    const counts = Object.values(faces).flat()
    if (Object.values(FACE_COLORS).some((c) => counts.filter((v) => v === c).length !== 9)) {
      setError(
        isArabic
          ? 'يلزم تسعة ملصقات من كل لون.'
          : 'Exactly nine stickers of each color are required.',
      )
      return
    }
    if (action === 'illustrate' && !authUser) {
      onSignIn()
      return
    }
    const version = revision.current
    setBusy(true)
    setError('')
    setGuide(null)
    try {
      const cube = applyFaceColors(solvedCube(), faces)
      const moves = await solveCube(cube)
      if (version !== revision.current) return
      const context = { cube, moves, photos: Object.values(photos) }
      if (action === 'chat') {
        onChat(context)
        return
      }
      if (action === 'simulator') {
        onApply(cube)
        return
      }
      const image = await generateCubeArtwork(tutorialPrompt(cube, moves))
      if (version === revision.current) setGuide({ image, moves })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const [mode, setMode] = useState('')
  const [face, setFace] = useState('U')
  const [selected, setSelected] = useState(0)
  const [faces, setFaces] = useState(() =>
    Object.fromEntries(names.map((n) => [n, Array(9).fill(null)])),
  )
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [stream, setStream] = useState(null)
  const video = useRef(null)
  useEffect(() => {
    if (video.current && stream) {
      video.current.srcObject = stream
      video.current.play().catch(() => {})
    }
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [stream, mode])
  async function camera() {
    try {
      setStream(
        await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        }),
      )
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  function sample(source, w, h) {
    const size = Math.min(w, h) * 0.72
    const x = (w - size) / 2
    const y = (h - size) / 2
    const c = document.createElement('canvas')
    c.width = c.height = 450
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(source, x, y, size, size, 0, 0, 450, 450)
    const captured = c.toDataURL('image/jpeg', 0.75)
    setPreview(captured)
    setPhotos((v) => ({ ...v, [face]: captured }))
    revision.current++
    setGuide(null)
    const colors = []
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++) {
        const p = ctx.getImageData(col * 150 + 60, row * 150 + 60, 30, 30).data
        let r = 0
        let g = 0
        let b = 0
        for (let i = 0; i < p.length; i += 4) {
          r += p[i]
          g += p[i + 1]
          b += p[i + 2]
        }
        colors.push(classify(r / (p.length / 4), g / (p.length / 4), b / (p.length / 4)))
      }
    setFaces((v) => ({ ...v, [face]: colors }))
    setSelected(0)
  }
  async function upload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 15e6) {
      setError('Choose an image smaller than 15 MB.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      sample(img, img.width, img.height)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      setError('Could not read this image. Try JPEG or PNG.')
      URL.revokeObjectURL(url)
    }
    img.src = url
    e.target.value = ''
  }
  function paint(color) {
    revision.current++
    setGuide(null)
    setFaces((v) => ({ ...v, [face]: v[face].map((c, i) => (i === selected ? color : c)) }))
    setSelected((i) => Math.min(8, i + 1))
  }
  const complete = names.every((n) => faces[n].every(Boolean))

  return (
    <main className="page-wrap scanner">
      <span className="eyebrow">RUBIK AI / REAL CUBE</span>
      <h1>{isArabic ? 'من يدك إلى المحاكاة.' : 'From your hands to the simulator.'}</h1>
      <p>
        {isArabic
          ? 'اختر إدخال الألوان يدويًا أو تصوير كل وجه. نحتاج الأوجه الستة؛ صورة واحدة لا تظهر الألوان المخفية.'
          : 'Enter colors manually or photograph each face. All six faces are needed; one photo cannot reveal hidden stickers.'}
      </p>
      <div className="scan-modes">
        <button
          className={`scan-mode ${mode === 'manual' ? 'active' : ''}`}
          onClick={() => {
            setMode('manual')
            setStream(null)
          }}
        >
          <b>{isArabic ? 'حدّد الألوان' : 'Pick the colors'}</b>
          <span>{isArabic ? 'اختر كل ملصق ثم لونه' : 'Select each sticker and its color'}</span>
        </button>
        <button
          className={`scan-mode ${mode === 'photo' ? 'active' : ''}`}
          onClick={() => setMode('photo')}
        >
          <b>{isArabic ? 'صوّر المكعب' : 'Photograph the cube'}</b>
          <span>
            {isArabic ? 'كاميرا أو رفع صورة لكل وجه' : 'Camera or image upload for each face'}
          </span>
        </button>
      </div>
      {mode && (
        <div className="scan-workspace">
          <section>
            <div className="face-progress">
              {names.map((n) => (
                <button
                  key={n}
                  className={`${face === n ? 'current' : ''} ${faces[n].every(Boolean) ? 'done' : ''}`}
                  onClick={() => {
                    setFace(n)
                    setSelected(0)
                    setPreview(photos[n] || '')
                  }}
                >
                  {n} {faces[n].every(Boolean) ? '✓' : ''}
                </button>
              ))}
            </div>
            <h2>
              {face} — {colorName[face]}
            </h2>
            <p>
              {isArabic
                ? 'المركز يحدد الوجه. صوّر F مع U أعلى الصورة. لف المكعب لإظهار R ثم B ثم L مع بقاء U للأعلى. عند تصوير U اجعل B أعلى الصورة؛ وعند D اجعل F أعلى الصورة.'
                : 'Centers identify faces. For F, R, B, L keep U at the top. For the U photo keep B at the top; for D keep F at the top.'}
            </p>
            {mode === 'photo' && (
              <>
                <div className="capture-view">
                  {stream ? (
                    <video ref={video} muted playsInline />
                  ) : preview ? (
                    <img src={preview} alt="Captured face" />
                  ) : (
                    <p>
                      {isArabic
                        ? 'وجّه وجهًا واحدًا مباشرة للكاميرا، بمنتصف الإطار وبإضاءة ثابتة.'
                        : 'Point one face directly at the camera, centered and evenly lit.'}
                    </p>
                  )}
                  {stream && (
                    <div className="capture-grid">
                      {Array.from({ length: 9 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </div>
                  )}
                </div>
                <div className="sim-actions">
                  <button className="quiet-button" onClick={camera}>
                    {isArabic ? 'تشغيل الكاميرا' : 'Enable camera'}
                  </button>
                  <button
                    className="primary-button"
                    disabled={!stream}
                    onClick={() => {
                      if (video.current?.videoWidth)
                        sample(video.current, video.current.videoWidth, video.current.videoHeight)
                    }}
                  >
                    {isArabic ? 'التقاط الوجه' : 'Capture face'}
                  </button>
                  <label className="quiet-button upload-button">
                    {isArabic ? 'رفع صورة' : 'Upload photo'}
                    <input type="file" accept="image/*" capture="environment" onChange={upload} />
                  </label>
                </div>
                <p>
                  {isArabic
                    ? 'استخلاص الألوان تجريبي ويعتمد على الإضاءة. راجع المربعات التسعة وصحّحها قبل المتابعة.'
                    : 'Color sampling is experimental and lighting dependent. Review all nine colors and correct them before continuing.'}
                </p>
                {stream && preview && (
                  <img className="capture-thumb" src={preview} alt="Sampled crop" />
                )}
              </>
            )}
          </section>
          <section className="scan-card">
            <h2>{isArabic ? 'راجع ألوان الوجه' : 'Review face colors'}</h2>
            <div className="scan-face-grid" dir="ltr">
              {faces[face].map((c, i) => (
                <button
                  key={i}
                  aria-label={`Sticker ${i + 1}`}
                  className={i === selected ? 'selected' : ''}
                  style={{ '--sticker': c || '#303731' }}
                  onClick={() => setSelected(i)}
                />
              ))}
            </div>
            <div className="scan-palette">
              {Object.entries(FACE_COLORS).map(([n, c]) => (
                <button
                  key={n}
                  title={colorName[n]}
                  aria-label={colorName[n]}
                  style={{ '--swatch': c }}
                  onClick={() => paint(c)}
                />
              ))}
            </div>
            <p>{Object.values(faces).flat().filter(Boolean).length} / 54</p>
            {error && (
              <p className="notice" role="alert">
                {error}
              </p>
            )}
            <div className="scan-output-actions">
              <button
                className="primary-button"
                disabled={!complete || busy}
                onClick={() => prepare('illustrate')}
              >
                {busy
                  ? isArabic
                    ? 'جاري تجهيز الشرح…'
                    : 'Preparing guide…'
                  : isArabic
                    ? 'صورة تعليمية للحل'
                    : 'Create solution illustration'}
              </button>
              <button
                className="quiet-button"
                disabled={!complete || busy}
                onClick={() => prepare('chat')}
              >
                {isArabic ? 'إرسال الصور والحل للمحادثة' : 'Send photos and solution to chat'}
              </button>
              <button
                className="quiet-button"
                disabled={!complete || busy}
                onClick={() => prepare('simulator')}
              >
                {isArabic ? 'فتح المحاكاة' : 'Open simulator'}
              </button>
            </div>
            <p>
              {isArabic
                ? 'أكمل الأوجه الستة وصحّح الألوان. نحسب الحل أولاً ثم نطلب صورة تعليمية من Cloudflare.'
                : 'Complete and review all six faces. We verify a solution before requesting a Cloudflare teaching illustration.'}
            </p>
          </section>
        </div>
      )}
      {guide && (
        <section className="scan-guide">
          <h2>{isArabic ? 'شرح الحل' : 'Your solution guide'}</h2>
          <img src={guide.image} alt="Cloudflare educational cube illustration" />
          <div>
            <h3>{isArabic ? 'الحركات الصحيحة' : 'Verified moves'}</h3>
            <p className="guide-moves" dir="ltr">
              {guide.moves.join(' ') || 'Already solved'}
            </p>
            <p>
              {isArabic
                ? 'قد تخطئ الصورة المولدة في الرموز والألوان؛ اتبع الحركات المحسوبة والمحاكاة.'
                : 'AI illustrations can misplace arrows or colors. Follow the verified moves and simulator for the exact solution.'}
            </p>
            <a className="primary-button" download="rubik-solution.jpg" href={guide.image}>
              {isArabic ? 'تحميل الشرح' : 'Download illustration'}
            </a>
            <button
              className="quiet-button"
              onClick={() => onApply(applyFaceColors(solvedCube(), faces))}
            >
              {isArabic ? 'تجربة الحل بالمحاكاة' : 'Practice in simulator'}
            </button>
          </div>
        </section>
      )}
    </main>
  )
}
