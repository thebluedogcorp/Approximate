'use client'

import { Download, Github, Undo2, Redo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEditor } from '@/lib/editor/store'
import { LogoMark } from './LogoMark'

const REPO_URL = 'https://github.com/thebluedogcorp/Approximate'

export function TopBar() {
  const docName = useEditor((s) => s.docName)
  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const setDocName = useEditor((s) => s.setDocName)
  const undo = useEditor((s) => s.undo)
  const redo = useEditor((s) => s.redo)
  const setExportOpen = useEditor((s) => s.setExportOpen)
  const setSizeDialogOpen = useEditor((s) => s.setSizeDialogOpen)

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-800 bg-zinc-900/60 px-3 backdrop-blur">
      <LogoMark className="h-6 w-6" />
      <span className="text-sm font-semibold tracking-tight text-zinc-100">Approximate</span>
      <div className="mx-1 h-5 w-px bg-zinc-800" />
      <input
        value={docName}
        onChange={(e) => setDocName(e.target.value)}
        aria-label="Document name"
        className="h-7 w-44 rounded-md bg-transparent px-2 text-sm text-zinc-300 outline-none transition-colors hover:bg-zinc-800/60 focus:bg-zinc-800"
      />
      <div className="flex items-center gap-0.5">
        <button
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1" />

      <button
        onClick={() => setSizeDialogOpen(true)}
        title="Canvas size"
        className="h-7 rounded-md px-2 font-mono text-[11px] tabular-nums text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
      >
        {canvasWidth} x {canvasHeight}
      </button>
      <a
        href={REPO_URL}
        target="_blank"
        rel="noreferrer"
        title="View on GitHub"
        className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
      >
        <Github className="h-4 w-4" />
      </a>
      <Button
        size="sm"
        onClick={() => setExportOpen(true)}
        className="h-8 gap-1.5 bg-amber-500 font-semibold text-zinc-950 hover:bg-amber-400"
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>
    </header>
  )
}
