function checkerColor (x, y) {
  return (x + y) % 2 === 0 ? '#15191f' : '#0f1318'
}

function hexToRgba (hex = '', alpha = 0.34) {
  const text = String(hex || '').trim()
  if (!/^#[0-9A-Fa-f]{6}$/.test(text)) {
    return ''
  }
  const r = Number.parseInt(text.slice(1, 3), 16)
  const g = Number.parseInt(text.slice(3, 5), 16)
  const b = Number.parseInt(text.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function frameColor (store, frameIndex, x, y) {
  if (frameIndex < 0 || frameIndex >= store.frames.length) {
    return ''
  }
  return store.resolveCompositeColor(frameIndex, x, y)
}

export function cellStyle (store, x, y) {
  const current = frameColor(store, store.activeFrameIndex, x, y)
  const previous = store.onionSkin ? frameColor(store, store.activeFrameIndex - 1, x, y) : ''
  const next = store.onionSkin ? frameColor(store, store.activeFrameIndex + 1, x, y) : ''
  const style = {
    background: current || checkerColor(x, y),
    borderColor: '#25313e',
  }

  if (!current && (previous || next)) {
    const left = previous ? hexToRgba(previous, 0.3) : checkerColor(x, y)
    const right = next ? hexToRgba(next, 0.3) : checkerColor(x, y)
    style.background = `linear-gradient(135deg, ${left} 0%, ${right} 100%)`
  }

  return style
}

export function frameDiff (store, frameIndex = 0) {
  if (frameIndex <= 0 || frameIndex >= store.frameCount) {
    return 0
  }
  let diff = 0
  for (let y = 0; y < store.canvas.height; y += 1) {
    for (let x = 0; x < store.canvas.width; x += 1) {
      if (frameColor(store, frameIndex, x, y) !== frameColor(store, frameIndex - 1, x, y)) {
        diff += 1
      }
    }
  }
  return diff
}

export function renderFramePreview (store, frameIndex, scale = 6) {
  if (typeof document === 'undefined' || frameIndex < 0 || frameIndex >= store.frameCount) {
    return ''
  }
  const width = store.canvas.width
  const height = store.canvas.height
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const context = canvas.getContext('2d')
  if (!context) {
    return ''
  }

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#0b1118'
  context.fillRect(0, 0, canvas.width, canvas.height)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const color = frameColor(store, frameIndex, x, y)
      if (!color) {
        continue
      }
      context.fillStyle = color
      context.fillRect(x * scale, y * scale, scale, scale)
    }
  }
  return canvas.toDataURL('image/png')
}

export function renderSpritePreview (store, scale = 6) {
  if (typeof document === 'undefined' || !store.frameCount) {
    return ''
  }
  const width = store.canvas.width
  const height = store.canvas.height
  const canvas = document.createElement('canvas')
  canvas.width = width * store.frameCount * scale
  canvas.height = height * scale
  const context = canvas.getContext('2d')
  if (!context) {
    return ''
  }

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#0b1118'
  context.fillRect(0, 0, canvas.width, canvas.height)

  for (let frameIndex = 0; frameIndex < store.frameCount; frameIndex += 1) {
    const xOffset = frameIndex * width * scale
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const color = frameColor(store, frameIndex, x, y)
        if (!color) {
          continue
        }
        context.fillStyle = color
        context.fillRect(xOffset + x * scale, y * scale, scale, scale)
      }
    }
  }

  return canvas.toDataURL('image/png')
}
