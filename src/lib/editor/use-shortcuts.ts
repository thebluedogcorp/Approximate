'use client'

import { useEffect } from 'react'
import { useEditor } from './store'

/**
 * Global keyboard shortcuts (designer-friendly):
 * V move, M marquee, B brush, T text, H pan,
 * Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo, Ctrl/Cmd+E export,
 * Ctrl/Cmd+D duplicate, Delete removes layer, 0 fit, +/- zoom, Esc clears.
 */
export function useShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const s = useEditor.getState()
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()

      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) s.redo()
        else s.undo()
        return
      }
      if (mod && key === 'y') {
        e.preventDefault()
        s.redo()
        return
      }
      if (mod && key === 'e') {
        e.preventDefault()
        s.setExportOpen(true)
        return
      }
      if (mod && key === 'd' && s.activeLayerId) {
        e.preventDefault()
        s.duplicateLayer(s.activeLayerId)
        return
      }
      if (mod) return

      const dialogOpen = s.exportOpen || s.sizeDialogOpen || s.textEditingId !== null || s.welcomeOpen

      switch (key) {
        case 'v':
          s.setTool('move')
          break
        case 'm':
          s.setTool('marquee')
          break
        case 'b':
          s.setTool('brush')
          break
        case 't':
          s.setTool('text')
          break
        case 'h':
          s.setTool('pan')
          break
        case 'escape':
          if (!dialogOpen) s.clearSelection()
          break
        case 'delete':
        case 'backspace':
          if (!dialogOpen && s.activeLayerId) {
            e.preventDefault()
            s.removeLayer(s.activeLayerId)
          }
          break
        case '0':
          if (!dialogOpen) s.fitToScreen()
          break
        case '=':
        case '+':
          s.zoomIn()
          break
        case '-':
          s.zoomOut()
          break
        case 'g':
          if (!dialogOpen) {
            e.preventDefault()
            s.setTool('move')
            document.getElementById('generate-prompt')?.focus()
          }
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
