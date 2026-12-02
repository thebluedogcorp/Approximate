'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LogoMark } from '../LogoMark'
import { useEditor } from '@/lib/editor/store'
import { MAX_CANVAS, MIN_CANVAS, SIZE_PRESETS } from '@/lib/editor/constants'

const ONBOARDING_KEY = 'approximate.onboarded'

export function WelcomeDialog() {
  const [open, setOpen] = useState<boolean | null>(null)
  const [customW, setCustomW] = useState('1080')
  const [customH, setCustomH] = useState('1080')

  // Decide on first client render whether to show onboarding (localStorage is
  // only available in the browser, so this runs outside of effects).
  if (open === null && typeof window !== 'undefined') {
    setOpen(window.localStorage.getItem(ONBOARDING_KEY) === null)
  }

  useEffect(() => {
    useEditor.getState().setWelcomeOpen(open)
  }, [open])

  const start = (name: string, w: number, h: number) => {
    const s = useEditor.getState()
    s.setDoc(name, w, h)
    window.localStorage.setItem(ONBOARDING_KEY, '1')
    setOpen(false)
    setTimeout(() => useEditor.getState().fitToScreen(), 80)
  }

  const startCustom = () => {
    const w = Math.max(MIN_CANVAS, Math.min(MAX_CANVAS, Math.round(Number(customW) || 1080)))
    const h = Math.max(MIN_CANVAS, Math.min(MAX_CANVAS, Math.round(Number(customH) || 1080)))
    start(`Untitled-${Math.floor(Math.random() * 90 + 10)}`, w, h)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => setOpen(v)}>
      <DialogContent
        className="max-w-lg border-zinc-800 bg-zinc-900 p-6 text-zinc-100"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogTitle className="sr-only">Welcome to Approximate</DialogTitle>
        <div className="mb-5 flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Welcome to Approximate</h1>
            <p className="text-xs text-zinc-400">
              The AI image editor for brand builders. Generate, then refine any region with words.
            </p>
          </div>
        </div>

        <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
          Choose an artboard size
        </p>
        <div className="grid grid-cols-2 gap-2">
          {SIZE_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => start(`${p.name} design`, p.w, p.h)}
              className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2.5 text-left transition-colors hover:border-amber-500/50 hover:bg-zinc-800/60"
            >
              <span className="text-xs font-medium text-zinc-200">{p.name}</span>
              <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                {p.w} x {p.h}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Input
            type="number"
            value={customW}
            onChange={(e) => setCustomW(e.target.value)}
            className="h-9 border-zinc-800 bg-zinc-950/60 text-sm focus-visible:ring-amber-500/40"
            aria-label="Custom width"
          />
          <span className="text-xs text-zinc-500">x</span>
          <Input
            type="number"
            value={customH}
            onChange={(e) => setCustomH(e.target.value)}
            className="h-9 border-zinc-800 bg-zinc-950/60 text-sm focus-visible:ring-amber-500/40"
            aria-label="Custom height"
          />
          <Button
            onClick={startCustom}
            className="h-9 bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
          >
            Create
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-800 pt-4 text-[10px] text-zinc-500">
          <span>
            <kbd className="rounded bg-zinc-800 px-1 font-mono">G</kbd> generate
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1 font-mono">M</kbd> select region
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1 font-mono">B</kbd> brush mask
          </span>
          <span>
            <kbd className="rounded bg-zinc-800 px-1 font-mono">Ctrl+E</kbd> export
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
