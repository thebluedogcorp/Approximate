'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Image as KImage,
  Layer,
  Rect as KRect,
  Stage,
  Text as KText,
  Transformer,
} from 'react-konva'
import Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { uid, useEditor } from '@/lib/editor/store'
import { useKonvaImage } from '@/lib/editor/use-konva-image'
import { getMaskCanvas, registerMaskCanvas } from '@/lib/editor/mask-store'
import { setStage } from '@/lib/editor/stage-registry'
import { nextLayerName, normRect } from '@/lib/editor/canvas-utils'
import { FONT_OPTIONS } from '@/lib/editor/constants'
import type { ImageLayerData, Rect, TextLayerData } from '@/lib/editor/types'

let checker: HTMLCanvasElement | null = null
function getCheckerPattern(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  if (checker) return checker
  const c = document.createElement('canvas')
  c.width = 20
  c.height = 20
  const ctx = c.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#141417'
  ctx.fillRect(0, 0, 20, 20)
  ctx.fillStyle = '#1a1a1e'
  ctx.fillRect(0, 0, 10, 10)
  ctx.fillRect(10, 10, 10, 10)
  checker = c
  return checker
}

interface NodeActions {
  tool: string
  onUpdate: (id: string, patch: Partial<ImageLayerData> & Partial<TextLayerData>) => void
  onCommit: () => void
  onSelect: (id: string) => void
  onEditText: (id: string) => void
}

function ImageNode({
  layer,
  actions,
}: {
  layer: ImageLayerData
  actions: NodeActions
}) {
  const img = useKonvaImage(layer.src)
  const draggable = actions.tool === 'move' && !layer.locked
  return (
    <KImage
      id={`node-${layer.id}`}
      name="layer-node"
      image={img}
      x={layer.x}
      y={layer.y}
      width={layer.width}
      height={layer.height}
      rotation={layer.rotation}
      opacity={layer.opacity}
      globalCompositeOperation={layer.blend}
      draggable={draggable}
      listening={actions.tool === 'move'}
      onMouseDown={() => actions.onSelect(layer.id)}
      onTap={() => actions.onSelect(layer.id)}
      onDragStart={() => actions.onCommit()}
      onDragEnd={(e) => actions.onUpdate(layer.id, { x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX() || 1
        const scaleY = node.scaleY() || 1
        node.scaleX(1)
        node.scaleY(1)
        actions.onUpdate(layer.id, {
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          width: Math.max(8, layer.width * scaleX),
          height: Math.max(8, layer.height * scaleY),
        })
      }}
    />
  )
}

function TextNode({
  layer,
  actions,
}: {
  layer: TextLayerData
  actions: NodeActions
}) {
  const draggable = actions.tool === 'move' && !layer.locked
  return (
    <KText
      id={`node-${layer.id}`}
      name="layer-node"
      text={layer.text}
      x={layer.x}
      y={layer.y}
      width={layer.width}
      fontSize={layer.fontSize}
      fontFamily={layer.fontFamily}
      fontStyle={String(layer.fontWeight)}
      fill={layer.fill}
      rotation={layer.rotation}
      opacity={layer.opacity}
      draggable={draggable}
      listening={actions.tool === 'move'}
      onMouseDown={() => actions.onSelect(layer.id)}
      onTap={() => actions.onSelect(layer.id)}
      onDblClick={() => actions.onEditText(layer.id)}
      onDblTap={() => actions.onEditText(layer.id)}
      onDragStart={() => actions.onCommit()}
      onDragEnd={(e) => actions.onUpdate(layer.id, { x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX() || 1
        const scaleY = node.scaleY() || 1
        node.scaleX(1)
        node.scaleY(1)
        actions.onUpdate(layer.id, {
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          fontSize: Math.max(8, Math.round(layer.fontSize * scaleY)),
          width: Math.max(20, layer.width * scaleX),
        })
      }}
    />
  )
}

export function CanvasStage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage | null>(null)
  const trRef = useRef<Konva.Transformer | null>(null)
  const antsLayerRef = useRef<Konva.Layer | null>(null)
  const antsRef = useRef<Konva.Rect | null>(null)
  const draftAntsRef = useRef<Konva.Rect | null>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<Rect | null>(null)
  const panState = useRef<{ sx: number; sy: number; px0: number; py0: number } | null>(null)
  const drawingRef = useRef<{ erase: boolean } | null>(null)
  const didFit = useRef(false)

  const [size, setSize] = useState({ width: 0, height: 0 })
  const [spaceDown, setSpaceDown] = useState(false)
  const [draft, setDraft] = useState<Rect | null>(null)

  const canvasWidth = useEditor((s) => s.canvasWidth)
  const canvasHeight = useEditor((s) => s.canvasHeight)
  const zoom = useEditor((s) => s.zoom)
  const panX = useEditor((s) => s.panX)
  const panY = useEditor((s) => s.panY)
  const layers = useEditor((s) => s.layers)
  const activeLayerId = useEditor((s) => s.activeLayerId)
  const tool = useEditor((s) => s.tool)
  const selection = useEditor((s) => s.selection)

  // ---- measurement ----
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      setSize({ width, height })
      useEditor.getState().setViewport(width, height)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!didFit.current && size.width > 60 && size.height > 60) {
      didFit.current = true
      useEditor.getState().fitToScreen()
    }
  }, [size])

  useEffect(() => {
    setStage(stageRef.current)
    return () => setStage(null)
  }, [])

  // The overlay canvas doubles as the brush mask storage.
  useEffect(() => {
    const el = overlayRef.current
    if (!el) return
    registerMaskCanvas(el)
    return () => registerMaskCanvas(null)
  }, [])

  // ---- space bar panning ----
  useEffect(() => {
    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping(e.target)) {
        e.preventDefault()
        setSpaceDown(true)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  // ---- marching ants ----
  useEffect(() => {
    const layer = antsLayerRef.current
    if (!layer) return
    let offset = 0
    const anim = new Konva.Animation(() => {
      offset = (offset + 0.35) % 20
      if (antsRef.current) antsRef.current.dashOffset(-offset)
      if (draftAntsRef.current) draftAntsRef.current.dashOffset(-offset)
    }, layer)
    anim.start()
    return () => anim.stop()
  }, [])

  // ---- transformer attach ----
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const active = layers.find((l) => l.id === activeLayerId)
    const node =
      activeLayerId && tool === 'move' && active && !active.locked && active.visible
        ? stage.findOne(`#node-${activeLayerId}`)
        : null
    tr.nodes(node ? [node as Konva.Node] : [])
    tr.getLayer()?.batchDraw()
  }, [activeLayerId, tool, layers, size, zoom])

  const pointerFromEvent = useCallback((evt: MouseEvent | WheelEvent): { x: number; y: number } | null => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return null
    const s = useEditor.getState()
    return {
      x: (evt.clientX - rect.left - s.panX) / s.zoom,
      y: (evt.clientY - rect.top - s.panY) / s.zoom,
    }
  }, [])

  const createText = useCallback((p: { x: number; y: number }) => {
    const s = useEditor.getState()
    const fontSize = Math.max(28, Math.round(s.canvasWidth * 0.06))
    const layer: TextLayerData = {
      id: uid(),
      type: 'text',
      name: nextLayerName(s.layers, 'Text'),
      text: 'Your headline',
      x: p.x,
      y: p.y,
      width: s.canvasWidth * 0.5,
      height: fontSize * 1.3,
      fontSize,
      fontFamily: FONT_OPTIONS[0].stack,
      fontWeight: 700,
      fill: '#fafafa',
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      blend: 'source-over',
    }
    s.addLayer(layer)
    s.setTool('move')
    s.setTextEditingId(layer.id)
  }, [])

  const handleStageMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    const evt = e.evt
    const s = useEditor.getState()
    if (evt.button === 1 || spaceDown || s.tool === 'pan') {
      evt.preventDefault()
      panState.current = { sx: evt.clientX, sy: evt.clientY, px0: s.panX, py0: s.panY }
      return
    }
    const target = e.target as Konva.Node
    const onArtboard = target?.name?.() === 'artboard' || target === stageRef.current
    const p = pointerFromEvent(evt)
    if (!p) return

    if (s.tool === 'marquee' && onArtboard) {
      draftRef.current = { x: p.x, y: p.y, width: 0, height: 0 }
      setDraft({ ...draftRef.current })
      return
    }
    if (s.tool === 'text' && onArtboard) {
      createText(p)
      return
    }
    if (s.tool === 'move' && onArtboard) {
      s.setActiveLayer(null)
    }
  }

  const handleStageMouseMove = (e: KonvaEventObject<MouseEvent>) => {
    if (panState.current) {
      const s = useEditor.getState()
      s.setPan(
        panState.current.px0 + (e.evt.clientX - panState.current.sx),
        panState.current.py0 + (e.evt.clientY - panState.current.sy)
      )
      return
    }
    if (draftRef.current) {
      const p = pointerFromEvent(e.evt)
      if (!p) return
      const from = draftRef.current
      draftRef.current = { x: from.x, y: from.y, width: p.x - from.x, height: p.y - from.y }
      setDraft({ ...draftRef.current })
    }
  }

  const handleStageMouseUp = () => {
    panState.current = null
    if (draftRef.current) {
      const d = draftRef.current
      draftRef.current = null
      const norm = normRect(d.x, d.y, d.x + d.width, d.y + d.height)
      if (norm.width >= 6 && norm.height >= 6) {
        useEditor.getState().setSelection({ kind: 'rect', rect: norm })
      } else {
        useEditor.getState().setSelection(null)
      }
      setDraft(null)
    }
  }

  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    const pointer = stage.getPointerPosition()
    if (!pointer) return
    const s = useEditor.getState()
    const dir = e.evt.deltaY > 0 ? 1 / 1.08 : 1.08
    const nz = Math.min(8, Math.max(0.02, s.zoom * dir))
    const nx = pointer.x - ((pointer.x - s.panX) * nz) / s.zoom
    const ny = pointer.y - ((pointer.y - s.panY) * nz) / s.zoom
    s.setZoomPan(nz, nx, ny)
  }

  // ---- brush mask painting ----
  const paintAt = useCallback((clientX: number, clientY: number, erase: boolean) => {
    const canvas = overlayRef.current
    const rect = canvas?.getBoundingClientRect()
    if (!canvas || !rect) return
    const s = useEditor.getState()
    const x = (clientX - rect.left) / s.zoom
    const y = (clientY - rect.top) / s.zoom
    const ctx = getMaskCanvas(s.canvasWidth, s.canvasHeight).getContext('2d')
    if (!ctx) return
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(x, y, s.brushSize / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
  }, [])

  const updateCursor = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect()
    const cursor = cursorRef.current
    if (!rect || !cursor) return
    const s = useEditor.getState()
    const d = s.brushSize * s.zoom
    cursor.style.width = `${d}px`
    cursor.style.height = `${d}px`
    cursor.style.transform = `translate(${clientX - rect.left - d / 2}px, ${clientY - rect.top - d / 2}px)`
    cursor.style.opacity = '1'
  }, [])

  const actions: NodeActions = {
    tool,
    onUpdate: (id, patch) => useEditor.getState().updateLayer(id, patch, false),
    onCommit: () => useEditor.getState().commit(),
    onSelect: (id) => useEditor.getState().setActiveLayer(id),
    onEditText: (id) => useEditor.getState().setTextEditingId(id),
  }

  const cursorClass =
    tool === 'marquee'
      ? 'cursor-crosshair'
      : tool === 'pan' || spaceDown
        ? 'cursor-grab'
        : tool === 'text'
          ? 'cursor-text'
          : 'cursor-default'

  const draftNorm = draft ? normRect(draft.x, draft.y, draft.x + draft.width, draft.y + draft.height) : null

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-[#0b0b0e] ${cursorClass}`}
    >
      <Stage
        ref={stageRef}
        width={Math.max(1, size.width)}
        height={Math.max(1, size.height)}
        scaleX={zoom}
        scaleY={zoom}
        x={panX}
        y={panY}
        onWheel={handleWheel}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onContextMenu={(e) => e.evt.preventDefault()}
      >
        <Layer listening={false}>
          <KRect
            name="artboard"
            x={0}
            y={0}
            width={canvasWidth}
            height={canvasHeight}
            fillPatternImage={getCheckerPattern() ?? undefined}
            stroke="#3f3f46"
            strokeWidth={1 / zoom}
            shadowColor="#000000"
            shadowBlur={36 / zoom}
            shadowOffsetY={10 / zoom}
            shadowOpacity={0.55}
            perfectDrawEnabled={false}
          />
        </Layer>
        <Layer>
          {layers
            .filter((l) => l.visible)
            .map((l) =>
              l.type === 'image' ? (
                <ImageNode key={l.id} layer={l} actions={actions} />
              ) : (
                <TextNode key={l.id} layer={l} actions={actions} />
              )
            )}
          <Transformer
            ref={trRef}
            rotateEnabled
            keepRatio={false}
            anchorSize={9}
            anchorCornerRadius={2}
            anchorStroke="#f59e0b"
            anchorFill="#18181b"
            borderStroke="#f59e0b"
            borderDash={[4, 4]}
            padding={2}
            boundBoxFunc={(oldBox, newBox) =>
              newBox.width < 8 || newBox.height < 8 ? oldBox : newBox
            }
          />
        </Layer>
        <Layer ref={antsLayerRef} listening={false}>
          {selection?.kind === 'rect' && (
            <KRect
              ref={antsRef}
              x={selection.rect.x}
              y={selection.rect.y}
              width={selection.rect.width}
              height={selection.rect.height}
              stroke="#f59e0b"
              strokeWidth={1.5 / zoom}
              dash={[6 / zoom, 4 / zoom]}
            />
          )}
          {draftNorm && draftNorm.width > 2 && draftNorm.height > 2 && (
            <KRect
              ref={draftAntsRef}
              x={draftNorm.x}
              y={draftNorm.y}
              width={draftNorm.width}
              height={draftNorm.height}
              stroke="#a1a1aa"
              strokeWidth={1.5 / zoom}
              dash={[6 / zoom, 4 / zoom]}
            />
          )}
        </Layer>
      </Stage>

      <canvas
        ref={overlayRef}
        width={canvasWidth}
        height={canvasHeight}
        className="absolute left-0 top-0"
        style={{
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '0 0',
          pointerEvents: tool === 'brush' ? 'auto' : 'none',
          opacity: tool === 'brush' ? 0.55 : 0.35,
          touchAction: 'none',
          zIndex: 20,
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.button !== 2) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drawingRef.current = { erase: e.button === 2 }
          // Painting the brush mask establishes the active "mask" selection.
          if (useEditor.getState().selection?.kind !== 'mask') {
            useEditor.getState().setSelection({ kind: 'mask' })
          }
          paintAt(e.clientX, e.clientY, drawingRef.current.erase)
        }}
        onPointerMove={(e) => {
          updateCursor(e.clientX, e.clientY)
          if (drawingRef.current) paintAt(e.clientX, e.clientY, drawingRef.current.erase)
        }}
        onPointerUp={() => {
          drawingRef.current = null
        }}
        onPointerLeave={() => {
          drawingRef.current = null
          if (cursorRef.current) cursorRef.current.style.opacity = '0'
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      <div
        ref={cursorRef}
        className="pointer-events-none absolute left-0 top-0 rounded-full border-2 border-white/80 bg-amber-500/20"
        style={{ opacity: 0, zIndex: 30 }}
      />

      {layers.length === 0 && size.width > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ zIndex: 10 }}>
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/80 px-6 py-4 text-center backdrop-blur">
            <p className="text-sm font-medium text-zinc-300">Your artboard is empty</p>
            <p className="mt-1 text-xs text-zinc-500">
              Open the Generate panel and press G to create your first visual.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
