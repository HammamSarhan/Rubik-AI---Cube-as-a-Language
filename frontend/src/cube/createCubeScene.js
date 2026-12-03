import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { turnFace } from './state.js'

const FACE_DIRECTIONS = {
  R: [1, 0, 0],
  L: [-1, 0, 0],
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
}
const getCubeSignature = (c) =>
  JSON.stringify(
    c
      .map((x) => [x.pos, Object.entries(x.stickers).sort()])
      .sort((a, b) => a[0].join().localeCompare(b[0].join())),
  )
// Owns the Three.js scene, materials, pointer input, turn animation and cleanup.
export function createCubeScene({ host, getCube, onTurn, isDisabled, isOrbit }) {
  const scene = new THREE.Scene()
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 0.95
  host.appendChild(renderer.domElement)
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
  camera.position.set(5, 4.3, 6)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 5
  controls.maxDistance = 14
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1.15))
  const light = new THREE.DirectionalLight(0xffffff, 2.2)
  light.position.set(4, 8, 5)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  light.shadow.normalBias = 0.035
  scene.add(light)
  const rim = new THREE.DirectionalLight(0xffffff, 0.7)
  rim.position.set(-5, 3, -4)
  scene.add(rim)
  const cubeGroup = new THREE.Group()
  scene.add(cubeGroup)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.ShadowMaterial({ opacity: 0.28 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.58
  floor.receiveShadow = true
  scene.add(floor)
  const cubieGeometry = new RoundedBoxGeometry(0.97, 0.97, 0.97, 3, 0.075)
  const stickerGeometry = new RoundedBoxGeometry(0.84, 0.84, 0.025, 3, 0.055)
  const cubieMaterial = new THREE.MeshPhysicalMaterial({
    color: '#101214',
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.22,
  })
  const stickerMaterials = new Map()
  const stickerMeshes = []
  let displayedCube = getCube()
  let animation = null
  function rebuildCube(value) {
    cubeGroup.clear()
    stickerMeshes.length = 0
    for (const c of value) {
      if (!Object.keys(c.stickers).length) continue
      const piece = new THREE.Group()
      piece.position.set(...c.pos)
      piece.userData.pos = c.pos
      cubeGroup.add(piece)
      const body = new THREE.Mesh(cubieGeometry, cubieMaterial)
      body.castShadow = true
      body.receiveShadow = true
      piece.add(body)
      for (const [normal, color] of Object.entries(c.stickers)) {
        if (!stickerMaterials.has(color))
          stickerMaterials.set(
            color,
            new THREE.MeshPhysicalMaterial({
              color,
              roughness: 0.36,
              metalness: 0,
              clearcoat: 0.25,
              clearcoatRoughness: 0.3,
            }),
          )
        const tile = new THREE.Mesh(stickerGeometry, stickerMaterials.get(color))
        const n = new THREE.Vector3(...normal.split(',').map(Number))
        tile.position.copy(n).multiplyScalar(0.493)
        tile.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
        tile.userData.face = Object.keys(FACE_DIRECTIONS).find(
          (f) => FACE_DIRECTIONS[f].join() === normal,
        )
        piece.add(tile)
        stickerMeshes.push(tile)
      }
    }
  }
  rebuildCube(displayedCube)
  function updateCube(next) {
    if (getCubeSignature(displayedCube) === getCubeSignature(next)) return
    if (animation) {
      animation = null
      rebuildCube(next)
      displayedCube = next
      return
    }
    let match
    for (const face of Object.keys(FACE_DIRECTIONS))
      for (const clockwise of [true, false])
        if (getCubeSignature(turnFace(displayedCube, face, clockwise)) === getCubeSignature(next))
          match = { face, clockwise }
    if (!match) {
      rebuildCube(next)
      displayedCube = next
      return
    }
    const n = FACE_DIRECTIONS[match.face]
    const axis = n.findIndex(Boolean)
    const pivot = new THREE.Group()
    cubeGroup.add(pivot)
    for (const piece of [...cubeGroup.children])
      if (piece !== pivot && piece.userData.pos?.[axis] === n[axis]) pivot.attach(piece)
    animation = {
      pivot,
      axis,
      angle: ((match.clockwise ? -1 : 1) * n[axis] * Math.PI) / 2,
      start: performance.now(),
      next,
    }
    displayedCube = next
  }
  const sceneApi = {
    update: updateCube,
    resetCamera: () => {
      camera.position.set(5, 4.3, 6)
      controls.target.set(0, 0, 0)
      controls.update()
    },
  }
  const observer = new ResizeObserver(() => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (w && h) {
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
  })
  observer.observe(host)
  const raycaster = new THREE.Raycaster()
  let pointerStart = null
  function pickFace(e) {
    const r = renderer.domElement.getBoundingClientRect()
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        (-(e.clientY - r.top) / r.height) * 2 + 1,
      ),
      camera,
    )
    return raycaster.intersectObjects(stickerMeshes, false)[0]?.object.userData.face
  }
  const pointerDown = (e) => {
    const face = pickFace(e)
    pointerStart = { x: e.clientX, y: e.clientY, face }
    controls.enableRotate = isOrbit() || !face || e.button === 2
  }
  const pointerUp = (e) => {
    if (!pointerStart) return
    const d = pointerStart
    pointerStart = null
    if (!isOrbit() && d.face && e.button === 0 && !isDisabled() && !animation) {
      const delta = Math.hypot(e.clientX - d.x, e.clientY - d.y)
      onTurn(d.face, delta < 6 ? !e.shiftKey : e.clientX - d.x + e.clientY - d.y > 0)
    }
    controls.enableRotate = true
  }
  const cancel = () => {
    pointerStart = null
    controls.enableRotate = true
  }
  renderer.domElement.addEventListener('pointerdown', pointerDown, true)
  renderer.domElement.addEventListener('pointerup', pointerUp)
  renderer.domElement.addEventListener('pointercancel', cancel)
  let frame
  function render() {
    frame = requestAnimationFrame(render)
    if (animation) {
      const t = Math.min(1, (performance.now() - animation.start) / 280)
      const v = t * t * (3 - 2 * t)
      animation.pivot.rotation[['x', 'y', 'z'][animation.axis]] = animation.angle * v
      if (t === 1) {
        const next = animation.next
        animation = null
        rebuildCube(next)
      }
    }
    controls.update()
    renderer.render(scene, camera)
  }
  render()
  sceneApi.dispose = () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    controls.dispose()
    renderer.domElement.removeEventListener('pointerdown', pointerDown, true)
    renderer.domElement.removeEventListener('pointerup', pointerUp)
    renderer.domElement.removeEventListener('pointercancel', cancel)
    cubieGeometry.dispose()
    stickerGeometry.dispose()
    cubieMaterial.dispose()
    stickerMaterials.forEach((m) => m.dispose())
    floor.geometry.dispose()
    floor.material.dispose()
    renderer.dispose()
    host.removeChild(renderer.domElement)
  }
  return sceneApi
}
