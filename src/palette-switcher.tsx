import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Check, Dices, Monitor, Moon, Sun } from 'lucide-react'
import { palettes, paletteIds } from './lib/palettes'
import type { PaletteId, ThemeMode } from './lib/palettes'
import { useTheme } from './lib/theme-context'
import './palette-switcher.css'

const modes: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'Auto', Icon: Monitor },
]

function paletteOrigin(button: HTMLButtonElement | null) {
  const rect = button?.getBoundingClientRect()
  return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined
}

export function PaletteSwitcher() {
  const { theme, mode, effectiveMode, setTheme, setMode, previewTheme, shuffle, reset } = useTheme()
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [undoState, setUndoState] = useState<{ theme: PaletteId; mode: ThemeMode } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const toastTimer = useRef<number | undefined>(undefined)
  const currentTokens = palettes[theme][effectiveMode]
  const supportsHover = useRef(false)

  useEffect(() => {
    supportsHover.current = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  }, [])

  const announce = (message: string, duration = 2200) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => { setToast(''); setUndoState(null) }, duration)
  }

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    previewTheme(null)
    if (restoreFocus) triggerRef.current?.focus()
  }, [previewTheme])

  useEffect(() => {
    const onShortcut = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const editing = target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')
      if (!editing && event.key.toLowerCase() === 'p' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        if (open) close(true)
        else setOpen(true)
      }
      if (open && event.key === 'Escape') {
        event.preventDefault()
        close(true)
      }
      if (open && event.key === 'Tab' && panelRef.current) {
        const focusable = [...panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"])')]
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onShortcut)
    return () => document.removeEventListener('keydown', onShortcut)
  }, [open, close])

  useEffect(() => {
    if (!open) return
    optionRefs.current[paletteIds.indexOf(theme)]?.focus()
    const onOutside = (event: PointerEvent) => {
      if (!panelRef.current?.contains(event.target as Node) && !triggerRef.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('pointerdown', onOutside)
    return () => document.removeEventListener('pointerdown', onOutside)
  }, [open])

  useEffect(() => () => {
    window.clearTimeout(toastTimer.current)
    previewTheme(null)
  }, [previewTheme])

  const origin = () => paletteOrigin(triggerRef.current)
  const choose = (id: PaletteId) => {
    previewTheme(null)
    setUndoState({ theme, mode })
    setTheme(id, origin())
    announce(`Palette: ${palettes[id].name}`, 4000)
    setOpen(false)
    triggerRef.current?.focus()
  }

  const undoPalette = () => {
    if (!undoState) return
    previewTheme(null)
    setTheme(undoState.theme, origin())
    setMode(undoState.mode)
    setUndoState(null)
    announce('Palette restored')
  }

  const changeByArrow = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(event.key)) return
    const current = optionRefs.current.indexOf(document.activeElement as HTMLButtonElement)
    if (current < 0) return
    event.preventDefault()
    const direction = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
    optionRefs.current[(current + direction + paletteIds.length) % paletteIds.length]?.focus()
  }

  const changeMode = (next: ThemeMode) => {
    setMode(next)
    announce(`Mode: ${next === 'system' ? 'Auto' : next}`)
  }

  const runShuffle = () => {
    previewTheme(null)
    shuffle(origin())
    setOpen(false)
    announce('Palette and mode shuffled')
    triggerRef.current?.focus()
  }

  const runReset = () => {
    previewTheme(null)
    reset(origin())
    setOpen(false)
    announce('Palette reset to Forest Ink · Auto')
    triggerRef.current?.focus()
  }

  return <div className="palette-switcher">
    <button ref={triggerRef} className="palette-trigger" type="button" aria-label="Palette (P)" title="Palette (P)" aria-haspopup="dialog" aria-expanded={open} aria-controls="palette-popover" onClick={() => open ? close(true) : setOpen(true)}>
      <span className="palette-trigger-swatch" aria-hidden="true">
        {[currentTokens.brand, currentTokens.highlight, currentTokens.wash, currentTokens.ink].map((color, index) => <i key={index} style={{ backgroundColor: color }}/>) }
      </span>
    </button>
    {open && <>
      <button className="palette-backdrop" aria-label="Close palette switcher" tabIndex={-1} onClick={() => close(true)}/>
      <div ref={panelRef} id="palette-popover" className="palette-popover" role="dialog" aria-modal="true" aria-label="Choose a color palette" onKeyDown={changeByArrow}>
        <div className="palette-popover-heading">
          <span className="palette-eyebrow">/ PALETTE</span>
          <div className="palette-mode-control" role="group" aria-label="Color mode">
            {modes.map(({ id, label, Icon }) => <button key={id} className={mode === id ? 'selected' : ''} type="button" aria-pressed={mode === id} aria-label={`${label} mode`} onClick={() => changeMode(id)}><Icon size={14}/><span>{label}</span></button>)}
          </div>
        </div>
        <div className="palette-list" role="listbox" aria-label="Palettes">
          {paletteIds.map((id, index) => {
            const entry = palettes[id]
            const colors = entry[effectiveMode]
            const selected = theme === id
            const chipColors = [colors.brand, colors.highlight, colors.wash, colors.ink]
            return <button
              key={id}
              ref={node => { optionRefs.current[index] = node }}
              type="button"
              role="option"
              aria-selected={selected}
              className={`palette-option${selected ? ' selected' : ''}`}
              onMouseEnter={() => supportsHover.current && previewTheme(id)}
              onMouseLeave={() => supportsHover.current && previewTheme(null)}
              onFocus={() => supportsHover.current && previewTheme(id)}
              onBlur={() => previewTheme(null)}
              onClick={() => choose(id)}
            >
              <span className="palette-fan" aria-hidden="true">{chipColors.map((color, chip) => <i key={chip} style={{ backgroundColor: color, '--chip-angle': `${[-8, -2, 4, 10][chip]}deg`, '--chip-x': `${chip * 7}px` } as CSSProperties}/>)}</span>
              <span className="palette-option-copy"><b>{entry.name}</b><small>{entry.label}</small></span>
              {selected && <span className="palette-check" aria-hidden="true"><Check size={13}/></span>}
            </button>
          })}
        </div>
        <div className="palette-footer"><button type="button" className="palette-shuffle" onClick={runShuffle}><Dices size={15}/> Shuffle</button><button type="button" className="palette-reset" onClick={runReset}>Reset</button></div>
      </div>
    </>}
    <div className={`palette-toast${undoState ? ' has-undo' : ''}`} role="status" aria-live="polite"><span>{toast}</span>{undoState && <button type="button" onClick={undoPalette}>Undo</button>}</div>
  </div>
}
