'use client'

import { Hand, MousePointer2, Paintbrush, SquareDashed, Type } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useEditor } from '@/lib/editor/store'
import type { ToolId } from '@/lib/editor/types'
import { clearMaskCanvas } from '@/lib/editor/mask-store'

const TOOLS: { id: ToolId; icon: typeof MousePointer2; label: string; key: string }[] = [
  { id: 'move', icon: MousePointer2, label: 'Move and select', key: 'V' },
  { id: 'marquee', icon: SquareDashed, label: 'Rectangle select', key: 'M' },
  { id: 'brush', icon: Paintbrush, label: 'Brush mask', key: 'B' },
  { id: 'text', icon: Type, label: 'Text', key: 'T' },
  { id: 'pan', icon: Hand, label: 'Pan canvas', key: 'H' },
]

export function ToolBar() {
  const tool = useEditor((s) => s.tool)
  const setTool = useEditor((s) => s.setTool)
  const setSelection = useEditor((s) => s.setSelection)
  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)

  const pick = (id: ToolId) => {
    if (id === 'brush') setSelection(null)
    if (id === 'marquee') clearMaskCanvas(canvasWidth, canvasHeight)
    setTool(id)
  }

  return (
    <TooltipProvider delayDuration={300}>
      <nav
        aria-label="Tools"
        className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-zinc-800 bg-zinc-900/60 py-2"
      >
        {TOOLS.map(({ id, icon: Icon, label, key }) => {
          const active = tool === id
          return (
            <Tooltip key={id}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => pick(id)}
                  aria-label={label}
                  aria-pressed={active}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                {label} <span className="ml-1 text-zinc-500">{key}</span>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </nav>
    </TooltipProvider>
  )
}
