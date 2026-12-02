'use client'

import { create } from 'zustand'
import type { LayerData, Rect, SelectionInfo, ToolId } from './types'
import { MIN_BRUSH, MAX_BRUSH, MIN_CANVAS, MAX_CANVAS } from './constants'
import { clearMaskCanvas, getMaskCanvas } from './mask-store'

interface Snapshot {
  layers: LayerData[]
  activeLayerId: string | null
}

function snap(state: EditorState): Snapshot {
  return {
    layers: state.layers.map((l) => ({ ...l })),
    activeLayerId: state.activeLayerId,
  }
}

const HISTORY_LIMIT = 30

export interface EditorState {
  docName: string
  canvasWidth: number
  canvasHeight: number
  layers: LayerData[]
  activeLayerId: string | null
  tool: ToolId
  brushSize: number
  selection: SelectionInfo
  zoom: number
  panX: number
  panY: number
  viewport: { width: number; height: number }
  generating: boolean
  refining: boolean
  exportOpen: boolean
  sizeDialogOpen: boolean
  welcomeOpen: boolean
  textEditingId: string | null
  past: Snapshot[]
  future: Snapshot[]

  setDoc: (docName: string, w: number, h: number) => void
  resizeCanvas: (w: number, h: number) => void
  setDocName: (name: string) => void
  setTool: (tool: ToolId) => void
  setBrushSize: (size: number) => void
  setSelection: (selection: SelectionInfo) => void
  clearSelection: () => void
  setZoomPan: (zoom: number, panX: number, panY: number) => void
  setPan: (panX: number, panY: number) => void
  setZoom: (zoom: number) => void
  zoomIn: () => void
  zoomOut: () => void
  fitToScreen: () => void
  setViewport: (width: number, height: number) => void
  setGenerating: (busy: boolean) => void
  setRefining: (busy: boolean) => void
  setExportOpen: (open: boolean) => void
  setSizeDialogOpen: (open: boolean) => void
  setWelcomeOpen: (open: boolean) => void
  setTextEditingId: (id: string | null) => void

  addLayer: (layer: LayerData) => string
  updateLayer: (id: string, patch: Partial<LayerData>, history?: boolean) => void
  removeLayer: (id: string) => void
  duplicateLayer: (id: string) => void
  moveLayer: (id: string, direction: 1 | -1) => void
  setActiveLayer: (id: string | null) => void
  toggleVisible: (id: string) => void
  toggleLock: (id: string) => void
  commit: () => void
  undo: () => void
  redo: () => void
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export const useEditor = create<EditorState>((set, get) => ({
  docName: 'Untitled-1',
  canvasWidth: 1080,
  canvasHeight: 1080,
  layers: [],
  activeLayerId: null,
  tool: 'move',
  brushSize: 48,
  selection: null,
  zoom: 1,
  panX: 0,
  panY: 0,
  viewport: { width: 0, height: 0 },
  generating: false,
  refining: false,
  exportOpen: false,
  sizeDialogOpen: false,
  welcomeOpen: false,
  textEditingId: null,
  past: [],
  future: [],

  setDoc: (docName, w, h) =>
    set(() => ({
      docName,
      canvasWidth: clamp(w, MIN_CANVAS, MAX_CANVAS),
      canvasHeight: clamp(h, MIN_CANVAS, MAX_CANVAS),
      layers: [],
      activeLayerId: null,
      selection: null,
      past: [],
      future: [],
      zoom: 1,
      panX: 0,
      panY: 0,
      tool: 'move',
      textEditingId: null,
    })),

  resizeCanvas: (w, h) =>
    set((s) => ({
      past: [...s.past.slice(-HISTORY_LIMIT), snap(s)],
      future: [],
      canvasWidth: clamp(w, MIN_CANVAS, MAX_CANVAS),
      canvasHeight: clamp(h, MIN_CANVAS, MAX_CANVAS),
      selection: null,
    })),

  setDocName: (docName) => set({ docName }),
  setTool: (tool) => set({ tool }),
  setBrushSize: (brushSize) => set({ brushSize: clamp(brushSize, MIN_BRUSH, MAX_BRUSH) }),
  setSelection: (selection) => {
    // A fresh rect selection invalidates any painted brush mask.
    if (selection?.kind === 'rect') {
      const s = get()
      clearMaskCanvas(s.canvasWidth, s.canvasHeight)
    }
    set({ selection })
  },
  clearSelection: () => {
    const s = get()
    clearMaskCanvas(s.canvasWidth, s.canvasHeight)
    set({ selection: null })
  },

  setZoomPan: (zoom, panX, panY) =>
    set({ zoom: clamp(zoom, 0.02, 8), panX, panY }),

  setPan: (panX, panY) => set({ panX, panY }),

  setZoom: (zoom) =>
    set((s) => {
      const nz = clamp(zoom, 0.02, 8)
      const cx = (s.viewport.width / 2 - s.panX) / s.zoom
      const cy = (s.viewport.height / 2 - s.panY) / s.zoom
      return { zoom: nz, panX: s.viewport.width / 2 - cx * nz, panY: s.viewport.height / 2 - cy * nz }
    }),

  zoomIn: () => {
    const s = get()
    s.setZoom(s.zoom * 1.2)
  },
  zoomOut: () => {
    const s = get()
    s.setZoom(s.zoom / 1.2)
  },

  fitToScreen: () =>
    set((s) => {
      const vw = s.viewport.width
      const vh = s.viewport.height
      if (vw < 60 || vh < 60) return {}
      const scale = Math.max(
        0.02,
        Math.min((vw - 96) / s.canvasWidth, (vh - 96) / s.canvasHeight, 1)
      )
      return { zoom: scale, panX: (vw - s.canvasWidth * scale) / 2, panY: (vh - s.canvasHeight * scale) / 2 }
    }),

  setViewport: (width, height) => set({ viewport: { width, height } }),
  setGenerating: (generating) => set({ generating }),
  setRefining: (refining) => set({ refining }),
  setExportOpen: (exportOpen) => set({ exportOpen }),
  setSizeDialogOpen: (sizeDialogOpen) => set({ sizeDialogOpen }),
  setWelcomeOpen: (welcomeOpen) => set({ welcomeOpen }),
  setTextEditingId: (textEditingId) => set({ textEditingId }),

  addLayer: (layer) => {
    set((s) => ({
      past: [...s.past.slice(-HISTORY_LIMIT), snap(s)],
      future: [],
      layers: [...s.layers, layer],
      activeLayerId: layer.id,
    }))
    return layer.id
  },

  updateLayer: (id, patch, history = true) =>
    set((s) => {
      const base = history
        ? { past: [...s.past.slice(-HISTORY_LIMIT), snap(s)], future: [] }
        : {}
      return {
        ...base,
        layers: s.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as LayerData) : l)),
      }
    }),

  removeLayer: (id) =>
    set((s) => {
      const layer = s.layers.find((l) => l.id === id)
      const base = layer
        ? { past: [...s.past.slice(-HISTORY_LIMIT), snap(s)], future: [] }
        : {}
      const layers = s.layers.filter((l) => l.id !== id)
      return {
        ...base,
        layers,
        activeLayerId: s.activeLayerId === id ? null : s.activeLayerId,
        textEditingId: s.textEditingId === id ? null : s.textEditingId,
      }
    }),

  duplicateLayer: (id) =>
    set((s) => {
      const layer = s.layers.find((l) => l.id === id)
      if (!layer) return {}
      const copy: LayerData = {
        ...layer,
        id: uid(),
        name: `${layer.name} copy`,
        x: layer.x + 24,
        y: layer.y + 24,
      }
      const idx = s.layers.findIndex((l) => l.id === id)
      const layers = [...s.layers]
      layers.splice(idx + 1, 0, copy)
      return {
        past: [...s.past.slice(-HISTORY_LIMIT), snap(s)],
        future: [],
        layers,
        activeLayerId: copy.id,
      }
    }),

  moveLayer: (id, direction) =>
    set((s) => {
      const idx = s.layers.findIndex((l) => l.id === id)
      const target = idx + direction
      if (idx < 0 || target < 0 || target >= s.layers.length) return {}
      const layers = [...s.layers]
      const [item] = layers.splice(idx, 1)
      layers.splice(target, 0, item)
      return { past: [...s.past.slice(-HISTORY_LIMIT), snap(s)], future: [], layers }
    }),

  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  toggleVisible: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    })),
  toggleLock: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
    })),

  commit: () =>
    set((s) => ({
      past: [...s.past.slice(-HISTORY_LIMIT), snap(s)],
      future: [],
    })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return {}
      const prev = s.past[s.past.length - 1]
      return {
        ...prev,
        past: s.past.slice(0, -1),
        future: [...s.future, snap(s)],
        selection: null,
      }
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return {}
      const next = s.future[s.future.length - 1]
      return {
        ...next,
        future: s.future.slice(0, -1),
        past: [...s.past, snap(s)],
        selection: null,
      }
    }),
}))

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

export function clampRectToCanvas(rect: Rect, canvasWidth: number, canvasHeight: number): Rect {
  const x = clamp(rect.x, 0, canvasWidth)
  const y = clamp(rect.y, 0, canvasHeight)
  const x2 = clamp(rect.x + rect.width, 0, canvasWidth)
  const y2 = clamp(rect.y + rect.height, 0, canvasHeight)
  return { x, y, width: Math.max(0, x2 - x), height: Math.max(0, y2 - y) }
}
