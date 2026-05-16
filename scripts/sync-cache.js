#!/usr/bin/env node
import { existsSync, cpSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const cacheUi = join(homedir(), '.claude/plugins/cache/retrospect-plugin/retrospect/1.0.0/dist/ui')

if (!existsSync(cacheUi)) {
  console.log('Plugin cache not found — skipping sync')
  process.exit(0)
}

cpSync('dist/ui/server.js', join(cacheUi, 'server.js'))
cpSync('dist/ui/public', join(cacheUi, 'public'), { recursive: true })
console.log('Plugin cache synced →', cacheUi)
