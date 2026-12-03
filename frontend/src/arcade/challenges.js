import { faceColors, solvedCube, turnFace } from '../cube/state.js'

export const levels = [
  { id: 'warmup', moves: 3, name: 'First turns', ar: 'أول الحركات', color: '#a9f4c4' },
  { id: 'focus', moves: 6, name: 'Find your rhythm', ar: 'ابحث عن إيقاعك', color: '#ffd500' },
  { id: 'flow', moves: 12, name: 'Into the scramble', ar: 'داخل التحدّي', color: '#7da9ff' },
]
export const patterns = [
  {
    id: 'checker',
    name: 'Checkerboard',
    ar: 'رقعة الشطرنج',
    description: 'Six faces. One alternating rhythm.',
    arDescription: 'ستة أوجه ونمط متناوب واحد.',
    moves: 'R2 L2 U2 D2 F2 B2',
    color: '#ffd500',
  },
  {
    id: 'orbit',
    name: 'Color orbit',
    ar: 'مدار الألوان',
    description: 'Move a little color across every face.',
    arDescription: 'حرّك الألوان عبر أوجه المكعب.',
    moves: "U D' R L' F B' U D'",
    color: '#7da9ff',
  },
  {
    id: 'pulse',
    name: 'Four-turn pulse',
    ar: 'نبضة بأربع حركات',
    description: 'A small sequence with a striking result.',
    arDescription: 'تسلسل صغير يصنع فرقًا واضحًا.',
    moves: "R U R' U'",
    color: '#fa775d',
  },
]
export function expandMoves(algorithm) {
  const moves = Array.isArray(algorithm) ? algorithm : algorithm.trim().split(/\s+/)
  return moves.filter(Boolean).flatMap((move) => {
    if (!/^[URFDLB](?:2|')?$/.test(move)) throw new Error('Invalid move notation.')
    return move.endsWith('2') ? [move[0], move[0]] : [move]
  })
}
export function applyMoves(cube, moves) {
  return expandMoves(moves).reduce(
    (state, move) => turnFace(state, move[0], !move.endsWith("'")),
    cube,
  )
}
export function reduceTrail(moves) {
  const stack = []
  for (const move of expandMoves(moves)) {
    const last = stack.at(-1)
    const power = move.endsWith("'") ? 3 : 1
    if (last?.face === move[0]) {
      last.power = (last.power + power) % 4
      if (!last.power) stack.pop()
    } else stack.push({ face: move[0], power })
  }
  return stack.map(({ face, power }) => face + (power === 2 ? '2' : power === 3 ? "'" : ''))
}
export function nextHint(trail) {
  const move = reduceTrail(trail).at(-1)
  if (!move) return null
  return move.endsWith("'") || move.endsWith('2') ? move[0] : `${move}'`
}
export function solvedFaces(cube) {
  return ['U', 'R', 'F', 'D', 'L', 'B'].filter(
    (face) => new Set(faceColors(cube, face).map((s) => s.color)).size === 1,
  ).length
}
export function dailyChallenge(day, level) {
  let seed = 2166136261
  for (const c of `${day}:${level.id}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0
  const random = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
  const faces = ['U', 'R', 'F', 'D', 'L', 'B']
  const axis = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 }
  const moves = []
  for (let i = 0; i < level.moves; i++) {
    const choices = faces.filter((f) => !i || axis[f] !== axis[moves[i - 1][0]])
    moves.push(choices[Math.floor(random() * choices.length)] + (random() < 0.5 ? "'" : ''))
  }
  let cube = applyMoves(solvedCube(), moves)
  if (solvedFaces(cube) === 6) {
    const last = moves.at(-1)
    moves[moves.length - 1] = last.endsWith("'") ? last[0] : `${last}'`
    cube = applyMoves(solvedCube(), moves)
  }
  return { moves, cube }
}
