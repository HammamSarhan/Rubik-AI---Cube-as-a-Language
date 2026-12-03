import { FACE_COLORS, faceColors } from '../cube/state.js'

export function analyzeCube(cube, previous = cube, moveHistory = []) {
  const counts = Object.fromEntries(Object.values(FACE_COLORS).map((color) => [color, 0]))
  const differences = cube.reduce(
    (sum, cubie, i) =>
      sum +
      (Object.keys(cubie.stickers).some(
        (normal) => cubie.stickers[normal] !== previous[i]?.stickers?.[normal],
      )
        ? 1
        : 0),
    0,
  )
  const faces = ['U', 'D', 'F', 'B', 'R', 'L'].map((face) =>
    faceColors(cube, face).map((item) => item.color),
  )
  const stickerColors = ['U', 'F', 'R'].flatMap((face) =>
    faceColors(cube, face).map((item) => item.color),
  )
  for (const color of stickerColors) counts[color] = (counts[color] || 0) + 1
  const total = stickerColors.length || 1
  let matchingEdges = 0
  let edgeCount = 0
  const faceCounts = []
  for (const face of faces) {
    const local = Object.values(FACE_COLORS).map(
      (color) => face.filter((item) => item === color).length,
    )
    faceCounts.push(local.filter(Boolean))
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++) {
        const i = row * 3 + col
        if (col < 2) {
          edgeCount++
          if (face[i] === face[i + 1]) matchingEdges++
        }
        if (row < 2) {
          edgeCount++
          if (face[i] === face[i + 3]) matchingEdges++
        }
      }
  }
  const patternScore = Math.round((matchingEdges / edgeCount) * 100)
  const transition = [matchingEdges / edgeCount, 1 - matchingEdges / edgeCount]
  const entropy = -transition.reduce((sum, p) => (p ? sum + p * Math.log2(p) : sum), 0)
  const symmetry = faceCounts.reduce((sum, arr) => sum + Math.max(...arr) / 9, 0) / 6
  return {
    colorDistribution: counts,
    colorEntropy: Number(entropy.toFixed(3)),
    symmetryScore: Math.round(symmetry * 100),
    visualComplexity: Math.round((1 - matchingEdges / edgeCount) * 100),
    patternScore,
    moveIntensity: Math.min(
      100,
      moveHistory.length * 6 + moveHistory.filter((m) => m.endsWith("'")).length * 2,
    ),
    stateDifference: differences,
    warmColorRatio: Number(
      ((counts[FACE_COLORS.R] + counts[FACE_COLORS.L] + counts[FACE_COLORS.D]) / total).toFixed(2),
    ),
  }
}
