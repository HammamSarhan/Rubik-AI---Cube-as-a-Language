import { auth } from '../firebase/client'
import { onAuthStateChanged } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { sendCubeChat } from './gateway'

export default function ChatPage({
  analysis,
  parameters,
  isArabic,
  authUser: passedUser,
  onSignIn,
  scanContext,
  onClearScan,
}) {
  const [authUser, setAuthUser] = useState(passedUser || auth?.currentUser)
  const [authReady, setAuthReady] = useState(!auth)
  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(user)
      setAuthReady(true)
    })
  }, [])
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState(() =>
    scanContext
      ? isArabic
        ? 'اشرح لي حل هذا المكعب خطوة بخطوة باستخدام الحركات المحسوبة.'
        : 'Teach me to solve this cube step by step using the verified moves.'
      : '',
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const suggestions = isArabic
    ? ['ماذا يخبرني هذا النمط؟', 'اقترح فكرة فنية لحالة المكعب.', 'كيف غيّرت حركة اليوم العالم؟']
    : [
        'What does this pattern say?',
        'Suggest an art direction for this state.',
        'How did my last move change the world?',
      ]
  async function send(text = draft, retry = false) {
    if (!authUser) {
      onSignIn()
      return
    }
    const message = text.trim()
    if (!message || busy) return
    if (!retry) setDraft('')
    setError('')
    setBusy(true)
    if (!retry) setMessages((current) => [...current, { role: 'user', text: message }])
    try {
      const result = await sendCubeChat(message, {
        history: retry ? messages.slice(0, -1) : messages,
        images: scanContext?.photos || [],
        cubeContext: {
          analysis,
          visualParameters: parameters,
          verifiedSolution: scanContext?.moves,
          instruction: scanContext
            ? 'Explain the supplied verified moves. Photos are supporting context; never invent different moves.'
            : undefined,
        },
      })
      setMessages((current) => [...current, { role: 'assistant', text: result.text }])
    } catch (e) {
      setError(e.message || 'Gemini is unavailable right now.')
    } finally {
      setBusy(false)
    }
  }
  function reset() {
    setMessages([])
    setError('')
    setDraft('')
    onClearScan?.()
  }
  return (
    <main className="chat-page page-wrap">
      <div className="chat-heading">
        <div>
          <span className="eyebrow">RUBIK AI / CONVERSATION</span>
          <h1>
            {isArabic ? (
              <>
                اسأل <em>النمط.</em>
              </>
            ) : (
              <>
                Talk to the <em>pattern.</em>
              </>
            )}
          </h1>
          <p>
            {isArabic
              ? 'محادثة Gemini مرتبطة بقياسات المكعب الحالية.'
              : 'A Gemini conversation grounded in your current cube measurements.'}
          </p>
        </div>
        <button className="quiet-button" onClick={reset}>
          {isArabic ? 'محادثة جديدة' : 'New conversation'}
        </button>
      </div>
      <div className="chat-layout">
        <aside className="chat-context">
          <span className="eyebrow">{isArabic ? 'إشارة المكعب الآن' : 'CURRENT CUBE SIGNAL'}</span>
          <div className="chat-stat">
            <span>{isArabic ? 'التعقيد البصري' : 'VISUAL COMPLEXITY'}</span>
            <b>{analysis.visualComplexity}%</b>
          </div>
          <div className="chat-stat">
            <span>{isArabic ? 'درجة التناظر' : 'SYMMETRY'}</span>
            <b>{analysis.symmetryScore}%</b>
          </div>
          <div className="chat-stat">
            <span>{isArabic ? 'إنتروبيا اللون' : 'COLOR ENTROPY'}</span>
            <b>{analysis.colorEntropy.toFixed(2)}</b>
          </div>
          <div className="chat-swatches">
            {parameters.colorPalette.slice(0, 5).map((color, index) => (
              <i key={`${color}-${index}`} style={{ '--swatch': color }} />
            ))}
          </div>
          <p>
            {isArabic
              ? 'تتحدث مع Gemini 3.5 Flash-Lite. لا يتم إرسال أي طلب عند تحريك المكعب.'
              : 'Powered by Gemini 3.5 Flash-Lite. Cube turns never trigger an API request.'}
          </p>
        </aside>
        <section className="chat-panel">
          {authReady && !authUser && (
            <div className="chat-signin">
              <span>
                {isArabic
                  ? 'سجّل الدخول لاستخدام Gemini وتوليد الصور.'
                  : 'Sign in to use Gemini chat and generate images.'}
              </span>
              <button className="primary-button" onClick={onSignIn}>
                {isArabic ? 'تسجيل الدخول' : 'Sign in'} <span>↗</span>
              </button>
            </div>
          )}
          {scanContext && (
            <div className="chat-scan-context">
              <div>
                <b>{isArabic ? 'مكعبك جاهز للشرح' : 'Your cube is ready to discuss'}</b>
                <p>
                  {isArabic
                    ? 'الصور والحل المحسوب سيرسلان مع رسالتك.'
                    : 'Photos and the verified solution will be sent with your message.'}
                </p>
              </div>
              <div className="chat-scan-photos">
                {scanContext.photos.map((photo, i) => (
                  <img key={i} src={photo} alt={`Cube face ${i + 1}`} />
                ))}
              </div>
              <button className="quiet-button" onClick={onClearScan}>
                {isArabic ? 'إزالة' : 'Remove'}
              </button>
            </div>
          )}
          <div className="chat-stream">
            {messages.length === 0 && (
              <div className="chat-welcome">
                <span className="ai-orbit">✳</span>
                <span className="eyebrow">
                  {isArabic ? 'ابدأ من مكعبك الحالي' : 'START WITH YOUR CURRENT CUBE'}
                </span>
                <h2>{isArabic ? 'ما الذي تريد اكتشافه؟' : 'What do you want to discover?'}</h2>
                <p>
                  {isArabic
                    ? 'اسأل عن الألوان أو الحركة أو فكرة فنية.'
                    : 'Ask about its colors, your moves, or a new direction for your artwork.'}
                </p>
                <div className="chat-suggestions">
                  {suggestions.map((item) => (
                    <button key={item} onClick={() => send(item)}>
                      {item}
                      <span>↗</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((item, index) => (
              <div key={`${item.role}-${index}`} className={`chat-message ${item.role}`}>
                <span className="message-avatar">{item.role === 'assistant' ? '✳' : 'YOU'}</span>
                <p>{item.text}</p>
              </div>
            ))}
            {busy && (
              <div className="chat-message assistant">
                <span className="message-avatar">✳</span>
                <p className="thinking-dots">
                  <i />
                  <i />
                  <i />
                </p>
              </div>
            )}
            {error && (
              <div className="chat-error">
                {error}
                <button onClick={() => send(messages.at(-1)?.text || draft, true)}>
                  {isArabic ? 'أعد المحاولة' : 'Retry'}
                </button>
              </div>
            )}
          </div>
          <form
            className="chat-composer"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder={isArabic ? 'اكتب رسالتك...' : 'Ask about your cube...'}
              rows={1}
              maxLength={4000}
              disabled={!authUser}
            />
            <button
              className="send-button"
              disabled={!authUser || busy || !draft.trim()}
              aria-label={isArabic ? 'إرسال' : 'Send'}
            >
              ↑
            </button>
            <span className="composer-note">
              {isArabic
                ? 'Enter للإرسال · Shift+Enter لسطر جديد'
                : 'Enter to send · Shift+Enter for a new line'}
            </span>
          </form>
        </section>
      </div>
    </main>
  )
}
