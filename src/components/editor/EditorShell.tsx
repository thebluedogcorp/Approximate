'use client'

import dynamic from 'next/dynamic'
import { TopBar } from './TopBar'
import { ToolBar } from './ToolBar'
import { RightPanel } from './RightPanel'
import { StatusBar } from './StatusBar'
import { WelcomeDialog } from './dialogs/WelcomeDialog'
import { CanvasSizeDialog } from './dialogs/CanvasSizeDialog'
import { ExportDialog } from './dialogs/ExportDialog'
import { TextEditDialog } from './dialogs/TextEditDialog'
import { useShortcuts } from '@/lib/editor/use-shortcuts'

const CanvasStage = dynamic(
  () => import('./CanvasStage').then((m) => m.CanvasStage),
  { ssr: false, loading: () => null }
)

export function EditorShell() {
  useShortcuts()
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#09090b] text-zinc-100">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <ToolBar />
        <main className="relative min-h-0 min-w-0 flex-1">
          <CanvasStage />
        </main>
        <RightPanel />
      </div>
      <StatusBar />
      <WelcomeDialog />
      <CanvasSizeDialog />
      <ExportDialog />
      <TextEditDialog />
    </div>
  )
}
