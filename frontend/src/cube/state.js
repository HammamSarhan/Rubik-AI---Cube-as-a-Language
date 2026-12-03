// Conventional sticker palette: white/yellow, green/blue, red/orange are opposite.
const FACE_COLORS = {
  U: '#ffffff',
  D: '#ffd500',
  F: '#009b48',
  B: '#0046ad',
  R: '#b71234',
  L: '#ff5800',
}
const normals = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  R: [1, 0, 0],
  L: [-1, 0, 0],
}
const key = (v) => v.join(',')

export function solvedCube() {
  const cubies = []
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const stickers = {}
        for (const [face, [nx, ny, nz]] of Object.entries(normals))
          if (x * nx + y * ny + z * nz === 1) stickers[key([nx, ny, nz])] = FACE_COLORS[face]
        cubies.push({ pos: [x, y, z], stickers })
      }
  return cubies
}

function rotateVector(v, axis, quarter) {
  let [x, y, z] = v
  for (let i = 0; i < (quarter > 0 ? quarter : 4 + quarter); i++) {
    if (axis === 0) [y, z] = [-z, y]
    if (axis === 1) [x, z] = [z, -x]
    if (axis === 2) [x, y] = [-y, x]
  }
  return [x, y, z]
}

export function turnFace(cube, face, clockwise = true) {
  const axis = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 }[face]
  const sign = { R: 1, L: -1, U: 1, D: -1, F: 1, B: -1 }[face]
  const layer = sign
  const quarter = (clockwise ? -1 : 1) * sign
  return cube.map((cubie) => {
    if (cubie.pos[axis] !== layer) return cubie
    const pos = rotateVector(cubie.pos, axis, quarter)
    const stickers = Object.fromEntries(
      Object.entries(cubie.stickers).map(([n, color]) => [
        key(rotateVector(n.split(',').map(Number), axis, quarter)),
        color,
      ]),
    )
    return { pos, stickers }
  })
}

export function shuffleCube(cube, count = 18) {
  let next = cube
  const faces = Object.keys(normals)
  for (let i = 0; i < count; i++)
    next = turnFace(next, faces[Math.floor(Math.random() * faces.length)], Math.random() > 0.5)
  return next
}

export function faceColors(cube, face) {
  const [nx, ny, nz] = normals[face]
  return cube
    .filter(({ pos }) => pos[0] * nx + pos[1] * ny + pos[2] * nz === 1)
    .map(({ pos, stickers }) => ({ pos, color: stickers[key([nx, ny, nz])] }))
    .sort((a, b) =>
      face === 'U'
        ? a.pos[2] - b.pos[2] || a.pos[0] - b.pos[0]
        : face === 'D'
          ? b.pos[2] - a.pos[2] || a.pos[0] - b.pos[0]
          : face === 'R'
            ? b.pos[1] - a.pos[1] || b.pos[2] - a.pos[2]
            : face === 'L'
              ? b.pos[1] - a.pos[1] || a.pos[2] - b.pos[2]
              : face === 'B'
                ? b.pos[1] - a.pos[1] || b.pos[0] - a.pos[0]
                : b.pos[1] - a.pos[1] || a.pos[0] - b.pos[0],
    )
}

export function applyFaceColors(cube, faceMap) {
  const next = cube.map(({ pos, stickers }) => ({ pos: [...pos], stickers: { ...stickers } }))
  for (const face of Object.keys(normals)) {
    const values = faceMap[face]
    if (!values) continue
    const normal = key(normals[face])
    for (const [index, cell] of faceColors(next, face).entries()) {
      if (values[index]) {
        const cubie = next.find((item) => item.pos.every((value, axis) => value === cell.pos[axis]))
        if (cubie) cubie.stickers[normal] = values[index]
      }
    }
  }
  return next
}

export { FACE_COLORS }
