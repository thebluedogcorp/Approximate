export interface SizePreset {
  id: string
  name: string
  w: number
  h: number
}

export const SIZE_PRESETS: SizePreset[] = [
  { id: 'logo', name: 'Logo', w: 512, h: 512 },
  { id: 'ig-post', name: 'Instagram Post', w: 1080, h: 1080 },
  { id: 'ig-story', name: 'Story', w: 1080, h: 1920 },
  { id: 'poster', name: 'Poster', w: 1080, h: 1350 },
  { id: 'banner', name: 'Brand Banner', w: 1500, h: 500 },
  { id: 'yt-thumb', name: 'YouTube Thumbnail', w: 1280, h: 720 },
  { id: 'card', name: 'Business Card', w: 1050, h: 600 },
  { id: 'li-cover', name: 'LinkedIn Cover', w: 1584, h: 396 },
]

export interface StyleOption {
  id: string
  label: string
  suffix: string
}

export const STYLE_OPTIONS: StyleOption[] = [
  { id: 'none', label: 'None', suffix: '' },
  { id: 'flat', label: 'Flat vector', suffix: 'flat vector illustration, clean geometric shapes, minimal style' },
  { id: 'line', label: 'Line art', suffix: 'minimal line art, thin elegant strokes, single weight' },
  { id: 'render3d', label: '3D render', suffix: 'polished 3D render, soft studio lighting, subtle reflections' },
  { id: 'photo', label: 'Photoreal', suffix: 'photorealistic, professional photography, high detail' },
  { id: 'water', label: 'Watercolor', suffix: 'watercolor painting, soft washes, paper texture' },
  { id: 'retro', label: 'Retro print', suffix: 'retro screen-print poster, limited palette, grainy texture' },
  { id: 'neon', label: 'Neon glow', suffix: 'neon glow on dark background, vivid light accents' },
]

export const REFINE_CHIPS: string[] = [
  'Clean up artifacts and noise',
  'Enhance details and sharpness',
  'Remove this from the image',
  'Recolor to warm gold tones',
  'Add subtle studio lighting',
  'Make this area look 3D',
]

export const GENERATE_IDEAS: string[] = [
  'Minimal geometric falcon logo mark, flat vector, amber on charcoal',
  'Bold condensed wordmark poster reading NOVA, retro print texture',
  'Abstract gradient brand pattern, soft waves, warm tones',
  'App icon of a paper plane, rounded square, flat vector',
  'Studio product shot of a matte black perfume bottle, warm rim light',
]

export const FONT_OPTIONS = [
  { id: 'sans', label: 'Sans', stack: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
  { id: 'serif', label: 'Serif', stack: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', label: 'Mono', stack: 'ui-monospace, Menlo, Consolas, "Courier New", monospace' },
]

export const TEXT_COLORS = ['#fafafa', '#18181b', '#f59e0b', '#ea580c', '#10b981', '#e879f9']

export const BLEND_OPTIONS: { id: string; label: string }[] = [
  { id: 'source-over', label: 'Normal' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'screen', label: 'Screen' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'soft-light', label: 'Soft light' },
]

export const MIN_CANVAS = 64
export const MAX_CANVAS = 4096
export const MIN_BRUSH = 8
export const MAX_BRUSH = 240
