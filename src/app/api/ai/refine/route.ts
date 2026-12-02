import { NextRequest, NextResponse } from 'next/server'
import { nearestSize } from '@/lib/ai/sizes'

export const runtime = 'nodejs'

const MAX_TIMEOUT_MS = 110_000

function withTimeout(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  return { signal: controller.signal, clear: () => clearTimeout(timer) }
}

interface EditPart {
  text?: string
  inlineData?: { mimeType: string; data: string }
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(dataUrl.trim())
  if (!match) return null
  return { mimeType: match[1], base64: match[2] }
}

/** Built-in engine (used when the runtime provides credentials, e.g. managed deployments). */
async function refineWithBuiltIn(image: string, prompt: string, size: string): Promise<string> {
  const { default: ZAI } = await import('z-ai-web-dev-sdk')
  const zai = await ZAI.create()
  const response = await zai.images.generations.edit({
    prompt,
    images: [{ url: image }],
    size,
  })
  const base64 = response.data?.[0]?.base64
  if (!base64) throw new Error('The refine engine returned no data')
  return `data:image/png;base64,${base64}`
}

/** Free, key-less attempt via the open Pollinations kontext model. */
async function refineWithPollinations(image: string, prompt: string, width: number, height: number): Promise<string> {
  const { signal, clear } = withTimeout(MAX_TIMEOUT_MS)
  try {
    const res = await fetch('https://image.pollinations.ai/prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        prompt,
        model: 'kontext',
        image,
        width,
        height,
        nologo: true,
      }),
    })
    if (!res.ok) throw new Error(`Free refine engine responded with ${res.status}`)
    const payload = (await res.json()) as { image?: string; data?: { base64?: string }[] }
    const base64 = payload.data?.[0]?.base64
    if (base64) return `data:image/png;base64,${base64}`
    if (payload.image && payload.image.startsWith('data:')) return payload.image
    throw new Error('Free refine engine returned no data')
  } finally {
    clear()
  }
}

/** Gemini image editing (free tier works - "nano banana" style edit models). */
async function refineWithGemini(image: string, prompt: string, apiKey: string): Promise<string> {
  const parsed = parseDataUrl(image)
  if (!parsed) throw new Error('The image payload could not be decoded')
  const models = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp']
  let lastError: unknown = null
  for (const model of models) {
    const { signal, clear } = withTimeout(MAX_TIMEOUT_MS)
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType: parsed.mimeType, data: parsed.base64 } },
                ],
              },
            ],
            generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
          }),
        }
      )
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Gemini responded ${res.status}: ${text.slice(0, 200)}`)
      }
      const payload = (await res.json()) as {
        candidates?: { content?: { parts?: EditPart[] } }[]
      }
      const parts = payload.candidates?.[0]?.content?.parts || []
      const imagePart = parts.find((p) => p.inlineData?.data)
      if (imagePart?.inlineData?.data) {
        return `data:${imagePart.inlineData.mimeType || 'image/png'};base64,${imagePart.inlineData.data}`
      }
      throw new Error('Gemini returned no image')
    } catch (err) {
      lastError = err
    } finally {
      clear()
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Gemini refine failed')
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      image?: string
      prompt?: string
      width?: number
      height?: number
    }
    const image = body.image
    const prompt = (body.prompt || '').trim()
    if (!image || !prompt) {
      return NextResponse.json({ error: 'An image and an edit prompt are required.' }, { status: 400 })
    }
    const width = Math.round(Number(body.width) || 1024)
    const height = Math.round(Number(body.height) || 1024)
    const size = nearestSize(Math.max(64, width), Math.max(64, height))
    const geminiKey = req.headers.get('x-gemini-key')?.trim() || ''

    const attempts: { name: string; run: () => Promise<string> }[] = [
      { name: 'built-in', run: () => refineWithBuiltIn(image, prompt, size) },
      { name: 'pollinations', run: () => refineWithPollinations(image, prompt, width, height) },
    ]
    if (geminiKey) {
      attempts.push({ name: 'gemini', run: () => refineWithGemini(image, prompt, geminiKey) })
    }

    const errors: string[] = []
    for (const attempt of attempts) {
      try {
        const result = await attempt.run()
        return NextResponse.json({ image: result, provider: attempt.name })
      } catch (err) {
        console.warn(`[ai/refine] provider "${attempt.name}" failed:`, err)
        errors.push(`${attempt.name}: ${err instanceof Error ? err.message : 'unknown error'}`)
      }
    }

    const guided =
      'No refine engine was available. ' +
      (geminiKey
        ? 'Check your Gemini API key and internet connection, then try again.'
        : 'You can add a free Google Gemini API key in the Refine panel (AI settings) to enable region editing on your machine.')
    console.error('[ai/refine] all providers failed:', errors.join(' | '))
    return NextResponse.json({ error: guided }, { status: 502 })
  } catch (err) {
    console.error('[ai/refine] failed:', err)
    const message = err instanceof Error ? err.message : 'The refine request failed.'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
