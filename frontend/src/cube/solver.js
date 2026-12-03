const normals = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
}
export function faceletString(cube) {
  const centers = {}
  for (const [face, n] of Object.entries(normals)) {
    const c = cube.find((c) => c.pos.every((v, i) => v === n[i]))
    centers[c?.stickers[n.join()]] = face
  }
  if (Object.keys(centers).length !== 6 || centers.undefined)
    throw new Error(
      'Centers must contain six different colors. / يجب أن تكون ألوان المراكز مختلفة.',
    )
  let result = ''
  for (const [face, n] of Object.entries(normals))
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++) {
        const p =
          face === 'U'
            ? [col - 1, 1, row - 1]
            : face === 'D'
              ? [col - 1, -1, 1 - row]
              : face === 'R'
                ? [1, 1 - row, 1 - col]
                : face === 'L'
                  ? [-1, 1 - row, col - 1]
                  : face === 'F'
                    ? [col - 1, 1 - row, 1]
                    : [1 - col, 1 - row, -1]
        const c = cube.find((c) => c.pos.every((v, i) => v === p[i]))
        result += centers[c?.stickers[n.join()]] || '?'
      }
  if ([...Object.keys(normals)].some((f) => result.split(f).length - 1 !== 9))
    throw new Error('Use exactly nine stickers of each color. / يجب إدخال تسعة ملصقات من كل لون.')
  return result
}
export function validateState(c) {
  const permutation = (a, n) =>
    a.length === n &&
    new Set(a).size === n &&
    a.every((v) => Number.isInteger(v) && v >= 0 && v < n)
  const parity = (a) => a.reduce((s, v, i) => s + a.slice(i + 1).filter((x) => x < v).length, 0) % 2
  if (
    !permutation(c.cp, 8) ||
    !permutation(c.ep, 12) ||
    c.co.some((v) => !Number.isInteger(v)) ||
    c.eo.some((v) => !Number.isInteger(v)) ||
    c.co.reduce((a, b) => a + b, 0) % 3 ||
    c.eo.reduce((a, b) => a + b, 0) % 2 ||
    parity(c.cp) !== parity(c.ep)
  )
    throw new Error(
      'This cube cannot be solved. Check face orientation and sticker colors. / الحالة غير قابلة للحل؛ راجع اتجاه الأوجه والألوان.',
    )
}
export function solveCube(cube) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./solver.worker.js', import.meta.url), { type: 'module' })
    const timeout = setTimeout(() => {
      worker.terminate()
      reject(new Error('Solver timed out. Check the colors and try again.'))
    }, 90000)
    worker.onmessage = ({ data }) => {
      clearTimeout(timeout)
      worker.terminate()
      if (data.error) reject(new Error(data.error))
      else resolve(data.moves)
    }
    worker.onerror = () => {
      clearTimeout(timeout)
      worker.terminate()
      reject(new Error('Could not start the cube solver.'))
    }
    worker.postMessage(cube)
  })
}
