'use client'

import type Konva from 'konva'
import type { ImageLayerData, Rect, SelectionInfo } from './types'
import { getMaskCanvas } from './mask-store'

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load image data'))
    img.src = src
  })
}

export function normRect(x1: number, y1: number, x2: number, y2: number): Rect {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  }
}

/** Bounding box of painted (alpha > 0) pixels on the mask canvas. */
export function getMaskBounds(mask: HTMLCanvasElement): Rect | null {
  const ctx = mask.getContext('2d')
  if (!ctx) return null
  const w = mask.width
  const h = mask.height
  const data = ctx.getImageData(0, 0, w, h).data
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  const stride = 2
  for (let y = 0; y < h; y += stride) {
    for (let x = 0; x < w; x += stride) {
      if (data[(y * w + x) * 4 + 3] > 16) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return {
    x: minX,
    y: minY,
    width: Math.min(maxX + stride, w) - minX,
    height: Math.min(maxY + stride, h) - minY,
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

export interface RefineParams {
  layer: ImageLayerData
  canvasWidth: number
  canvasHeight: number
  selection: SelectionInfo
  prompt: string
}

export interface RefineResult {
  src: string
  regionLabel: string
}

/**
 * The core "Approximate" pipeline:
 * 1. Resolve the target region (rect selection / brush mask / whole layer).
 * 2. Crop it from the layer raster with generous padding for context.
 * 3. Ask the AI backend to edit that crop according to the prompt.
 * 4. Paste the result back ONLY inside a feathered version of the mask,
 *    so every pixel outside the selection stays untouched.
 */
export async function refineRegion(p: RefineParams): Promise<RefineResult> {
  if (p.layer.rotation !== 0) {
    throw new Error('Reset the layer rotation to 0 before refining (select it with V and rotate back).')
  }

  const img = await loadImage(p.layer.src)
  const sx = img.naturalWidth / p.layer.width
  const sy = img.naturalHeight / p.layer.height

  // ---- 1. Resolve region (canvas coordinates) ----
  let region: Rect
  let usedMask = false
  let regionLabel = ''
  if (p.selection?.kind === 'rect') {
    region = { ...p.selection.rect }
    regionLabel = `${Math.round(region.width)} x ${Math.round(region.height)} rect`
  } else if (p.selection?.kind === 'mask') {
    const mask = getMaskCanvas(p.canvasWidth, p.canvasHeight)
    const bounds = getMaskBounds(mask)
    if (!bounds) throw new Error('The brush mask is empty. Paint the area you want to change first.')
    region = bounds
    usedMask = true
    regionLabel = 'brush mask'
  } else {
    region = { x: p.layer.x, y: p.layer.y, width: p.layer.width, height: p.layer.height }
    regionLabel = 'entire layer'
  }

  // Intersect with layer bounds and canvas bounds.
  const ix = Math.max(region.x, p.layer.x, 0)
  const iy = Math.max(region.y, p.layer.y, 0)
  const ix2 = Math.min(region.x + region.width, p.layer.x + p.layer.width, p.canvasWidth)
  const iy2 = Math.min(region.y + region.height, p.layer.y + p.layer.height, p.canvasHeight)
  if (ix2 - ix < 8 || iy2 - iy < 8) {
    throw new Error('The selection is outside the active layer.')
  }

  // Padding gives the AI visual context around the selection.
  const pad = Math.round(
    Math.min(96, Math.max(24, Math.min(ix - p.layer.x, iy - p.layer.y, p.layer.x + p.layer.width - ix2, p.layer.y + p.layer.height - iy2) * 0.5))
  )
  const cx = Math.max(ix - pad, Math.max(p.layer.x, 0))
  const cy = Math.max(iy - pad, Math.max(p.layer.y, 0))
  const cx2 = Math.min(ix2 + pad, Math.min(p.layer.x + p.layer.width, p.canvasWidth))
  const cy2 = Math.min(iy2 + pad, Math.min(p.layer.y + p.layer.height, p.canvasHeight))
  const cropRect: Rect = { x: cx, y: cy, width: cx2 - cx, height: cy2 - cy }

  // ---- 2. Crop from the natural raster ----
  const cw = Math.max(16, Math.round(cropRect.width * sx))
  const ch = Math.max(16, Math.round(cropRect.height * sy))
  const cropCanvas = document.createElement('canvas')
  cropCanvas.width = cw
  cropCanvas.height = ch
  const cropCtx = cropCanvas.getContext('2d')
  if (!cropCtx) throw new Error('Canvas is not available')
  cropCtx.drawImage(
    img,
    (cropRect.x - p.layer.x) * sx,
    (cropRect.y - p.layer.y) * sy,
    cropRect.width * sx,
    cropRect.height * sy,
    0,
    0,
    cw,
    ch
  )

  // Downscale huge crops before sending them to the API.
  const maxDim = 1024
  const downScale = Math.min(1, maxDim / Math.max(cw, ch))
  let payloadUrl = cropCanvas.toDataURL('image/png')
  let apiW = cw
  let apiH = ch
  if (downScale < 1) {
    apiW = Math.max(8, Math.round(cw * downScale))
    apiH = Math.max(8, Math.round(ch * downScale))
    const apiCanvas = document.createElement('canvas')
    apiCanvas.width = apiW
    apiCanvas.height = apiH
    apiCanvas.getContext('2d')?.drawImage(cropCanvas, 0, 0, apiW, apiH)
    payloadUrl = apiCanvas.toDataURL('image/png')
  }

  // ---- 3. Ask the backend to edit the crop ----
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (typeof window !== 'undefined') {
    const geminiKey = window.localStorage.getItem('approximate.geminiKey')
    if (geminiKey) headers['x-gemini-key'] = geminiKey
  }
  const res = await fetch('/api/ai/refine', {
    method: 'POST',
    headers,
    body: JSON.stringify({ image: payloadUrl, prompt: p.prompt, width: apiW, height: apiH }),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error || `The AI refine request failed (${res.status}).`)
  }
  const data = (await res.json()) as { image: string }
  const edited = await loadImage(data.image)

  // ---- 4. Feathered paste back ----
  const paste = document.createElement('canvas')
  paste.width = cw
  paste.height = ch
  const pctx = paste.getContext('2d')
  if (!pctx) throw new Error('Canvas is not available')
  pctx.drawImage(edited, 0, 0, cw, ch)

  const featherMask = document.createElement('canvas')
  featherMask.width = cw
  featherMask.height = ch
  const fctx = featherMask.getContext('2d')
  if (!fctx) throw new Error('Canvas is not available')

  if (usedMask) {
    fctx.filter = 'blur(4px)'
    fctx.drawImage(
      getMaskCanvas(p.canvasWidth, p.canvasHeight),
      cropRect.x,
      cropRect.y,
      cropRect.width,
      cropRect.height,
      0,
      0,
      cw,
      ch
    )
    fctx.filter = 'none'
  } else {
    const feather = Math.max(6, Math.min(24, cw * 0.06, ch * 0.06))
    const rx = (ix - cropRect.x) * sx
    const ry = (iy - cropRect.y) * sy
    const rw = (ix2 - ix) * sx
    const rh = (iy2 - iy) * sy
    fctx.filter = `blur(${feather / 2}px)`
    roundRectPath(fctx, rx, ry, rw, rh, feather)
    fctx.fillStyle = '#ffffff'
    fctx.fill()
    fctx.filter = 'none'
  }

  pctx.globalCompositeOperation = 'destination-in'
  pctx.drawImage(featherMask, 0, 0)
  pctx.globalCompositeOperation = 'source-over'

  // Composite onto the untouched full raster.
  const out = document.createElement('canvas')
  out.width = img.naturalWidth
  out.height = img.naturalHeight
  const octx = out.getContext('2d')
  if (!octx) throw new Error('Canvas is not available')
  octx.drawImage(img, 0, 0)
  octx.drawImage(paste, (cropRect.x - p.layer.x) * sx, (cropRect.y - p.layer.y) * sy)

  return { src: out.toDataURL('image/png'), regionLabel }
}

export function exportStage(
  stage: Konva.Stage,
  opts: { format: 'png' | 'jpeg'; scale: number; quality?: number }
): string {
  if (opts.format === 'png') {
    return stage.toDataURL({ mimeType: 'image/png', pixelRatio: opts.scale })
  }
  const canvas = stage.toCanvas({ pixelRatio: opts.scale })
  const out = document.createElement('canvas')
  out.width = canvas.width
  out.height = canvas.height
  const ctx = out.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(canvas, 0, 0)
  return out.toDataURL('image/jpeg', opts.quality ?? 0.92)
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'design'
  )
}

export function nextLayerName(layers: { name: string }[], base: string): string {
  const count = layers.filter((l) => l.name.startsWith(base)).length
  return `${base} ${count + 1}`
}
