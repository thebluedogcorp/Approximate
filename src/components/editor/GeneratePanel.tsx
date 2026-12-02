'use client'

import { useState } from 'react'
import { ChevronDown, Loader2, Lightbulb, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { useEditor, uid } from '@/lib/editor/store'
import { loadImage, nextLayerName } from '@/lib/editor/canvas-utils'
import { GENERATE_IDEAS, SIZE_PRESETS, STYLE_OPTIONS } from '@/lib/editor/constants'
import type { ImageLayerData } from '@/lib/editor/types'

type SizeMode = 'canvas' | 'preset' | 'custom'

export function GeneratePanel() {
  const [prompt, setPrompt] = useState('')
  const [styleId, setStyleId] = useState('none')
  const [sizeMode, setSizeMode] = useState<SizeMode>('canvas')
  const [presetId, setPresetId] = useState('ig-post')
  const [customW, setCustomW] = useState('1024')
  const [customH, setCustomH] = useState('1024')

  const generating = useEditor((s) => s.generating)

  const targetDims = (): { w: number; h: number } => {
    const s = useEditor.getState()
    if (sizeMode === 'canvas') return { w: s.canvasWidth, h: s.canvasHeight }
    if (sizeMode === 'preset') {
      const preset = SIZE_PRESETS.find((p) => p.id === presetId)
      if (preset) return { w: preset.w, h: preset.h }
    }
    return {
      w: Math.max(256, Math.min(2048, Math.round(Number(customW) || 1024))),
      h: Math.max(256, Math.min(2048, Math.round(Number(customH) || 1024))),
    }
  }

  const generate = async () => {
    const s = useEditor.getState()
    if (s.generating) return
    const text = prompt.trim()
    if (!text) {
      toast.error('Describe what you want to generate first.')
      return
    }
    const { w, h } = targetDims()
    const style = STYLE_OPTIONS.find((o) => o.id === styleId)?.suffix || ''
    s.setGenerating(true)
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, width: w, height: h, style }),
      })
      const data = (await res.json()) as { image?: string; provider?: string; error?: string }
      if (!res.ok || !data.image) {
        throw new Error(data.error || `Generation failed (${res.status}).`)
      }
      const img = await loadImage(data.image)
      const state = useEditor.getState()
      const scale = Math.min(
        (state.canvasWidth * 0.92) / img.naturalWidth,
        (state.canvasHeight * 0.92) / img.naturalHeight,
        1
      )
      const width = img.naturalWidth * scale
      const height = img.naturalHeight * scale
      const layer: ImageLayerData = {
        id: uid(),
        type: 'image',
        name: nextLayerName(state.layers, 'Generated'),
        src: data.image,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        x: (state.canvasWidth - width) / 2,
        y: (state.canvasHeight - height) / 2,
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        blend: 'source-over',
      }
      state.addLayer(layer)
      state.setTool('move')
      toast.success(`Image added as a layer - engine: ${data.provider || 'built-in'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Generation failed.')
    } finally {
      useEditor.getState().setGenerating(false)
    }
  }

  const idea = () => {
    const pool = GENERATE_IDEAS.filter((p) => p !== prompt)
    setPrompt(pool[Math.floor(Math.random() * pool.length)])
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
          Prompt
        </p>
        <Textarea
          id="generate-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') generate()
          }}
          rows={4}
          placeholder="A minimal geometric falcon logo mark, flat vector, warm amber on charcoal..."
          className="resize-none border-zinc-800 bg-zinc-950/60 text-sm text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-amber-500/40"
        />
        <div className="mt-1.5 flex items-center justify-between">
          <button
            onClick={idea}
            className="flex items-center gap-1 text-[11px] text-zinc-500 transition-colors hover:text-amber-400"
          >
            <Lightbulb className="h-3 w-3" />
            Try an idea
          </button>
          <span className="text-[10px] text-zinc-600">Ctrl+Enter</span>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
          Style
        </p>
        <div className="flex flex-wrap gap-1.5">
          {STYLE_OPTIONS.map((o) => (
            <button
              key={o.id}
              onClick={() => setStyleId(o.id)}
              aria-pressed={styleId === o.id}
              className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                styleId === o.id
                  ? 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/40'
                  : 'bg-zinc-800/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
          Output size
        </p>
        <div className="mb-2 flex gap-1.5">
          {(
            [
              { id: 'canvas', label: 'Match canvas' },
              { id: 'preset', label: 'Preset' },
              { id: 'custom', label: 'Custom' },
            ] as { id: SizeMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setSizeMode(m.id)}
              aria-pressed={sizeMode === m.id}
              className={`h-7 flex-1 rounded-md text-[11px] font-medium transition-colors ${
                sizeMode === m.id
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'bg-zinc-800/40 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {sizeMode === 'preset' && (
          <div className="grid grid-cols-2 gap-1.5">
            {SIZE_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPresetId(p.id)}
                aria-pressed={presetId === p.id}
                className={`rounded-md px-2 py-1.5 text-left transition-colors ${
                  presetId === p.id
                    ? 'bg-zinc-800 ring-1 ring-amber-500/40'
                    : 'bg-zinc-800/40 hover:bg-zinc-800'
                }`}
              >
                <span className="block text-[11px] font-medium text-zinc-200">{p.name}</span>
                <span className="block font-mono text-[10px] tabular-nums text-zinc-500">
                  {p.w} x {p.h}
                </span>
              </button>
            ))}
          </div>
        )}
        {sizeMode === 'custom' && (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={customW}
              onChange={(e) => setCustomW(e.target.value)}
              className="h-8 border-zinc-800 bg-zinc-950/60 text-sm focus-visible:ring-amber-500/40"
              aria-label="Custom width"
            />
            <span className="text-xs text-zinc-500">x</span>
            <Input
              type="number"
              value={customH}
              onChange={(e) => setCustomH(e.target.value)}
              className="h-8 border-zinc-800 bg-zinc-950/60 text-sm focus-visible:ring-amber-500/40"
              aria-label="Custom height"
            />
          </div>
        )}
        {sizeMode === 'canvas' && (
          <p className="font-mono text-[11px] tabular-nums text-zinc-600">
            {useEditor.getState().canvasWidth} x {useEditor.getState().canvasHeight} px
          </p>
        )}
      </div>

      <Button
        onClick={generate}
        disabled={generating || !prompt.trim()}
        className="h-10 gap-2 bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
      >
        {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {generating ? 'Generating...' : 'Generate image'}
      </Button>
      <p className="text-center text-[10px] text-zinc-600">
        Free to use - powered by open models. The result lands as a new layer.
      </p>

      <details className="group rounded-lg border border-zinc-800 bg-zinc-950/40">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-[11px] font-medium text-zinc-400 hover:text-zinc-200">
          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
          How generation works
        </summary>
        <p className="px-3 pb-3 text-[11px] leading-relaxed text-zinc-500">
          Approximate renders at the aspect ratio you choose, then drops the result straight onto
          your artboard as an editable layer - no chat detours. If no built-in engine is configured,
          it falls back to a free open endpoint automatically.
        </p>
      </details>
    </div>
  )
}
