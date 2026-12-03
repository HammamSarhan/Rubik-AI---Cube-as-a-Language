import { useEffect, useRef, useState } from 'react'
import { createCubeScene } from '../cube/createCubeScene'

const CUBE_FACES = ['R', 'L', 'U', 'D', 'F', 'B']

export default function CubeView({ cube, onTurn, disabled = false, isArabic = false }) {
  const canvasHost = useRef(null)
  const sceneApi = useRef(null)
  const latestProps = useRef({ cube, onTurn, disabled })
  const orbitEnabled = useRef(false)
  const [orbit, setOrbit] = useState(false)
  const [inverse, setInverse] = useState(false)
  useEffect(() => {
    latestProps.current = { cube, onTurn, disabled }
    sceneApi.current?.update(cube)
  }, [cube, onTurn, disabled])

  useEffect(() => {
    const scene = createCubeScene({
      host: canvasHost.current,
      getCube: () => latestProps.current.cube,
      onTurn: (...args) => latestProps.current.onTurn(...args),
      isDisabled: () => latestProps.current.disabled,
      isOrbit: () => orbitEnabled.current,
    })
    sceneApi.current = scene
    return () => {
      scene.dispose()
      sceneApi.current = null
    }
  }, [])
  return (
    <div
      className="cube-stage"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || disabled || e.repeat) return
        const face = e.key.toUpperCase()
        if (CUBE_FACES.includes(face)) {
          e.preventDefault()
          onTurn(face, !(e.shiftKey || inverse))
        }
      }}
    >
      <div
        ref={canvasHost}
        className="cube-canvas"
        aria-label="Interactive Rubik cube. Swipe a face to turn. Drag empty space to orbit."
      />
      <div className="cube-hint">
        {isArabic
          ? orbit
            ? 'اسحب لتدوير المنظور'
            : 'اسحب الوجه لتحريكه؛ اسحب الخلفية لتدوير المنظور'
          : orbit
            ? 'Drag to orbit · Scroll to zoom'
            : 'Swipe a face to turn · Drag background to orbit'}
      </div>
      <div className="turn-controls">
        <button
          className="turn-key mode-key"
          aria-pressed={orbit}
          onClick={() => {
            orbitEnabled.current = !orbit
            setOrbit(!orbit)
          }}
        >
          {isArabic
            ? orbit
              ? 'تحريك الأوجه'
              : 'تدوير المنظور'
            : orbit
              ? 'Turn faces'
              : 'Orbit view'}
        </button>
        <button
          className="turn-key"
          aria-pressed={inverse}
          onClick={() => setInverse((v) => !v)}
          title={isArabic ? 'عكس اتجاه أزرار الحركة' : 'Reverse face button direction'}
        >
          ′
        </button>
        {CUBE_FACES.map((face) => (
          <button
            disabled={disabled}
            className="turn-key"
            key={face}
            onClick={(e) => onTurn(face, !(e.shiftKey || inverse))}
            title="Shift for inverse turn"
          >
            {face}
            {inverse ? '′' : ''}
          </button>
        ))}
        <button
          className="turn-key"
          onClick={() => sceneApi.current?.resetCamera()}
          aria-label={isArabic ? 'إعادة المنظور' : 'Reset camera'}
        >
          ⌂
        </button>
      </div>
    </div>
  )
}
