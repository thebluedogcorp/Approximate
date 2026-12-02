'use client'

import { Maximize2, Minus, Plus } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { useEditor } from '@/lib/editor/store'
import type { ToolId } from '@/lib/editor/types'

const HINTS: Record<ToolId, string> = {
  move: 'Click a layer to select it. Drag to move, handles to resize and rotate.',
  marquee: 'Drag on the artboard to mark a region, then refine it with AI.',
  brush: 'Paint the area you want the AI to change. Right-drag erases.',
  text: 'Click on the artboard to place a text layer.',
  pan: 'Drag to pan the canvas. Hold Space from any tool to pan too.',
}

function IconButton({
  onClick,
  title,
  children,
}: {
  onClick: () => void
  title: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
    >
      {children}
    </button>
  )
}

export function StatusBar() {
  const tool = useEditor((s) => s.tool)
  const brushSize = useEditor((s) => s.brushSize)
  const zoom = useEditor((s) => s.zoom)
  const selection = useEditor((s) => s.selection)
  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)
  const setBrushSize = useEditor((s) => s.setBrushSize)
  const zoomIn = useEditor((s) => s.zoomIn)
  const zoomOut = useEditor((s) => s.zoomOut)
  const fitToScreen = useEditor((s) => s.fitToScreen)

  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 border-t border-zinc-800 bg-zinc-900/60 px-3 text-[11px] text-zinc-500">
      <span className="truncate">{HINTS[tool]}</span>

      {tool === 'brush' && (
        <div className="flex items-center gap-2">
          <span className="text-zinc-400">Brush</span>
          <Slider
            className="w-24"
            value={[brushSize]}
            min={8}
            max={240}
            step={2}
            onValueChange={(v) => setBrushSize(v[0] ?? 48)}
            aria-label="Brush size"
          />
          <span className="w-10 tabular-nums">{brushSize}px</span>
        </div>
      )}

      {selection?.kind === 'rect' && (
        <span className="text-amber-400">
          Region {Math.round(selection.rect.width)} x {Math.round(selection.rect.height)} - Esc to clear
        </span>
      )}
      {selection?.kind === 'mask' && <span className="text-amber-400">Brush mask active</span>}

      <div className="ml-auto flex items-center gap-1.5">
        <span className="tabular-nums text-zinc-600">
          {canvasWidth} x {canvasHeight}
        </span>
        <div className="mx-1 h-4 w-px bg-zinc-800" />
        <IconButton onClick={zoomOut} title="Zoom out (-)">
          <Minus className="h-3.5 w-3.5" />
        </IconButton>
        <span className="w-10 text-center tabular-nums text-zinc-400">{Math.round(zoom * 100)}%</span>
        <IconButton onClick={zoomIn} title="Zoom in (+)">
          <Plus className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton onClick={fitToScreen} title="Fit to screen (0)">
          <Maximize2 className="h-3.5 w-3.5" />
        </IconButton>
      </div>
    </footer>
  )
}
