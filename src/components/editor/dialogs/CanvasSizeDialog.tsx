'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useEditor } from '@/lib/editor/store'
import { MAX_CANVAS, MIN_CANVAS, SIZE_PRESETS } from '@/lib/editor/constants'

export function CanvasSizeDialog() {
  const open = useEditor((s) => s.sizeDialogOpen)
  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)
  const [w, setW] = useState('1080')
  const [h, setH] = useState('1080')
  const [presetId, setPresetId] = useState<string | null>(null)
  const [lastOpen, setLastOpen] = useState(false)

  // Refresh fields whenever the dialog opens (render-phase state adjustment).
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setW(String(canvasWidth))
      setH(String(canvasHeight))
      setPresetId(null)
    }
  }

  const apply = () => {
    const s = useEditor.getState()
    const nw = Math.max(MIN_CANVAS, Math.min(MAX_CANVAS, Math.round(Number(w) || 1080)))
    const nh = Math.max(MIN_CANVAS, Math.min(MAX_CANVAS, Math.round(Number(h) || 1080)))
    s.resizeCanvas(nw, nh)
    s.setSizeDialogOpen(false)
    setTimeout(() => useEditor.getState().fitToScreen(), 80)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => useEditor.getState().setSizeDialogOpen(v)}>
      <DialogContent className="max-w-md border-zinc-800 bg-zinc-900 p-5 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-sm">Canvas size</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-1.5">
          {SIZE_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPresetId(p.id)
                setW(String(p.w))
                setH(String(p.h))
              }}
              aria-pressed={presetId === p.id}
              className={`flex items-center justify-between rounded-md px-2.5 py-2 text-left transition-colors ${
                presetId === p.id
                  ? 'bg-zinc-800 ring-1 ring-amber-500/40'
                  : 'bg-zinc-800/40 hover:bg-zinc-800'
              }`}
            >
              <span className="text-[11px] font-medium text-zinc-200">{p.name}</span>
              <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                {p.w} x {p.h}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            value={w}
            onChange={(e) => setW(e.target.value)}
            className="h-9 border-zinc-800 bg-zinc-950/60 text-sm focus-visible:ring-amber-500/40"
            aria-label="Canvas width"
          />
          <span className="text-xs text-zinc-500">x</span>
          <Input
            type="number"
            value={h}
            onChange={(e) => setH(e.target.value)}
            className="h-9 border-zinc-800 bg-zinc-950/60 text-sm focus-visible:ring-amber-500/40"
            aria-label="Canvas height"
          />
          <Button
            onClick={apply}
            className="h-9 bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
          >
            Resize
          </Button>
        </div>
        <p className="text-[10px] text-zinc-600">
          Layers keep their current size and position. Undo works as usual.
        </p>
      </DialogContent>
    </Dialog>
  )
}
