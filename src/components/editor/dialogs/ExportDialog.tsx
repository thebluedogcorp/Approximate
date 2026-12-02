'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { useEditor } from '@/lib/editor/store'
import { getStage } from '@/lib/editor/stage-registry'
import { downloadDataUrl, exportStage, slugify } from '@/lib/editor/canvas-utils'

type Format = 'png' | 'jpeg'

export function ExportDialog() {
  const open = useEditor((s) => s.exportOpen)
  const docName = useEditor((s) => s.docName)
  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)

  const [format, setFormat] = useState<Format>('png')
  const [scale, setScale] = useState(1)
  const [quality, setQuality] = useState(92)
  const [filename, setFilename] = useState('')
  const [busy, setBusy] = useState(false)

  const name = (filename.trim() || slugify(docName)) + (format === 'png' ? '.png' : '.jpg')

  const download = () => {
    const stage = getStage()
    if (!stage) {
      toast.error('The canvas is not ready yet.')
      return
    }
    setBusy(true)
    try {
      const url = exportStage(stage, { format, scale, quality: quality / 100 })
      downloadDataUrl(url, name)
      toast.success(`Exported ${canvasWidth * scale} x ${canvasHeight * scale} ${format.toUpperCase()}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => useEditor.getState().setExportOpen(v)}>
      <DialogContent className="max-w-sm border-zinc-800 bg-zinc-900 p-5 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-sm">Export design</DialogTitle>
        </DialogHeader>

        <div>
          <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
            Format
          </p>
          <div className="flex gap-1.5">
            {(
              [
                { id: 'png', label: 'PNG (transparent)' },
                { id: 'jpeg', label: 'JPG' },
              ] as { id: Format; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFormat(f.id)}
                aria-pressed={format === f.id}
                className={`h-8 flex-1 rounded-md text-xs font-medium transition-colors ${
                  format === f.id
                    ? 'bg-zinc-800 text-zinc-100 ring-1 ring-amber-500/40'
                    : 'bg-zinc-800/40 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
            Resolution
          </p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <button
                key={s}
                onClick={() => setScale(s)}
                aria-pressed={scale === s}
                className={`h-8 flex-1 rounded-md text-xs font-medium transition-colors ${
                  scale === s
                    ? 'bg-zinc-800 text-zinc-100 ring-1 ring-amber-500/40'
                    : 'bg-zinc-800/40 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          <p className="mt-1 font-mono text-[10px] tabular-nums text-zinc-600">
            {canvasWidth * scale} x {canvasHeight * scale} px
          </p>
        </div>

        {format === 'jpeg' && (
          <div className="flex items-center gap-2">
            <span className="w-16 text-[11px] text-zinc-500">Quality</span>
            <Slider
              className="flex-1"
              value={[quality]}
              min={50}
              max={100}
              step={1}
              onValueChange={(v) => setQuality(v[0] ?? 92)}
              aria-label="JPEG quality"
            />
            <span className="w-9 text-right font-mono text-[10px] tabular-nums text-zinc-400">
              {quality}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-500">File</span>
          <Input
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            placeholder={slugify(docName)}
            className="h-8 flex-1 border-zinc-800 bg-zinc-950/60 text-xs focus-visible:ring-amber-500/40"
          />
          <span className="text-[10px] text-zinc-600">{format === 'png' ? '.png' : '.jpg'}</span>
        </div>

        <Button
          onClick={download}
          disabled={busy}
          className="h-9 gap-2 bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Download {name}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
