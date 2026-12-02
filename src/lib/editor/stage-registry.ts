'use client'

import type Konva from 'konva'

/**
 * Global registry so panels (e.g. Export) can reach the Konva stage
 * without prop drilling through the whole tree.
 */

let stageRef: Konva.Stage | null = null

export function setStage(stage: Konva.Stage | null): void {
  stageRef = stage
}

export function getStage(): Konva.Stage | null {
  return stageRef
}
