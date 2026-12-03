import { faceletString } from './solver'

export function tutorialPrompt(cube, moves) {
  return `Create an educational Rubik cube tutorial poster. White plastic 3x3 cube, saturated colored stickers, clear large rotation arrows, tidy dark background, six numbered panels. Show how to read face turns: U top, D bottom, F front, B back, R right, L left. Clockwise is viewed directly at the turned face; prime means inverse. Verified current facelet state (URFDLB order): ${faceletString(cube)}. Verified solution: ${moves.join(' ') || 'Already solved'}. Focus the first panels on the first three moves: ${moves.slice(0, 3).join(' ')}. Use minimal labels. This is a visual teaching companion to the exact moves shown by the application.`
}
