<div align="center">

<img src="public/icon-512.png" width="96" alt="Approximate logo" />

# Approximate

**The AI-native image editor for brand builders.**

Generate visuals in any size, then refine *any region* with words - Photoshop-style layers
meet generative AI, without the chat detours.

[![Release](https://img.shields.io/github/v/release/thebluedogcorp/Approximate?color=f59e0b&label=release)](https://github.com/thebluedogcorp/Approximate/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-f59e0b.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux-lightgrey)](#download)
[![Built with](https://img.shields.io/badge/Next.js%2016%20%2B%20Electron-%20Konva-black)](#tech-stack)

</div>

---

<img src="docs/screenshot.png" alt="Approximate editor - a golden phoenix generated with AI, its head region refined with a flame crown while everything outside the selection stays untouched" width="100%" />

> In this shot: a phoenix was generated with one prompt, then only the head region was
> re-drawn with a second prompt ("crown the phoenix with radiant flames...") - everything
> outside the selection stayed pixel-identical.

## Why Approximate

Every AI design tool today is a chat box. You describe an image, get a result, then have to
*describe the whole image again* to fix one part. Approximate flips that: it gives you a real
canvas with layers, selections and masks - and attaches the AI to them.

| Traditional AI chat workflow | Approximate |
| --- | --- |
| "regenerate the whole image but only change the logo" | Marquee-select the logo, type what to change |
| Hoping the 7th regeneration keeps the rest | Outside pixels are never touched - guaranteed by feathered mask compositing |
| Copy-pasting results between tools | Generate, refine, arrange and export in one window |
| Fixed output sizes | Any artboard size - logo, story, poster, banner, custom |

## Features

- **AI Generate** - text-to-image on any artboard: 512px logos, 1080x1920 stories, 1500x500
  banners, or fully custom dimensions. Style presets (flat vector, 3D render, watercolor,
  photoreal, ...) compose into your prompt.
- **Region Refine** - the core feature. Draw a rectangle or paint a brush mask, describe the
  change, and Approximate sends only that region (with context padding) to the AI, then blends
  the result back with a feathered mask. Edits are surgical.
- **Brush masks** - paint exactly the pixels you want the AI to touch; right-drag erases.
- **Layers** - reorder, duplicate, lock, hide, opacity and blend modes (multiply, screen,
  overlay, soft light), rename by double-click, draggable/rotatable transformer handles.
- **Text layers** - headline type with font, weight, size and color controls.
- **Non-destructive workflow** - full undo/redo history, marching-ants selections, zoom and pan.
- **Export** - PNG (with transparency) or JPG at 1x-4x resolution.
- **Free engines** - generation works out of the box with no API key.

## How Region Refine works

```mermaid
flowchart LR
    A[Selection: rect or brush mask] --> B[Crop region + context padding]
    B --> C[AI image edit with your prompt]
    C --> D[Feathered mask composite]
    D --> E[Paste back - only inside the selection]
```

1. The selected region is cropped from the layer raster with generous padding so the model
   sees its surroundings.
2. The crop plus your prompt goes to an image-editing model.
3. The returned crop is blended back **only within a feathered version of your mask**, so
   everything outside the selection stays byte-for-byte identical.

## Download

Grab the latest installer from
[**Releases**](https://github.com/thebluedogcorp/Approximate/releases):

| File | Platform | Notes |
| --- | --- | --- |
| `Approximate-Setup-<version>-x64.exe` | Windows 10/11 | Standard installer |
| `Approximate-Portable-<version>.exe` | Windows 10/11 | Single-file portable build |
| `Approximate-<version>-x64.AppImage` | Linux | AppImage |

> Windows builds are not code-signed yet, so SmartScreen may show a warning -
> choose "More info" then "Run anyway". Signing is on the roadmap.

## Run from source

Requires [Node.js 20+](https://nodejs.org) and [Bun](https://bun.sh) (or npm/pnpm).

```bash
git clone https://github.com/thebluedogcorp/Approximate.git
cd Approximate
bun install

# web app in the browser
bun run dev:plain        # http://localhost:3000

# desktop shell (second terminal, while dev server runs)
bun run electron:dev
```

Build installers locally:

```bash
bun run build            # Next.js standalone bundle
bun run dist:win         # Windows NSIS + portable (best on Windows CI or via WSL)
bun run dist:linux       # Linux AppImage
```

Pushing a tag `v*` triggers the release workflow, which builds the Windows and Linux
artifacts with GitHub Actions and attaches them to the GitHub Release automatically.

## AI engines (and costs)

Approximate ships with a provider chain - it tries each engine in order and falls back
automatically, so the free path keeps working everywhere:

| Capability | Engine | Key needed | Cost |
| --- | --- | --- | --- |
| Generate | Built-in engine (managed runtime) | none (when provisioned) | free |
| Generate | [Pollinations](https://pollinations.ai) (Flux) | none | free |
| Refine | Built-in engine (managed runtime) | none (when provisioned) | free |
| Refine | Pollinations Kontext | none | free (best-effort) |
| Refine | Google **Gemini** image models | free key | free tier |

No account is required to start. For reliable region refining on your own machine you can
optionally paste a [free Google AI Studio API key](https://aifree.dev) into
**Refine > AI engine settings** - the key stays on your device and is only sent to Google.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `V` | Move / select layer |
| `M` | Rectangle select (region refine) |
| `B` | Brush mask (paint the edit area) |
| `T` | Text tool |
| `H` / hold `Space` | Pan canvas |
| `G` | Jump to the generate prompt |
| `Ctrl/Cmd + Z` / `Shift + Z` | Undo / redo |
| `Ctrl/Cmd + D` | Duplicate layer |
| `Ctrl/Cmd + E` | Export |
| `Delete` | Remove active layer |
| `0` / `+` / `-` | Fit to screen / zoom in / zoom out |
| `Esc` | Clear selection |

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, standalone output) + TypeScript
- [Konva](https://konvajs.org) / react-konva canvas engine
- [Electron](https://electronjs.org) desktop shell (embeds the Next.js standalone server)
- [Zustand](https://zustand.docs.pmnd.rs) state, [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS 4
- [electron-builder](https://electron.build) packaging + GitHub Actions release pipeline

## Project layout

```
src/app/                 # Next.js app router (editor page + AI API routes)
src/app/api/ai/          # /api/ai/generate and /api/ai/refine provider chain
src/components/editor/   # Editor shell, Konva stage, panels, dialogs
src/lib/editor/          # Zustand store, canvas pipeline, shortcuts
src/lib/ai/              # Size mapping and provider helpers
electron/                # Electron main + preload (boots standalone server)
.github/workflows/       # CI and tag-triggered release builds
```

## Contributing

Issues and pull requests are welcome. Keep the UI clean - that is the product.

## Troubleshooting (desktop app)

**"Approximate failed to start - The embedded Next.js server did not start in time"**

The desktop app boots an embedded Next.js server on `127.0.0.1`. If it cannot come up,
the error dialog now shows the *actual* server output instead of a bare timeout. Fixed
in v1.0.1: earlier installers (v1.0.0) shipped the server bundle without its
`node_modules` runtime - electron-builder silently drops a top-level `node_modules`
folder from bundled resources, so the embedded server crashed instantly. Please
upgrade to the latest release.

If it still happens on a fresh version:

1. **First launch is slow on some machines.** Antivirus (Defender, Kaspersky, ...)
   scans the ~10k files shipped with the app on first run. The startup window is
   90 seconds - wait it out once, subsequent launches are fast.
2. **Check the log.** The embedded server writes everything to
   `%APPDATA%\Approximate\server.log` (Windows) or
   `~/.config/Approximate/server.log` (Linux).
3. **Corporate firewalls** that block loopback HTTP can prevent the editor window
   from connecting to the embedded server. Ask IT to allow `Approximate.exe` on
   `127.0.0.1`.

**Windows SmartScreen** - the installers are unsigned (no code-signing certificate
budget for a free project). Click "More info" > "Run anyway" to install.

## License

[MIT](LICENSE) - Approximate Contributors
