'use client'

/**
 * Stores the current brush mask (alpha channel).
 * The visible overlay canvas in the editor doubles as the mask storage so the
 * user sees exactly what will be sent to the AI. When no canvas is registered
 * (e.g. before the stage mounts) we fall back to an offscreen canvas.
 */

let domCanvas: HTMLCanvasElement | null = null
let fallbackCanvas: HTMLCanvasElement | null = null

export function registerMaskCanvas(canvas: HTMLCanvasElement | null): void {
  domCanvas = canvas
}

export function getMaskCanvas(width: number, height: number): HTMLCanvasElement {
  if (domCanvas) {
    if (domCanvas.width !== width) domCanvas.width = width
    if (domCanvas.height !== height) domCanvas.height = height
    return domCanvas
  }
  if (!fallbackCanvas) {
    fallbackCanvas = document.createElement('canvas')
  }
  if (fallbackCanvas.width !== width) fallbackCanvas.width = width
  if (fallbackCanvas.height !== height) fallbackCanvas.height = height
  return fallbackCanvas
}

export function clearMaskCanvas(width: number, height: number): void {
  const canvas = getMaskCanvas(width, height)
  canvas.getContext('2d')?.clearRect(0, 0, width, height)
}
