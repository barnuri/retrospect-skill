#!/usr/bin/env bun
import { existsSync, cpSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const distServer = join('dist', 'ui', 'server.js')
const distPublic = join('dist', 'ui', 'public')
if (!existsSync(distServer) || !existsSync(distPublic)) {
  console.log('dist/ui not fully built — skipping sync (run bun run build first)')
  process.exit(0)
}

const cacheUi = join(homedir(), '.claude/plugins/cache/retrospect-plugin/retrospect/1.0.0/dist/ui')

if (!existsSync(cacheUi)) {
  console.log('Plugin cache not found — skipping sync')
  process.exit(0)
}

cpSync('dist/ui/server.js', join(cacheUi, 'server.js'))
cpSync('dist/ui/public', join(cacheUi, 'public'), { recursive: true })
console.log('Plugin cache synced →', cacheUi)
