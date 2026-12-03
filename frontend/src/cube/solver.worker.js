import Cube from './solverEngine.js'
import { faceletString, validateState } from './solver'
self.onmessage = ({ data }) => {
  try {
    const input = faceletString(data)
    const c = Cube.fromString(input)
    validateState(c)
    if (c.asString() !== input)
      throw new Error('Invalid sticker arrangement. Check each face orientation.')
    if (c.isSolved()) {
      self.postMessage({ moves: [] })
      return
    }
    Cube.initSolver()
    const solution = c.solve()
    const check = c.clone()
    check.move(solution)
    if (!check.isSolved()) throw new Error('Solution validation failed.')
    self.postMessage({
      moves: solution
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .flatMap((m) => (m.endsWith('2') ? [m[0], m[0]] : [m])),
    })
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}
