import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function WorldView({ parameters }) {
  const mount = useRef(null)
  const live = useRef(parameters)
  useEffect(() => {
    live.current = parameters
  }, [parameters])
  useEffect(() => {
    const host = mount.current
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100)
    camera.position.z = 10
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
    renderer.setClearColor(0, 0)
    host.appendChild(renderer.domElement)
    scene.add(new THREE.AmbientLight(0xffffff, 0.6))
    const group = new THREE.Group()
    scene.add(group)
    const particles = new THREE.BufferGeometry()
    const count = 260
    const points = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 2.2 + Math.random() * 4.5
      const a = Math.random() * Math.PI * 2
      points[i * 3] = Math.cos(a) * r
      points[i * 3 + 1] = (Math.random() - 0.5) * 5
      points[i * 3 + 2] = Math.sin(a) * r
    }
    particles.setAttribute('position', new THREE.BufferAttribute(points, 3))
    const pointsMesh = new THREE.Points(
      particles,
      new THREE.PointsMaterial({ color: '#a8ffdc', size: 0.035, transparent: true, opacity: 0.65 }),
    )
    scene.add(pointsMesh)
    const meshList = []
    let fieldKey = ''
    const resize = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    let frame
    let t = 0
    const animate = () => {
      frame = requestAnimationFrame(animate)
      t += 0.006 * (0.5 + live.current.motionSpeed)
      const p = live.current
      const palette = p.colorPalette
      const nextKey = `${palette.join('|')}:${Math.round(p.geometryDensity * 100)}`
      if (fieldKey !== nextKey) {
        fieldKey = nextKey
        group.children.forEach((mesh) => {
          mesh.geometry.dispose()
          mesh.material.dispose()
        })
        group.clear()
        meshList.length = 0
        const shapeCount = Math.round(28 + p.geometryDensity * 32)
        for (let i = 0; i < shapeCount; i++) {
          const geo =
            i % 3 === 0
              ? new THREE.IcosahedronGeometry(0.17 + Math.random() * 0.18, 1)
              : new THREE.TorusGeometry(
                  0.28 + Math.random() * 0.55,
                  0.012 + Math.random() * 0.025,
                  5,
                  32,
                )
          const mat = new THREE.MeshStandardMaterial({
            color: palette[i % palette.length],
            emissive: palette[i % palette.length],
            emissiveIntensity: 0.16,
            metalness: 0.25,
            roughness: 0.32,
            transparent: true,
            opacity: 0.72,
          })
          const mesh = new THREE.Mesh(geo, mat)
          const a = i * 2.399
          const radius = 1.1 + Math.sqrt(i) * 0.36
          mesh.position.set(
            Math.cos(a) * radius,
            Math.sin(a * 1.7) * 1.45,
            Math.sin(a) * radius * 0.48,
          )
          mesh.rotation.set(a, a * 0.7, 0)
          mesh.userData.phase = a
          meshList.push(mesh)
          group.add(mesh)
        }
      }
      group.rotation.y = t * 0.18
      group.scale.setScalar(0.86 + p.spatialStructure * 0.26)
      pointsMesh.material.opacity = Math.min(0.9, 0.2 + p.particleDensity * 0.7)
      pointsMesh.geometry.setDrawRange(0, Math.round(count * Math.min(1, p.particleDensity)))
      group.children.forEach((m) => {
        m.rotation.z += 0.001 + p.motionSpeed * 0.002
        m.scale.setScalar(0.75 + 0.25 * p.lightingIntensity + Math.sin(t + m.userData.phase) * 0.06)
        m.material.emissiveIntensity = 0.08 + p.lightingIntensity * 0.16
      })
      pointsMesh.rotation.y = -t * 0.035
      renderer.render(scene, camera)
    }
    animate()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      group.children.forEach((mesh) => {
        mesh.geometry.dispose()
        mesh.material.dispose()
      })
      pointsMesh.material.dispose()
      renderer.dispose()
      particles.dispose()
      host.removeChild(renderer.domElement)
    }
  }, [])
  return (
    <div className="world-canvas" ref={mount} aria-label="3D world generated from cube analysis" />
  )
}
