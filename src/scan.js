export const MAX_BYTES = 20 * 1024 * 1024
export const MAX_SIDE = 3000

export function imageSize(width, height) {
  if (!width || !height || width * height > 48000000) {
    throw Error('Choose an image up to 48 megapixels.')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  return {width:Math.max(1, Math.round(width * scale)), height:Math.max(1, Math.round(height * scale))}
}

// The crop always refers to the displayed, rotated canvas. Clamp both
// endpoints before rounding so a selection can never exceed that canvas.
export function bounds(a, b, width, height) {
  const clamp = (v, max) => Math.max(0, Math.min(Math.round(v), max))
  const x1 = clamp(a.x,width), x2 = clamp(b.x,width)
  const y1 = clamp(a.y,height), y2 = clamp(b.y,height)
  return {left:Math.min(x1,x2), top:Math.min(y1,y2), width:Math.abs(x2-x1), height:Math.abs(y2-y1)}
}

export function stats(text) {
  return {
    words: (text.match(/\S+/gu) || []).length,
    characters: Array.from(text).length
  }
}

export function filename(name) {
  return (name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_') || 'scan') + '.txt'
}

export function paragraphs(text) {
  return text.trim().split(/\n\s*\n/).map(s => s.trim().replace(/[ \t]*\n[ \t]*/g, ' ')).join('\n\n')
}
