import { rgbToHex } from './glass'

/**
 * Average colour of an image, as hex, by drawing it onto a tiny canvas. Resolves to
 * null when the image can't be read: it failed to load, or it comes from another
 * site that doesn't allow cross-origin reads (CORS), which taints the canvas.
 */
export function averageImageColor(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      try {
        const size = 16
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return resolve(null)
        ctx.drawImage(img, 0, 0, size, size)
        const { data } = ctx.getImageData(0, 0, size, size)
        let r = 0
        let g = 0
        let b = 0
        let n = 0
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3] / 255
          r += data[i] * a
          g += data[i + 1] * a
          b += data[i + 2] * a
          n += a
        }
        resolve(n ? rgbToHex({ r: r / n, g: g / n, b: b / n }) : null)
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}
