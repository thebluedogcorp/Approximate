'use client'

import { useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useEditor } from '@/lib/editor/store'
import { FONT_OPTIONS, TEXT_COLORS } from '@/lib/editor/constants'
import type { TextLayerData } from '@/lib/editor/types'

export function TextEditDialog() {
  const textEditingId = useEditor((s) => s.textEditingId)
  const layers = useEditor((s) => s.layers)

  const layer = layers.find((l) => l.id === textEditingId)

  // Snapshot for undo when the dialog opens.
  useEffect(() => {
    if (textEditingId) useEditor.getState().commit()
  }, [textEditingId])

  const update = (patch: Partial<TextLayerData>) => {
    if (!textEditingId) return
    useEditor.getState().updateLayer(textEditingId, patch, false)
  }

  const close = () => useEditor.getState().setTextEditingId(null)

  const fontId = layer?.type === 'text' ? FONT_OPTIONS.find((f) => f.stack === layer.fontFamily)?.id || 'sans' : 'sans'

  return (
    <Dialog open={textEditingId !== null} onOpenChange={(v) => (!v ? close() : null)}>
      <DialogContent className="max-w-sm border-zinc-800 bg-zinc-900 p-5 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-sm">Edit text</DialogTitle>
        </DialogHeader>
        {layer?.type === 'text' ? (
          <div className="flex flex-col gap-4">
            <Textarea
              value={layer.text}
              onChange={(e) => update({ text: e.target.value })}
              rows={2}
              className="resize-none border-zinc-800 bg-zinc-950/60 text-base text-zinc-100 focus-visible:ring-amber-500/40"
            />
            <div className="flex items-center gap-2">
              <span className="w-14 text-[11px] text-zinc-500">Size</span>
              <Slider
                className="flex-1"
                value={[layer.fontSize]}
                min={12}
                max={220}
                step={1}
                onValueChange={(v) => update({ fontSize: v[0] ?? 48 })}
                aria-label="Font size"
              />
              <span className="w-9 text-right font-mono text-[10px] tabular-nums text-zinc-400">
                {layer.fontSize}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-14 text-[11px] text-zinc-500">Font</span>
              <Select
                value={fontId}
                onValueChange={(v) => {
                  const f = FONT_OPTIONS.find((o) => o.id === v)
                  if (f) update({ fontFamily: f.stack })
                }}
              >
                <SelectTrigger className="h-8 flex-1 border-zinc-800 bg-zinc-950/60 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-zinc-800 bg-zinc-900 text-xs">
                  {FONT_OPTIONS.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={String(layer.fontWeight)}
                onValueChange={(v) => update({ fontWeight: Number(v) })}
              >
                <SelectTrigger className="h-8 w-28 border-zinc-800 bg-zinc-950/60 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-zinc-800 bg-zinc-900 text-xs">
                  <SelectItem value="400">Regular</SelectItem>
                  <SelectItem value="600">Semibold</SelectItem>
                  <SelectItem value="800">Black</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-14 text-[11px] text-zinc-500">Color</span>
              <div className="flex flex-1 items-center gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => update({ fill: c })}
                    aria-label={`Text color ${c}`}
                    className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                      layer.fill.toLowerCase() === c.toLowerCase()
                        ? 'border-amber-400 ring-1 ring-amber-400/50'
                        : 'border-zinc-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-between">
              <button
                onClick={() => {
                  useEditor.getState().removeLayer(layer.id)
                }}
                className="text-[11px] text-red-400 hover:text-red-300"
              >
                Delete layer
              </button>
              <Button
                onClick={close}
                className="h-8 bg-amber-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-zinc-500">This text layer no longer exists.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
