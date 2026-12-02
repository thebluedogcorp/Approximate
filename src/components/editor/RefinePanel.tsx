'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, Loader2, Wand2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useEditor } from '@/lib/editor/store'
import { clearMaskCanvas } from '@/lib/editor/mask-store'
import { refineRegion } from '@/lib/editor/canvas-utils'
import { REFINE_CHIPS } from '@/lib/editor/constants'

export function RefinePanel() {
  const layers = useEditor((s) => s.layers)
  const activeLayerId = useEditor((s) => s.activeLayerId)
  const selection = useEditor((s) => s.selection)
  const refining = useEditor((s) => s.refining)
  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)

  const [prompt, setPrompt] = useState('')
  const [geminiKey, setGeminiKey] = useState('')

  useEffect(() => {
    setGeminiKey(window.localStorage.getItem('approximate.geminiKey') || '')
  }, [])

  const active = layers.find((l) => l.id === activeLayerId)
  const isImage = active?.type === 'image'

  const selectionLabel =
    selection?.kind === 'rect'
      ? `${Math.round(selection.rect.width)} x ${Math.round(selection.rect.height)} px region`
      : selection?.kind === 'mask'
        ? 'Brush mask'
        : 'Entire active layer'

  const clearSelection = () => {
    const s = useEditor.getState()
    s.clearSelection()
    clearMaskCanvas(s.canvasWidth, s.canvasHeight)
  }

  const apply = async () => {
    const s = useEditor.getState()
    if (!active || active.type !== 'image' || s.refining) return
    const text = prompt.trim()
    if (!text) {
      toast.error('Tell the AI what to change in this region.')
      return
    }
    s.setRefining(true)
    try {
      const result = await refineRegion({
        layer: active,
        canvasWidth: s.canvasWidth,
        canvasHeight: s.canvasHeight,
        selection: s.selection,
        prompt: text,
      })
      const state = useEditor.getState()
      state.updateLayer(active.id, { src: result.src })
      state.clearSelection()
      clearMaskCanvas(state.canvasWidth, state.canvasHeight)
      toast.success(`Refined ${result.regionLabel}. Everything outside it stayed untouched.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The refine request failed.')
    } finally {
      useEditor.getState().setRefining(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-widest text-zinc-500">
            Editing region
          </p>
          <p className="truncate text-xs font-medium text-amber-400">{selectionLabel}</p>
        </div>
        {selection && (
          <button
            onClick={clearSelection}
            title="Clear selection (Esc)"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!isImage ? (
        <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-4 text-center text-xs leading-relaxed text-zinc-500">
          Select an image layer first (V, then click it on the canvas) - or generate one in the
          Generate panel.
        </p>
      ) : (
        <>
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
              What should change here?
            </p>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') apply()
              }}
              rows={3}
              placeholder="Replace the background with a warm studio gradient, keep the product identical..."
              className="resize-none border-zinc-800 bg-zinc-950/60 text-sm text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-amber-500/40"
            />
            <p className="mt-1 text-[10px] text-zinc-600">Ctrl+Enter to apply</p>
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
              Quick actions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REFINE_CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => setPrompt(chip)}
                  className="rounded-full bg-zinc-800/60 px-2.5 py-1 text-[11px] text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={apply}
            disabled={refining || !prompt.trim()}
            className="h-10 gap-2 bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
          >
            {refining ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {refining ? 'Refining region...' : 'Apply AI refine'}
          </Button>

          <details className="group rounded-lg border border-zinc-800 bg-zinc-950/40">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-[11px] font-medium text-zinc-400 hover:text-zinc-200">
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              AI engine settings
            </summary>
            <div className="px-3 pb-3">
              <p className="mb-2 text-[11px] leading-relaxed text-zinc-500">
                Approximate uses its built-in engine when available, then tries a free open
                endpoint. Optionally add a free Google Gemini API key (aifree.dev tier works) for
                reliable region editing on your machine. The key stays on this device.
              </p>
              <Input
                type="password"
                value={geminiKey}
                onChange={(e) => {
                  setGeminiKey(e.target.value)
                  window.localStorage.setItem('approximate.geminiKey', e.target.value)
                }}
                placeholder="Paste a Gemini API key (optional)"
                className="h-8 border-zinc-800 bg-zinc-950/60 text-xs focus-visible:ring-amber-500/40"
              />
            </div>
          </details>

          <p className="text-[10px] leading-relaxed text-zinc-600">
            How it works: the selected region (with context padding) is sent to the AI, then blended
            back with a feathered mask - so pixels outside your selection are never touched.
          </p>
        </>
      )}
    </div>
  )
}
