'use client'

import { useEffect, useReducer } from 'react'

/**
 * Small image cache + hook for rendering data-URL images inside Konva.
 * Konva needs a fully loaded HTMLImageElement before drawing.
 */

const cache = new Map<string, HTMLImageElement>()
const listeners = new Set<() => void>()

function load(src: string): HTMLImageElement {
  const existing = cache.get(src)
  if (existing) return existing
  const img = new Image()
  img.onload = () => listeners.forEach((fn) => fn())
  img.src = src
  cache.set(src, img)
  if (cache.size > 60) {
    // Keep memory bounded: drop the oldest entries that are not in use anymore.
    const keys = [...cache.keys()].slice(0, 20)
    keys.forEach((k) => cache.delete(k))
  }
  return img
}

export function useKonvaImage(src: string): HTMLImageElement | null {
  const [, force] = useReducer((c: number) => c + 1, 0)

  useEffect(() => {
    listeners.add(force)
    load(src)
    return () => {
      listeners.delete(force)
    }
  }, [src, force])

  const img = cache.get(src)
  if (img && img.complete && img.naturalWidth > 0) return img
  return null
}
