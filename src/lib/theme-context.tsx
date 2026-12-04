import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { palettes, paletteIds } from './palettes'
import type { PaletteId, ThemeMode } from './palettes'

type ThemeContextValue = {
  theme: PaletteId
  mode: ThemeMode
  effectiveMode: 'light' | 'dark'
  setTheme: (theme: PaletteId, origin?: { x: number; y: number }) => void
  setMode: (mode: ThemeMode) => void
  previewTheme: (theme: PaletteId | null) => void
  shuffle: (origin?: { x: number; y: number }) => void
  reset: (origin?: { x: number; y: number }) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const themeKey = 'stdio.theme'
const modeKey = 'stdio.mode'

function validTheme(value: string | null): value is PaletteId {
  return value !== null && Object.prototype.hasOwnProperty.call(palettes, value)
}

function readTheme(): PaletteId {
  try {
    const saved = localStorage.getItem(themeKey)
    if (validTheme(saved)) return saved
  } catch { /* Continue with the pre-paint preference. */ }
  const attr = document.documentElement.dataset.theme
  return validTheme(attr ?? null) ? attr as PaletteId : 'forest'
}

function readMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(modeKey)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    const legacy = localStorage.getItem('stdio-theme')
    if (legacy === 'light' || legacy === 'dark') return legacy
  } catch { /* Continue with the pre-paint preference. */ }
  return 'system'
}

function revealAt(origin?: { x: number; y: number }) {
  if (origin) {
    document.documentElement.style.setProperty('--palette-origin-x', `${origin.x}px`)
    document.documentElement.style.setProperty('--palette-origin-y', `${origin.y}px`)
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeValue] = useState<PaletteId>(readTheme)
  const [mode, setModeValue] = useState<ThemeMode>(readMode)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const effectiveMode = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.mode = effectiveMode
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', palettes[theme][effectiveMode].paper)
    try {
      localStorage.setItem(themeKey, theme)
      localStorage.setItem(modeKey, mode)
    } catch { /* Preferences still work until this tab closes. */ }
  }, [theme, mode, effectiveMode])

  const updateTheme = useCallback((next: PaletteId, origin?: { x: number; y: number }) => {
    revealAt(origin)
    const apply = () => {
      setThemeValue(next)
      document.documentElement.dataset.theme = next
    }
    const transitionDoc = document as Document & { startViewTransition?: (callback: () => void) => { finished: Promise<void> } }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reducedMotion && typeof transitionDoc.startViewTransition === 'function') {
      try { transitionDoc.startViewTransition(apply) } catch { apply() }
    } else apply()
  }, [])

  const setMode = useCallback((next: ThemeMode) => {
    setModeValue(next)
    const resolved = next === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : next
    document.documentElement.dataset.mode = resolved
  }, [])

  const previewTheme = useCallback((next: PaletteId | null) => {
    document.documentElement.dataset.theme = next ?? theme
  }, [theme])

  const shuffle = useCallback((origin?: { x: number; y: number }) => {
    const nextTheme = paletteIds[Math.floor(Math.random() * paletteIds.length)]
    const modes: ThemeMode[] = ['light', 'dark', 'system']
    const nextMode = modes[Math.floor(Math.random() * modes.length)]
    updateTheme(nextTheme, origin)
    setMode(nextMode)
  }, [setMode, updateTheme])

  const reset = useCallback((origin?: { x: number; y: number }) => {
    updateTheme('forest', origin)
    setMode('system')
  }, [setMode, updateTheme])

  const value = useMemo(() => ({ theme, mode, effectiveMode, setTheme: updateTheme, setMode, previewTheme, shuffle, reset }), [theme, mode, effectiveMode, updateTheme, setMode, previewTheme, shuffle, reset])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used inside ThemeProvider')
  return value
}
