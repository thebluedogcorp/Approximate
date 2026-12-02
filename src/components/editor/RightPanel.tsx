'use client'

import { useState } from 'react'
import { Layers, Sparkles, Wand2 } from 'lucide-react'
import { GeneratePanel } from './GeneratePanel'
import { RefinePanel } from './RefinePanel'
import { LayersPanel } from './LayersPanel'

type TabId = 'generate' | 'refine' | 'layers'

const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: 'generate', label: 'Generate', icon: Sparkles },
  { id: 'refine', label: 'Refine', icon: Wand2 },
  { id: 'layers', label: 'Layers', icon: Layers },
]

export function RightPanel() {
  const [tab, setTab] = useState<TabId>('generate')

  return (
    <aside className="flex w-[320px] shrink-0 flex-col border-l border-zinc-800 bg-zinc-900/60 backdrop-blur">
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-zinc-800 px-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-pressed={active}
              className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
                active
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-400' : ''}`} />
              {label}
            </button>
          )
        })}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'generate' && <GeneratePanel />}
        {tab === 'refine' && <RefinePanel />}
        {tab === 'layers' && <LayersPanel />}
      </div>
    </aside>
  )
}
