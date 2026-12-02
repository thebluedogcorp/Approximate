import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Stages the Next.js standalone server for electron-builder packaging.
 *
 * WHY the extra nesting (server/):
 *   electron-builder unconditionally excludes a top-level `node_modules`
 *   directory from every copy it performs (see app-builder-lib
 *   src/util/filter.ts -> createFilter: "filter the root node_modules").
 *   The Next.js standalone output REQUIRES its own node_modules folder to
 *   boot. If we ship the standalone directory directly (node_modules at the
 *   copy root), electron-builder silently drops it and the embedded server
 *   dies instantly with MODULE_NOT_FOUND.
 *
 *   By staging the bundle as  build/app-bundle/server/...  the node_modules
 *   directory sits at `server/node_modules` relative to the copy root, which
 *   the filter does not exclude. Node resolves requires naturally because
 *   node_modules sits next to server.js.
 *
 * Staged layout (consumed by electron-builder.yml extraResources):
 *   build/app-bundle/
 *     server/
 *       server.js
 *       package.json
 *       node_modules/   <- copied from .next/standalone
 *       .next/          <- server build + static assets
 *       public/
 */

const root = process.cwd()
const standalone = join(root, '.next', 'standalone')
const staging = join(root, 'build', 'app-bundle')
const serverDir = join(staging, 'server')

if (!existsSync(standalone)) {
  console.error('standalone output missing - run `next build` first')
  process.exit(1)
}

// Start from a clean staging area so no stale files leak into installers.
rmSync(staging, { recursive: true, force: true })
mkdirSync(serverDir, { recursive: true })

// server.js + package.json + .next (server build) + node_modules (runtime deps)
cpSync(standalone, serverDir, { recursive: true })

// Static client assets are not part of the standalone output.
cpSync(join(root, '.next', 'static'), join(serverDir, '.next', 'static'), {
  recursive: true,
})

if (existsSync(join(root, 'public'))) {
  cpSync(join(root, 'public'), join(serverDir, 'public'), { recursive: true })
}

console.log('electron bundle staged:', serverDir)
