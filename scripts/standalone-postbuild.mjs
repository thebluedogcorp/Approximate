import { cpSync, existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Copies static assets into the Next.js standalone output so the Electron
 * build can ship a fully self-contained server. Cross-platform (no cp -r).
 */

const root = process.cwd()
const standalone = join(root, '.next', 'standalone')

if (!existsSync(standalone)) {
  console.error('standalone output missing - run `next build` first')
  process.exit(1)
}

cpSync(join(root, '.next', 'static'), join(standalone, '.next', 'static'), { recursive: true })
if (existsSync(join(root, 'public'))) {
  cpSync(join(root, 'public'), join(standalone, 'public'), { recursive: true })
}

console.log('standalone bundle ready:', standalone)
