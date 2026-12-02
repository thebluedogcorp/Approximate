'use client'

import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Plus,
  Trash2,
  Type as TypeIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { useEditor } from '@/lib/editor/store'
import { BLEND_OPTIONS, FONT_OPTIONS, TEXT_COLORS } from '@/lib/editor/constants'
import type { LayerData, TextLayerData } from '@/lib/editor/types'

function LayerThumb({ layer }: { layer: LayerData }) {
  if (layer.type === 'image') {
    return (
      <img
        src={layer.src}
        alt=""
        className="h-9 w-9 shrink-0 rounded-md border border-zinc-800 bg-zinc-950 object-cover"
      />
    )
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950">
      <TypeIcon className="h-4 w-4" style={{ color: layer.fill }} />
    </div>
  )
}

export function LayersPanel() {
  const layers = useEditor((s) => s.layers)
  const activeLayerId = useEditor((s) => s.activeLayerId)
  const [renamingId, setRenamingId] = useState<string | null>(null)

  const active = layers.find((l) => l.id === activeLayerId)

  const addText = () => {
    toast('Pick a spot on the artboard with the Text tool (T).')
    useEditor.getState().setTool('text')
  }

  const displayed = [...layers].reverse()

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        onClick={addText}
        className="h-8 gap-1.5 border-zinc-800 bg-transparent text-xs text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
      >
        <Plus className="h-3.5 w-3.5" />
        Add text layer
      </Button>

      <div className="flex flex-col gap-1">
        {displayed.length === 0 && (
          <p className="px-1 py-2 text-[11px] text-zinc-600">
            No layers yet. Generate an image to get started.
          </p>
        )}
        {displayed.map((layer) => {
          const isActive = layer.id === activeLayerId
          return (
            <div
              key={layer.id}
              onClick={() => useEditor.getState().setActiveLayer(layer.id)}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors ${
                isActive
                  ? 'border-amber-500/40 bg-zinc-800/80'
                  : 'border-transparent bg-zinc-800/30 hover:bg-zinc-800/60'
              }`}
            >
              <LayerThumb layer={layer} />
              <div className="min-w-0 flex-1">
                {renamingId === layer.id ? (
                  <input
                    autoFocus
                    defaultValue={layer.name}
                    onBlur={(e) => {
                      const name = e.target.value.trim()
                      if (name) useEditor.getState().updateLayer(layer.id, { name }, false)
                      setRenamingId(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                    }}
                    className="h-6 w-full rounded bg-zinc-900 px-1.5 text-xs text-zinc-100 outline-none ring-1 ring-amber-500/50"
                  />
                ) : (
                  <p
                    onDoubleClick={() => setRenamingId(layer.id)}
                    className="truncate text-xs font-medium text-zinc-200"
                    title={`${layer.name} (double-click to rename)`}
                  >
                    {layer.name}
                  </p>
                )}
                <p className="text-[10px] text-zinc-500">
                  {layer.type === 'image'
                    ? `${layer.naturalWidth} x ${layer.naturalHeight}`
                    : `${layer.fontSize}px text`}
                </p>
              </div>
              <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    useEditor.getState().toggleLock(layer.id)
                  }}
                  title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:text-zinc-200"
                >
                  {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    useEditor.getState().toggleVisible(layer.id)
                  }}
                  title={layer.visible ? 'Hide layer' : 'Show layer'}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:text-zinc-200"
                >
                  {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {active && (
        <div className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
          <p className="text-[10px] font-medium uppercase tracking-widest text-zinc-500">
            Layer settings - {active.name}
          </p>

          <div className="flex items-center gap-2">
            <span className="w-14 text-[11px] text-zinc-500">Opacity</span>
            <Slider
              className="flex-1"
              value={[Math.round(active.opacity * 100)]}
              min={0}
              max={100}
              step={1}
              onPointerDown={() => useEditor.getState().commit()}
              onValueChange={(v) =>
                useEditor.getState().updateLayer(active.id, { opacity: (v[0] ?? 100) / 100 }, false)
              }
              aria-label="Layer opacity"
            />
            <span className="w-9 text-right font-mono text-[10px] tabular-nums text-zinc-400">
              {Math.round(active.opacity * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-14 text-[11px] text-zinc-500">Blend</span>
            <Select
              value={active.blend}
              onValueChange={(v) =>
                useEditor.getState().updateLayer(active.id, { blend: v as LayerData['blend'] })
              }
            >
              <SelectTrigger className="h-8 flex-1 border-zinc-800 bg-zinc-950/60 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800 text-xs">
                {BLEND_OPTIONS.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {active.type === 'text' && (
            <TextSettings layer={active as TextLayerData} />
          )}

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1">
              <button
                onClick={() => useEditor.getState().moveLayer(active.id, 1)}
                title="Bring forward"
                className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => useEditor.getState().moveLayer(active.id, -1)}
                title="Send backward"
                className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => useEditor.getState().duplicateLayer(active.id)}
                title="Duplicate (Ctrl+D)"
                className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              onClick={() => useEditor.getState().removeLayer(active.id)}
              title="Delete layer (Del)"
              className="flex h-7 items-center gap-1 rounded px-2 text-[11px] text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function TextSettings({ layer }: { layer: TextLayerData }) {
  const update = (patch: Partial<TextLayerData>) =>
    useEditor.getState().updateLayer(layer.id, patch, false)

  const fontId =
    FONT_OPTIONS.find((f) => f.stack === layer.fontFamily)?.id || 'sans'

  return (
    <>
      <div className="flex items-center gap-2">
        <span className="w-14 text-[11px] text-zinc-500">Size</span>
        <Slider
          className="flex-1"
          value={[layer.fontSize]}
          min={12}
          max={220}
          step={1}
          onPointerDown={() => useEditor.getState().commit()}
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
          <SelectContent className="bg-zinc-900 border-zinc-800 text-xs">
            {FONT_OPTIONS.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-14 text-[11px] text-zinc-500">Weight</span>
        <Select
          value={String(layer.fontWeight)}
          onValueChange={(v) => update({ fontWeight: Number(v) })}
        >
          <SelectTrigger className="h-8 flex-1 border-zinc-800 bg-zinc-950/60 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800 text-xs">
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
              onClick={() => {
                useEditor.getState().commit()
                update({ fill: c })
              }}
              title={c}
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
    </>
  )
}

