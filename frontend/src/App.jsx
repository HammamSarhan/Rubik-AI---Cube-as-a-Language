import { useEffect, useMemo, useState } from 'react'
import { analyzeCube } from './analysis/analyzeCube'
import { generateCubeArtwork, interpretCube } from './ai/gateway'
import { shuffleCube, solvedCube, turnFace } from './cube/state'
import { firebaseReady, auth, db } from './firebase/client'
import { mapWorld } from './mapping/mapWorld'
import { listArtworks, removeArtwork, saveArtwork } from './services/artworks'
import { onAuthStateChanged } from './services/auth'
import AuthDialog from './components/AuthDialog'
import SimulatorPage from './components/SimulatorPage'
import ScanPage from './components/ScanPage'
import ChatPage from './ai/ChatPage'
import StoriesPage from './stories/StoriesPage'
import ArcadePage from './arcade/ArcadePage'
import HomePage from './pages/HomePage'
import StudioPage from './pages/StudioPage'
import GalleryPage from './pages/GalleryPage'
import SiteHeader from './components/layout/SiteHeader'
import SiteFooter from './components/layout/SiteFooter'
import ArtworkDialog from './components/ArtworkDialog'
import { getSiteCopy } from './content/siteCopy'
import { createLocalStudyImage, compressArtworkImage } from './utils/artworkImages'
import './App.css'
import './responsive.css'

export default function App() {
  const [page, setPage] = useState('home')
  const [cube, setCube] = useState(solvedCube)
  const [previous, setPrevious] = useState(solvedCube)
  const [history, setHistory] = useState([])
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [scanContext, setScanContext] = useState(null)
  function navigate(target) {
    setPage(target)
    setMenuOpen(false)
  }
  useEffect(() => {
    if (!menuOpen) return
    const close = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])
  const [scanSolve, setScanSolve] = useState(false)
  const [authUser, setAuthUser] = useState(auth?.currentUser || null)
  const [authOpen, setAuthOpen] = useState(false)
  const [analysisOpen, setAnalysisOpen] = useState(true)
  const [artworks, setArtworks] = useState([])
  const [interpretation, setInterpretation] = useState(null)
  const [aiBusy, setAiBusy] = useState(false)
  const [saveBusy, setSaveBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [artModal, setArtModal] = useState(null)
  const [lang, setLang] = useState('EN')
  const analysis = useMemo(() => analyzeCube(cube, previous, history), [cube, previous, history])
  const parameters = useMemo(() => mapWorld(analysis), [analysis])

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(user)
      if (!user) setArtworks([])
    })
  }, [])
  useEffect(() => {
    if (!authUser || !db) return
    listArtworks(authUser.uid)
      .then(setArtworks)
      .catch((e) => setMessage(e.message))
  }, [authUser])

  function move(face, direction = true) {
    setPast((stack) => [...stack.slice(-23), { cube, history }])
    setFuture([])
    setPrevious(cube)
    setCube((current) => turnFace(current, face, direction))
    setHistory((current) => [...current.slice(-23), `${face}${direction ? '' : "'"}`])
    setMessage('')
  }

  function undo() {
    if (!past.length) return
    const target = past.at(-1)
    setPrevious(cube)
    setFuture((stack) => [{ cube, history }, ...stack])
    setCube(target.cube)
    setHistory(target.history)
    setPast((stack) => stack.slice(0, -1))
  }

  function redoMove() {
    if (!future.length) return
    const target = future[0]
    setPrevious(cube)
    setPast((stack) => [...stack, { cube, history }])
    setCube(target.cube)
    setHistory(target.history)
    setFuture((stack) => stack.slice(1))
  }

  function reset() {
    setPast((stack) => [...stack.slice(-23), { cube, history }])
    setFuture([])
    setPrevious(cube)
    setCube(solvedCube())
    setHistory([])
    setMessage('Cube reset to its solved state.')
  }

  function shuffle() {
    setPast((stack) => [...stack.slice(-23), { cube, history }])
    setFuture([])
    setPrevious(cube)
    setCube(shuffleCube(cube))
    setHistory(['SHUFFLE'])
    setMessage('A fresh pattern, ready to explore.')
  }

  function playStory(moves) {
    let nextCube = cube
    let nextHistory = [...history]
    const snapshots = []
    for (const moveNotation of moves) {
      snapshots.push({ cube: nextCube, history: [...nextHistory] })
      nextCube = turnFace(nextCube, moveNotation[0], !moveNotation.endsWith("'"))
      nextHistory = [...nextHistory, moveNotation].slice(-24)
    }
    setPast((stack) => [...stack, ...snapshots].slice(-24))
    setFuture([])
    setPrevious(cube)
    setCube(nextCube)
    setHistory(nextHistory)
    setPage('studio')
    setMessage(isArabic ? 'تم تشغيل فصل القصة على المكعب.' : 'Story chapter played on your cube.')
  }

  async function askAI() {
    if (!authUser) {
      openAuth()
      return
    }
    setAiBusy(true)
    setMessage('')
    try {
      const text = await interpretCube(analysis, parameters)
      setInterpretation(text)
      try {
        const prompt = `${text.imagePrompt}. Create an original abstract artwork guided by these exact cube-derived colors: ${parameters.colorPalette.join(', ')}. Visual metrics: complexity ${analysis.visualComplexity}/100, symmetry ${analysis.symmetryScore}/100, pattern score ${analysis.patternScore}/100. No lettering or logos.`
        const image = await generateCubeArtwork(prompt)
        setArtModal({
          ...text,
          image: await compressArtworkImage(image),
          kind: 'Cloudflare generated artwork',
        })
      } catch (imageError) {
        setArtModal({
          ...text,
          image: createLocalStudyImage(parameters.colorPalette, analysis),
          kind: 'Local cube study render',
        })
        setMessage(`AI interpretation ready. Image generation unavailable: ${imageError.message}`)
      }
    } catch (e) {
      setMessage(`AI interpretation unavailable: ${e.message}`)
    } finally {
      setAiBusy(false)
    }
  }

  function openAuth() {
    if (!firebaseReady || !auth) {
      setMessage(
        'Add Firebase web app configuration to frontend/.env to enable accounts and saved galleries.',
      )
      return
    }
    setAuthOpen(true)
  }
  async function saveCurrent() {
    if (!authUser) {
      openAuth()
      return
    }
    if (!artModal) return
    setSaveBusy(true)
    setMessage('')
    try {
      await saveArtwork(authUser.uid, {
        title: artModal.title || 'Cube world study',
        imageBase64: artModal.image,
        cubeState: cube,
        analysis,
        visualParameters: parameters,
        aiDescription: artModal.description || 'No AI description attached.',
        artworkType: artModal.kind,
      })
      const next = await listArtworks(authUser.uid)
      setArtworks(next)
      setMessage('Saved to your gallery.')
    } catch (e) {
      setMessage(e.message)
    } finally {
      setSaveBusy(false)
    }
  }
  async function deleteSaved(id) {
    try {
      await removeArtwork(authUser.uid, id)
      setArtworks((items) => items.filter((item) => item.id !== id))
    } catch (e) {
      setMessage(e.message)
    }
  }

  const isArabic = lang === 'AR'
  const copy = getSiteCopy(isArabic)
  return (
    <div className="app-shell" dir={isArabic ? 'rtl' : 'ltr'} lang={isArabic ? 'ar' : 'en'}>
      <SiteHeader
        isArabic={isArabic}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((v) => !v)}
        navigate={navigate}
        page={page}
        copy={copy}
        onSimulator={() => {
          setScanSolve(false)
          navigate('simulator')
        }}
        artworkCount={artworks.length}
        authUser={authUser}
        onSignIn={openAuth}
        language={lang}
        onToggleLanguage={() => setLang((v) => (v === 'EN' ? 'AR' : 'EN'))}
      />
      {page === 'home' && (
        <HomePage copy={copy} cube={cube} onTurn={move} onNavigate={setPage} isArabic={isArabic} />
      )}
      {page === 'studio' && (
        <StudioPage
          isArabic={isArabic}
          title={copy.studioTitle}
          cube={cube}
          history={history}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          actions={{ move, undo, redo: redoMove, shuffle, reset }}
          analysis={analysis}
          analysisOpen={analysisOpen}
          onToggleAnalysis={() => setAnalysisOpen((v) => !v)}
          interpretation={interpretation}
          aiBusy={aiBusy}
          message={message}
          onDismissMessage={() => setMessage('')}
          artworkCount={artworks.length}
          authUser={authUser}
          onGenerate={askAI}
          onGallery={() => (authUser ? setPage('gallery') : openAuth())}
          onScan={() => setPage('camera')}
        />
      )}
      {page === 'gallery' && (
        <GalleryPage
          isArabic={isArabic}
          copy={copy}
          authUser={authUser}
          artworks={artworks}
          onStudio={() => setPage('studio')}
          onSignIn={openAuth}
          onOpenArtwork={setArtModal}
          onDelete={deleteSaved}
        />
      )}
      {page === 'camera' && (
        <ScanPage
          authUser={authUser}
          onSignIn={openAuth}
          onChat={(context) => {
            setCube(context.cube)
            setScanContext(context)
            navigate('chat')
          }}
          isArabic={isArabic}
          onApply={(nextCube) => {
            setCube(nextCube)
            setHistory(['SCAN'])
            setPast([])
            setFuture([])
            setScanSolve(true)
            setPage('simulator')
          }}
        />
      )}
      {page === 'simulator' && (
        <SimulatorPage
          cube={cube}
          onTurn={move}
          onReplace={setCube}
          onShuffle={shuffle}
          onReset={reset}
          isArabic={isArabic}
          authUser={authUser}
          onSignIn={openAuth}
          autoSolve={scanSolve}
        />
      )}
      {page === 'arcade' && (
        <ArcadePage
          isArabic={isArabic}
          onStudio={(nextCube) => {
            setPast((stack) => [...stack.slice(-23), { cube, history }])
            setFuture([])
            setPrevious(cube)
            setCube(nextCube)
            setHistory(['PATTERN'])
            navigate('studio')
          }}
        />
      )}
      {page === 'stories' && <StoriesPage isArabic={isArabic} onPlay={playStory} />}
      {page === 'chat' && (
        <ChatPage
          scanContext={scanContext}
          onClearScan={() => setScanContext(null)}
          isArabic={isArabic}
          analysis={analysis}
          parameters={parameters}
          authUser={authUser}
          onSignIn={openAuth}
        />
      )}
      <SiteFooter onHome={() => setPage('home')} />
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} />}
      {artModal && (
        <ArtworkDialog
          artwork={artModal}
          onClose={() => setArtModal(null)}
          onSave={saveCurrent}
          saveBusy={saveBusy}
          user={authUser}
        />
      )}
    </div>
  )
}
