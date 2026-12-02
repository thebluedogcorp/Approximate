/**
 * Image sizes natively supported by the built-in image engine.
 * Arbitrary canvas sizes are mapped to the closest aspect ratio,
 * then scaled client-side so the user can work at any dimension.
 */
export const SUPPORTED_SIZES = [
  '1024x1024',
  '768x1344',
  '864x1152',
  '1344x768',
  '1152x864',
  '1440x720',
  '720x1440',
] as const

export function nearestSize(width: number, height: number): string {
  const target = Math.log(width / height)
  let best: string = SUPPORTED_SIZES[0]
  let bestDiff = Number.POSITIVE_INFINITY
  for (const size of SUPPORTED_SIZES) {
    const [sw, sh] = size.split('x').map(Number)
    const diff = Math.abs(Math.log(sw / sh) - target)
    if (diff < bestDiff) {
      bestDiff = diff
      best = size
    }
  }
  return best
}

export function clampDimension(value: unknown, fallback: number): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return fallback
  return Math.max(256, Math.min(2048, n))
}
