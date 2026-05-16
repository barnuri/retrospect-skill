import { createContext, useContext, useState, type ReactNode } from 'react'

export type PathMode = 'short' | 'full'

const STORAGE_KEY = 'retrospect-path-mode'

interface PathModeCtx {
  mode: PathMode
  toggle: () => void
  fmt: (fullPath: string) => string
  tip: (fullPath: string) => string
}

const Ctx = createContext<PathModeCtx | null>(null)

export function PathModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PathMode>(
    () => (localStorage.getItem(STORAGE_KEY) as PathMode) ?? 'short'
  )

  function toggle() {
    setMode(prev => {
      const next: PathMode = prev === 'short' ? 'full' : 'short'
      localStorage.setItem(STORAGE_KEY, next)
      return next
    })
  }

  function basename(p: string) {
    return p.replace(/\/$/, '').split('/').pop() ?? p
  }

  function fmt(fullPath: string) {
    return mode === 'full' ? fullPath : basename(fullPath)
  }

  function tip(fullPath: string) {
    return mode === 'full' ? basename(fullPath) : fullPath
  }

  return <Ctx.Provider value={{ mode, toggle, fmt, tip }}>{children}</Ctx.Provider>
}

export function usePathMode() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePathMode must be used inside PathModeProvider')
  return ctx
}

// Heuristic: looks like a path if it's absolute, contains separators, or has a file extension
export function looksLikePath(s: string): boolean {
  if (!s) return false
  if (/^\//.test(s)) return true           // absolute: /Users/...
  if (/[/\\]/.test(s)) return true         // relative with dirs: skills/x/SKILL.md
  if (/\.\w{1,6}$/.test(s)) return true    // bare filename with extension: CLAUDE.md
  return false
}
