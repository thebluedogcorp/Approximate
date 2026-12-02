import { NextRequest, NextResponse } from 'next/server'
import { clampDimension, nearestSize } from '@/lib/ai/sizes'

export const runtime = 'nodejs'

const MAX_TIMEOUT_MS = 110_000

function withTimeout(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  return { signal: controller.signal, clear: () => clearTimeout(timer) }
}

async function generateWithBuiltIn(prompt: string, size: string): Promise<string> {
  const { default: ZAI } = await import('z-ai-web-dev-sdk')
  const zai = await ZAI.create()
  const response = await zai.images.generations.create({ prompt, size })
  const base64 = response.data?.[0]?.base64
  if (!base64) throw new Error('The image engine returned no data')
  return `data:image/png;base64,${base64}`
}

/** Free, key-less fallback (Flux via the open Pollinations endpoint). */
async function generateWithPollinations(prompt: string, width: number, height: number): Promise<string> {
  const seed = Math.floor(Math.random() * 1_000_000_000)
  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
    `?width=${width}&height=${height}&model=flux&nologo=true&seed=${seed}`
  const { signal, clear } = withTimeout(MAX_TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error(`Free engine responded with ${res.status}`)
    const buffer = Buffer.from(await res.arrayBuffer())
    if (buffer.length < 1000) throw new Error('Free engine returned an empty image')
    return `data:image/png;base64,${buffer.toString('base64')}`
  } finally {
    clear()
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      prompt?: string
      width?: number
      height?: number
      style?: string
    }
    const prompt = (body.prompt || '').trim()
    if (!prompt) {
      return NextResponse.json({ error: 'Describe what you want to generate first.' }, { status: 400 })
    }

    const width = clampDimension(body.width, 1024)
    const height = clampDimension(body.height, 1024)
    const style = (body.style || '').trim()
    const fullPrompt = style ? `${prompt}. Style: ${style}.` : prompt
    const size = nearestSize(width, height)

    let image: string
    let provider = 'built-in'
    try {
      image = await generateWithBuiltIn(fullPrompt, size)
    } catch (err) {
      console.warn('[ai/generate] built-in engine unavailable, using free fallback:', err)
      image = await generateWithPollinations(fullPrompt, width, height)
      provider = 'pollinations'
    }

    return NextResponse.json({ image, provider, size })
  } catch (err) {
    console.error('[ai/generate] failed:', err)
    const message =
      err instanceof Error
        ? err.message
        : 'Image generation failed. Check your connection and try again.'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
