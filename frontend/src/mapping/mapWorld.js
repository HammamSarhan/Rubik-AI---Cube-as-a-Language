import { FACE_COLORS } from '../cube/state.js'

export function mapWorld(analysis) {
  const ranked = Object.entries(analysis.colorDistribution).sort((a, b) => b[1] - a[1])
  return {
    colorPalette: ranked
      .slice(0, 5)
      .map(([color]) => color)
      .concat([FACE_COLORS.F]),
    geometryDensity: 0.22 + analysis.visualComplexity / 150,
    lightingIntensity: 0.55 + analysis.symmetryScore / 220,
    motionSpeed: 0.15 + (analysis.visualComplexity / 100) * 0.65,
    particleDensity: 0.18 + analysis.colorEntropy / 5,
    spatialStructure: analysis.patternScore / 100,
    visualComplexity: analysis.visualComplexity,
  }
}
