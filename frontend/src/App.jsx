import { useEffect, useMemo, useState } from 'react'
import { analyzeCube } from './analysis/analyzeCube'
import { generateCubeArtwork, interpretCube } from './ai/gateway'
import { shuffleCube, solvedCube, turnFace } from './cube/state'
import { firebaseReady, auth, db } from './firebase/client'
import { mapWorld } from './mapping/mapWorld'
import { listArtworks, removeArtwork, saveArtwork } from './services/artworks'
import { logout, onAuthStateChanged } from './services/auth'
import AuthDialog from './components/AuthDialog'
import CubeView from './components/CubeView'
import StudioSidebar from './components/StudioSidebar'
import SimulatorPage from './components/SimulatorPage'
import ScanPage from './components/ScanPage'
import ChatPage from './ai/ChatPage'
import StoriesPage from './stories/StoriesPage'
import './App.css'
import './responsive.css'



function makeRender(palette, analysis) {
  const canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 700
  const ctx = canvas.getContext('2d'), grad = ctx.createRadialGradient(490, 330, 10, 480, 350, 600)
  grad.addColorStop(0, '#242a2a'); grad.addColorStop(1, '#101214'); ctx.fillStyle = grad; ctx.fillRect(0, 0, 960, 700)
  for (let ring = 0; ring < 8; ring++) {
    const radius = 52 + ring * 34, color = palette[ring % palette.length]
    ctx.beginPath(); ctx.ellipse(480, 348, radius * 1.2, radius * .82, ring * .13, 0, Math.PI * 2); ctx.strokeStyle = `${color}80`; ctx.lineWidth = 1 + analysis.visualComplexity / 70; ctx.stroke()
    for (let dot = 0; dot < 16; dot++) { const a = (dot / 16) * Math.PI * 2 + ring * .3; ctx.beginPath(); ctx.arc(480 + Math.cos(a) * radius * 1.2, 348 + Math.sin(a) * radius * .82, 2.5, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill() }
  }
  ctx.fillStyle = '#e5e9e4'; ctx.font = '500 14px Arial'; ctx.letterSpacing = '3px'; ctx.fillText('RUBIK AI  /  CUBE STUDY', 44, 54)
  return canvas.toDataURL('image/jpeg', .74)
}

async function compressImage(dataUrl) {
  const image = new Image()
  await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = dataUrl })
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  for (const quality of [.78, .67, .56, .48]) {
    const compressed = canvas.toDataURL('image/jpeg', quality)
    if (compressed.length * .75 < 650_000) return compressed
  }
  const smaller = document.createElement('canvas'); smaller.width = 760; smaller.height = Math.round(760 * canvas.height / canvas.width)
  smaller.getContext('2d').drawImage(canvas, 0, 0, smaller.width, smaller.height)
  return smaller.toDataURL('image/jpeg', .48)
}

function AuthBadge({ user, onOpen, isArabic }) {
  if (!firebaseReady) return <button className="header-signin" onClick={onOpen}>Firebase setup <span>↗</span></button>
  return user ? <button className="header-signin signed-in" onClick={() => logout()}><span className="user-dot">{user.email?.[0]?.toUpperCase()}</span> {isArabic ? 'تسجيل الخروج' : 'Sign out'}</button> : <button className="header-signin" onClick={onOpen}>{isArabic ? 'تسجيل الدخول' : 'Sign in'} <span>↗</span></button>
}

export default function App() {
  const [page, setPage] = useState('home'), [cube, setCube] = useState(solvedCube), [previous, setPrevious] = useState(solvedCube), [history, setHistory] = useState([]), [past, setPast] = useState([]), [future, setFuture] = useState([])
  const [menuOpen, setMenuOpen] = useState(false), [scanContext, setScanContext] = useState(null)
  function navigate(target) { setPage(target); setMenuOpen(false) }
  useEffect(() => { if (!menuOpen) return; const close = e => { if (e.key === 'Escape') setMenuOpen(false) }; window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close) }, [menuOpen])
  const [scanSolve, setScanSolve] = useState(false)
  const [authUser, setAuthUser] = useState(auth?.currentUser || null), [authOpen, setAuthOpen] = useState(false), [analysisOpen, setAnalysisOpen] = useState(true)
  const [artworks, setArtworks] = useState([]), [interpretation, setInterpretation] = useState(null), [aiBusy, setAiBusy] = useState(false), [saveBusy, setSaveBusy] = useState(false), [message, setMessage] = useState(''), [artModal, setArtModal] = useState(null), [lang, setLang] = useState('EN')
  const analysis = useMemo(() => analyzeCube(cube, previous, history), [cube, previous, history])
  const parameters = useMemo(() => mapWorld(analysis), [analysis])

  useEffect(() => { if (!auth) return; return onAuthStateChanged(auth, (user) => { setAuthUser(user); if (!user) setArtworks([]) }) }, [])
  useEffect(() => { if (!authUser || !db) return; listArtworks(authUser.uid).then(setArtworks).catch((e) => setMessage(e.message)) }, [authUser])

  function move(face, direction = true) { setPast((stack) => [...stack.slice(-23), { cube, history }]); setFuture([]); setPrevious(cube); setCube((current) => turnFace(current, face, direction)); setHistory((current) => [...current.slice(-23), `${face}${direction ? '' : "'"}`]); setMessage('') }
  function undo() { if (!past.length) return; const target = past.at(-1); setPrevious(cube); setFuture((stack) => [{ cube, history }, ...stack]); setCube(target.cube); setHistory(target.history); setPast((stack) => stack.slice(0, -1)) }
  function redoMove() { if (!future.length) return; const target = future[0]; setPrevious(cube); setPast((stack) => [...stack, { cube, history }]); setCube(target.cube); setHistory(target.history); setFuture((stack) => stack.slice(1)) }
  function reset() { setPast((stack) => [...stack.slice(-23), { cube, history }]); setFuture([]); setPrevious(cube); setCube(solvedCube()); setHistory([]); setMessage('Cube reset to its solved state.') }
  function shuffle() { setPast((stack) => [...stack.slice(-23), { cube, history }]); setFuture([]); setPrevious(cube); setCube(shuffleCube(cube)); setHistory(['SHUFFLE']); setMessage('A fresh pattern, ready to explore.') }
  function playStory(moves) {
    let nextCube = cube, nextHistory = [...history]
    const snapshots = []
    for (const moveNotation of moves) {
      snapshots.push({ cube: nextCube, history: [...nextHistory] })
      nextCube = turnFace(nextCube, moveNotation[0], !moveNotation.endsWith("'"))
      nextHistory = [...nextHistory, moveNotation].slice(-24)
    }
    setPast((stack) => [...stack, ...snapshots].slice(-24)); setFuture([]); setPrevious(cube); setCube(nextCube); setHistory(nextHistory); setPage('studio')
    setMessage(isArabic ? 'تم تشغيل فصل القصة على المكعب.' : 'Story chapter played on your cube.')
  }

  async function askAI() {
    if (!authUser) { openAuth(); return }
    setAiBusy(true); setMessage('');
    try {
      const text = await interpretCube(analysis, parameters)
      setInterpretation(text)
      try {
        const prompt = `${text.imagePrompt}. Create an original abstract artwork guided by these exact cube-derived colors: ${parameters.colorPalette.join(', ')}. Visual metrics: complexity ${analysis.visualComplexity}/100, symmetry ${analysis.symmetryScore}/100, pattern score ${analysis.patternScore}/100. No lettering or logos.`
        const image = await generateCubeArtwork(prompt)
        setArtModal({ ...text, image: await compressImage(image), kind: 'Cloudflare generated artwork' })
      } catch (imageError) {
        setArtModal({ ...text, image: makeRender(parameters.colorPalette, analysis), kind: 'Local cube study render' })
        setMessage(`AI interpretation ready. Image generation unavailable: ${imageError.message}`)
      }
    }
    catch (e) { setMessage(`AI interpretation unavailable: ${e.message}`) }
    finally { setAiBusy(false) }
  }
  function openAuth() {
    if (!firebaseReady || !auth) { setMessage('Add Firebase web app configuration to frontend/.env to enable accounts and saved galleries.'); return }
    setAuthOpen(true)
  }
  async function saveCurrent() {
    if (!authUser) { openAuth(); return }
    if (!artModal) return
    setSaveBusy(true); setMessage('')
    try { await saveArtwork(authUser.uid, { title: artModal.title || 'Cube world study', imageBase64: artModal.image, cubeState: cube, analysis, visualParameters: parameters, aiDescription: artModal.description || 'No AI description attached.', artworkType: artModal.kind }); const next = await listArtworks(authUser.uid); setArtworks(next); setMessage('Saved to your gallery.') }
    catch (e) { setMessage(e.message) } finally { setSaveBusy(false) }
  }
  async function deleteSaved(id) { try { await removeArtwork(authUser.uid, id); setArtworks((items) => items.filter((item) => item.id !== id)) } catch (e) { setMessage(e.message) } }

  const isArabic = lang === 'AR'
  const copy = isArabic ? {
    studio: 'الاستوديو', gallery: 'المعرض', scan: 'مسح مكعب', chat: 'محادثة AI', stories: 'قصص المكعب', signIn: 'تسجيل الدخول',
    homeEyebrow: 'لغة جديدة للإبداع', heroTitle: <>حرّك المكعب.<br /><em>شكّل الذكاء.</em></>,
    heroDescription: 'كل حركة إشارة، وكل نمط احتمال. اكتشف آلة إبداعية جديدة يتحول فيها اللغز المألوف إلى عالم نابض بالحياة.',
    start: 'ابدأ الإبداع', explore: 'استكشف المعرض', studioTitle: 'استوديو المكعب',
    galleryTitle: <>أعمالك <em>المحفوظة.</em></>, galleryDescription: 'حالات مكعب حقيقية وأعمال محفوظة في معرضك الشخصي.',
    backStudio: 'العودة إلى الاستوديو', scanTitle: <>أحضر المكعب <em>إلى المشهد.</em></>,
    scanDescription: 'معاينة بالكاميرا واختيار يدوي للألوان. التعرف التلقائي غير مفعّل.',
  } : {
    studio: 'Studio', gallery: 'Gallery', scan: 'Scan', chat: 'AI chat', stories: 'Stories', signIn: 'Sign in',
    homeEyebrow: 'A NEW LANGUAGE FOR CREATION', heroTitle: <>Move the cube.<br /><em>Shape intelligence.</em></>,
    heroDescription: 'Every turn is a signal. Every pattern, a possibility. Explore a new kind of creative instrument, where a familiar puzzle becomes a world in motion.',
    start: 'Start creating', explore: 'Explore the gallery', studioTitle: 'Cube Studio',
    galleryTitle: <>Saved <em>studies.</em></>, galleryDescription: 'Real cube states and studio renders saved to your account.',
    backStudio: 'Back to studio', scanTitle: <>Bring a cube <em>into view.</em></>,
    scanDescription: 'Camera preview plus manual color capture. Automatic recognition is not enabled.',
  }
  return <div className="app-shell" dir={isArabic ? 'rtl' : 'ltr'} lang={isArabic ? 'ar' : 'en'}>
    <header className={`topbar ${menuOpen ? 'menu-open' : ''}`}><button className="brand-lockup" onClick={() => navigate('home')}><span className="brand-mark"><i /><i /><i /><i /></span><span className="brand-name">RUBIK<span>AI</span></span></button><button className="menu-toggle" aria-label={isArabic ? 'قائمة التنقل' : 'Navigation menu'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(v => !v)}><span/><span/><span/></button><nav id="main-navigation" aria-label="Main navigation" className="main-nav flex items-center"><button className={page === 'studio' ? 'active' : ''} onClick={() => navigate('studio')}>{copy.studio}</button><button onClick={() => { setScanSolve(false); navigate('simulator') }}>{isArabic ? 'المحاكاة' : 'Simulator'}</button><button className={page === 'chat' ? 'active' : ''} onClick={() => navigate('chat')}>{copy.chat}</button><button className={page === 'stories' ? 'active' : ''} onClick={() => navigate('stories')}>{copy.stories}</button><button className={page === 'gallery' ? 'active' : ''} onClick={() => navigate('gallery')}>{copy.gallery} <span className="nav-count">{artworks.length || ''}</span></button><button className={page === 'camera' ? 'active' : ''} onClick={() => navigate('camera')}>{copy.scan} <span className="experimental-pill">LAB</span></button></nav><div className="top-actions flex items-center"><button className="language-toggle" onClick={() => setLang((v) => v === 'EN' ? 'AR' : 'EN')}>{lang === 'EN' ? 'عربي' : 'EN'}</button><AuthBadge isArabic={isArabic} user={authUser} onOpen={openAuth} /><div className="avatar">{authUser ? authUser.email?.[0]?.toUpperCase() : '✳'}</div></div></header>
    {page === 'home' && <main className="home-page"><section className="home-hero"><div className="home-copy"><span className="eyebrow"><i /> {copy.homeEyebrow}</span><h1>{copy.heroTitle}</h1><p>{copy.heroDescription}</p><div className="home-buttons flex items-center"><button className="primary-button" onClick={() => setPage('studio')}>{copy.start} <span>↗</span></button><button className="text-button" onClick={() => setPage('gallery')}>{copy.explore} <span>→</span></button></div><div className="hero-footnote"><span className="green-dot" /> {isArabic ? 'حركاتك. عالمك. مساحة للإبداع.' : 'YOUR MOVES. YOUR WORLD. YOURS TO EXPLORE.'}</div></div><div className="hero-object"><div className="hero-glow" /><div className="hero-cube-shell"><CubeView isArabic={isArabic} cube={cube} onTurn={move} /></div><div className="hero-side-note">STUDY 001<br /><span>FORM IN MOTION</span></div></div></section><section className="home-bottom"><div><span>01 / {isArabic ? 'تفاعل' : 'INTERACT'}</span><h3>{isArabic ? 'حرّك المكعب.' : 'Give it a turn.'}</h3><p>{isArabic ? 'تحوّل أداة مألوفة إلى مساحة مفتوحة للابتكار.' : 'A familiar object becomes an open-ended instrument.'}</p></div><div><span>02 / {isArabic ? 'ترجم' : 'TRANSLATE'}</span><h3>{isArabic ? 'راقب النمط وهو يتشكل.' : 'See a pattern emerge.'}</h3><p>{isArabic ? 'الخصائص المقاسة تعيد تشكيل عالم ثلاثي الأبعاد.' : 'Measured properties reshape a responsive 3D world.'}</p></div><div><span>03 / {isArabic ? 'ابتكر' : 'CREATE'}</span><h3>{isArabic ? 'احتفظ بما يلهمك.' : 'Keep what moves you.'}</h3><p>{isArabic ? 'احفظ دراسات المكعب في معرضك الخاص.' : 'Save cube studies to your own private gallery.'}</p></div></section></main>}
    {page === 'studio' && <main className="studio-layout"><section className="studio-main"><div className="page-kicker"><div><span className="eyebrow"><i /> {isArabic ? 'مساحة الإبداع' : 'CREATIVE WORKSPACE'} <span className="live-chip">{isArabic ? 'مباشر' : 'LIVE'}</span></span><h1>{copy.studioTitle === 'Cube Studio' ? <>Cube <em>Studio</em></> : copy.studioTitle}</h1></div><div className="session-label">{isArabic ? 'الجلسة' : 'SESSION'} <span>01</span><b className="session-dot" /></div></div><div className="workspace-grid"><section className="panel cube-panel"><div className="panel-heading"><div><span className="panel-index">01</span><div><h2>{isArabic ? 'المكعب التفاعلي' : 'The instrument'}</h2><p>{isArabic ? 'حرّك وجهًا واكتشف نمطًا جديدًا.' : 'Turn a face. Change the signal.'}</p></div></div><button className="icon-button" title={isArabic ? 'إعادة ضبط المكعب' : 'Reset cube'} onClick={reset}>↻</button></div><CubeView isArabic={isArabic} cube={cube} onTurn={move} /><div className="cube-toolbar"><button onClick={undo} disabled={!past.length}>↶ <span>{isArabic ? 'تراجع' : 'Undo'}</span></button><button onClick={redoMove} disabled={!future.length}>↷ <span>{isArabic ? 'إعادة' : 'Redo'}</span></button><div className="toolbar-divider" /><button onClick={shuffle}>✣ <span>{isArabic ? 'خلط' : 'Shuffle'}</span></button><button onClick={reset}>□ <span>{isArabic ? 'إعادة ضبط' : 'Reset'}</span></button></div><div className="history-strip"><span>{isArabic ? 'سجل الحركات' : 'MOVE HISTORY'}</span><div>{history.length ? history.slice(-9).map((m, i) => <i dir="ltr" key={`${m}-${i}`}>{m}</i>) : <small>{isArabic ? 'ابدأ بأول حركة' : 'Make your first move'}</small>}</div><span className="history-count">{history.length.toString().padStart(2, '0')}</span></div></section></div><section className="panel analysis-panel"><button className="analysis-toggle" onClick={() => setAnalysisOpen((v) => !v)}><div><span className="panel-index">03</span><div><h2>{isArabic ? 'قراءة المكعب' : 'Read the cube'}</h2><p>{isArabic ? 'قياسات محسوبة من حالة المكعب وتسلسل حركاتك.' : 'Computed from the current arrangement and move sequence.'}</p></div></div><span className="toggle-chevron">{analysisOpen ? '−' : '+'}</span></button>{analysisOpen && <div className="analysis-content"><div className="analysis-stats grid"><div><span>{isArabic ? 'إنتروبيا الألوان' : 'COLOR ENTROPY'}</span><b>{analysis.colorEntropy.toFixed(2)}<small>{isArabic ? ' بت' : ' bits'}</small></b><div className="stat-track"><i style={{ width: `${analysis.colorEntropy / 2.6 * 100}%` }} /></div></div><div><span>{isArabic ? 'التناظر' : 'SYMMETRY'}</span><b>{analysis.symmetryScore}<small> /100</small></b><div className="stat-track"><i style={{ width: `${analysis.symmetryScore}%` }} /></div></div><div><span>{isArabic ? 'تغيّر الحالة' : 'STATE DELTA'}</span><b>{analysis.stateDifference.toString().padStart(2, '0')}<small>{isArabic ? ' قطعة' : ' cubies'}</small></b><div className="stat-track"><i style={{ width: `${analysis.stateDifference / 27 * 100}%` }} /></div></div><div><span>{isArabic ? 'كثافة الحركة' : 'MOVE INTENSITY'}</span><b>{analysis.moveIntensity}<small> /100</small></b><div className="stat-track"><i style={{ width: `${analysis.moveIntensity}%` }} /></div></div></div><div className="color-distribution">{Object.entries(analysis.colorDistribution).map(([color, value]) => <span key={color}><i style={{ '--swatch': color }} />{value}</span>)}</div><div className="analysis-footer"><span>{isArabic ? 'تحليل محلي دون طلب API لكل حركة' : 'DETERMINISTIC MAPPING · NO API CALLS PER MOVE'}</span><button className="ai-button" disabled={aiBusy} onClick={askAI}>{aiBusy ? <><i className="spinner" /> {isArabic ? 'جاري قراءة النمط…' : 'Reading signal…'}</> : <>✦ {isArabic ? 'تفسير النمط بالذكاء الاصطناعي' : 'Ask AI to interpret'} <span>↗</span></>}</button></div>{interpretation && <div className="interpretation"><span className="eyebrow">{isArabic ? 'تفسير الذكاء الاصطناعي' : 'AI INTERPRETATION'}</span><b>{interpretation.title}</b><p>{interpretation.description}</p><small>{isArabic ? 'يفسّر Gemini نمط المكعب وتولّد Cloudflare الصورة.' : 'Gemini interprets your cube; Cloudflare Workers AI generates the artwork.'}</small></div>}</div>}</section>{message && <div className="notice" role="status">{message}<button onClick={() => setMessage('')}>×</button></div>}</section><StudioSidebar isArabic={isArabic} analysis={analysis} authUser={authUser} artworkCount={artworks.length} aiBusy={aiBusy} onGenerate={askAI} onGallery={() => authUser ? setPage('gallery') : openAuth()} onScan={() => setPage('camera')} /></main>}
    {page === 'gallery' && <main className="page-wrap gallery-page"><div className="section-heading"><div><span className="eyebrow">{isArabic ? 'مجموعتك الخاصة' : 'YOUR PRIVATE COLLECTION'}</span><h1>{copy.galleryTitle}</h1><p>{copy.galleryDescription}</p></div><button className="primary-button" onClick={() => setPage('studio')}>{copy.backStudio} <span>↗</span></button></div>{!authUser ? <div className="empty-gallery"><div className="empty-symbol">▧</div><h2>{isArabic ? 'ابدأ معرضك بتسجيل الدخول.' : 'Your gallery starts with a sign in.'}</h2><p>{isArabic ? 'استكشف الاستوديو كضيف، ثم سجّل الدخول لحفظ أعمالك.' : 'Explore the studio as a guest, then sign in to save and revisit your work.'}</p><button className="primary-button" onClick={() => openAuth()}>{copy.signIn} <span>↗</span></button></div> : artworks.length === 0 ? <div className="empty-gallery"><div className="empty-symbol">✳</div><h2>{isArabic ? 'مساحة لدراستك الأولى.' : 'A little room for your first study.'}</h2><p>{isArabic ? 'اطلب من الذكاء الاصطناعي تفسير المكعب، ثم احفظ العمل هنا.' : 'Ask AI for a cube interpretation in the studio to create a render, then save it here.'}</p><button className="primary-button" onClick={() => setPage('studio')}>{copy.backStudio} <span>↗</span></button></div> : <div className="gallery-grid">{artworks.map((item) => <article className="art-card" key={item.id}><button className="art-image" onClick={() => setArtModal({ ...item, image: item.imageBase64, kind: item.artworkType })}><img src={item.imageBase64} alt={item.title} /><span className="art-open">View ↗</span></button><div className="art-card-info"><div><span className="eyebrow">{item.artworkType || 'CUBE STUDY'}</span><h3>{item.title}</h3><p>{item.createdAt?.toDate?.().toLocaleDateString() || 'Saved just now'}</p></div><button className="icon-button delete-button" title="Delete saved study" onClick={() => deleteSaved(item.id)}>⌫</button></div></article>)}</div>}</main>}
    {page === 'camera' && <ScanPage authUser={authUser} onSignIn={openAuth} onChat={(context) => { setCube(context.cube); setScanContext(context); navigate('chat') }} isArabic={isArabic} onApply={(nextCube) => { setCube(nextCube); setHistory(['SCAN']); setPast([]); setFuture([]); setScanSolve(true); setPage('simulator') }} />}
    {page === 'simulator' && <SimulatorPage cube={cube} onTurn={move} onReplace={setCube} onShuffle={shuffle} onReset={reset} isArabic={isArabic} authUser={authUser} onSignIn={openAuth} autoSolve={scanSolve} />}
    {page === 'stories' && <StoriesPage isArabic={isArabic} onPlay={playStory} />}
    {page === 'chat' && <ChatPage scanContext={scanContext} onClearScan={() => setScanContext(null)} isArabic={isArabic} analysis={analysis} parameters={parameters} authUser={authUser} onSignIn={openAuth} />}
    <footer className="site-footer"><div className="footer-brand"><span className="brand-mark small"><i /><i /><i /><i /></span> RUBIK AI <span>— CUBE AS A LANGUAGE</span></div><div>MOVE THE CUBE. SHAPE THE INTELLIGENCE. CREATE YOUR WORLD.</div><button onClick={() => setPage('home')}>BACK TO TOP ↑</button></footer>
    {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} />}
    {artModal && <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && setArtModal(null)}><section className="art-dialog"><button className="icon-button modal-close" onClick={() => setArtModal(null)}>×</button><div className="art-preview"><img src={artModal.image || artModal.imageBase64} alt={artModal.title || 'Cube artwork'} /></div><div className="art-details"><span className="eyebrow">{artModal.kind || artModal.artworkType || 'CUBE STUDY'}</span><h2>{artModal.title || 'Cube world study'}</h2><p>{artModal.description || artModal.aiDescription || 'A local render of this cube state and its mapped visual parameters.'}</p><div className="art-disclosure">{(artModal.kind || artModal.artworkType) === 'Local cube study render' ? 'This is a local cube-study render. Image generation was unavailable for this request.' : 'Generated by Cloudflare Workers AI from Gemini art direction and your cube signal.'}</div><div className="art-actions"><button className="primary-button" disabled={saveBusy} onClick={saveCurrent}>{saveBusy ? 'Saving…' : authUser ? 'Save to gallery' : 'Sign in to save'} <span>↗</span></button><a className="download-link" href={artModal.image || artModal.imageBase64} download="rubik-ai-cube-artwork.jpg">Download image ↓</a></div></div></section></div>}
  </div>
}
