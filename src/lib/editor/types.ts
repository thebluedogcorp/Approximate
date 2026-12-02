export type ToolId = 'move' | 'marquee' | 'brush' | 'text' | 'pan'

export type LayerType = 'image' | 'text'

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'soft-light'

export interface LayerBase {
  id: string
  name: string
  type: LayerType
  /** Position of the layer on the canvas (top-left of its bounding box). */
  x: number
  y: number
  /** Display size on the canvas (may differ from the natural raster size). */
  width: number
  height: number
  rotation: number
  opacity: number
  visible: boolean
  locked: boolean
  blend: BlendMode
}

export interface ImageLayerData extends LayerBase {
  type: 'image'
  /** Data URL of the layer raster. */
  src: string
  naturalWidth: number
  naturalHeight: number
}

export interface TextLayerData extends LayerBase {
  type: 'text'
  text: string
  fontSize: number
  fontFamily: string
  fontWeight: number
  fill: string
}

export type LayerData = ImageLayerData | TextLayerData

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export type SelectionInfo = { kind: 'rect'; rect: Rect } | { kind: 'mask' } | null

export function isImageLayer(layer: LayerData | null | undefined): layer is ImageLayerData {
  return !!layer && layer.type === 'image'
}
