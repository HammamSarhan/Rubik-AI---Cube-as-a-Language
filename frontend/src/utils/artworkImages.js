export function createLocalStudyImage(palette, analysis) {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 700
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(490, 330, 10, 480, 350, 600)
  grad.addColorStop(0, '#242a2a')
  grad.addColorStop(1, '#101214')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 960, 700)
  for (let ring = 0; ring < 8; ring++) {
    const radius = 52 + ring * 34
    const color = palette[ring % palette.length]
    ctx.beginPath()
    ctx.ellipse(480, 348, radius * 1.2, radius * 0.82, ring * 0.13, 0, Math.PI * 2)
    ctx.strokeStyle = `${color}80`
    ctx.lineWidth = 1 + analysis.visualComplexity / 70
    ctx.stroke()
    for (let dot = 0; dot < 16; dot++) {
      const a = (dot / 16) * Math.PI * 2 + ring * 0.3
      ctx.beginPath()
      ctx.arc(
        480 + Math.cos(a) * radius * 1.2,
        348 + Math.sin(a) * radius * 0.82,
        2.5,
        0,
        Math.PI * 2,
      )
      ctx.fillStyle = color
      ctx.fill()
    }
  }
  ctx.fillStyle = '#e5e9e4'
  ctx.font = '500 14px Arial'
  ctx.letterSpacing = '3px'
  ctx.fillText('RUBIK AI  /  CUBE STUDY', 44, 54)
  return canvas.toDataURL('image/jpeg', 0.74)
}

export async function compressArtworkImage(dataUrl) {
  const image = new Image()
  await new Promise((resolve, reject) => {
    image.onload = resolve
    image.onerror = reject
    image.src = dataUrl
  })
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  for (const quality of [0.78, 0.67, 0.56, 0.48]) {
    const compressed = canvas.toDataURL('image/jpeg', quality)
    if (compressed.length * 0.75 < 650_000) return compressed
  }
  const smaller = document.createElement('canvas')
  smaller.width = 760
  smaller.height = Math.round((760 * canvas.height) / canvas.width)
  smaller.getContext('2d').drawImage(canvas, 0, 0, smaller.width, smaller.height)
  return smaller.toDataURL('image/jpeg', 0.48)
}
