import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { BookOpen, FileText, MoreHorizontal, X } from 'lucide-react'

export function BottomTabBar({ view, setView, onMore, moreActive }: {
  view: 'questions' | 'notes'
  setView: (view: 'questions' | 'notes') => void
  onMore: () => void
  moreActive: boolean
}) {
  return <nav className="bottomnav" aria-label="Primary navigation">
    <button className={view === 'questions' ? 'mobile-active' : ''} onClick={() => setView('questions')} aria-current={view === 'questions' ? 'page' : undefined}><FileText size={24}/><span>Question Bank</span></button>
    <button className={view === 'notes' ? 'mobile-active' : ''} onClick={() => setView('notes')} aria-current={view === 'notes' ? 'page' : undefined}><BookOpen size={24}/><span>Study Notes</span></button>
    <button className={moreActive ? 'mobile-active' : ''} onClick={onMore} aria-expanded={moreActive} aria-haspopup="dialog"><MoreHorizontal size={24}/><span>More</span></button>
  </nav>
}

export function BottomSheet({ title, onClose, fullScreen = false, children, className = '' }: {
  title: string
  onClose: () => void
  fullScreen?: boolean
  children: ReactNode
  className?: string
}) {
  const [snap, setSnap] = useState(fullScreen ? 100 : 60)
  const [dragOffset, setDragOffset] = useState(0)
  const dragStart = useRef<number | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current() }
    }
    document.addEventListener('keydown', escape)
    const viewport = window.visualViewport
    const syncViewport = () => document.documentElement.style.setProperty('--visible-height', `${viewport?.height ?? window.innerHeight}px`)
    syncViewport()
    viewport?.addEventListener('resize', syncViewport)
    window.addEventListener('resize', syncViewport)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', escape)
      viewport?.removeEventListener('resize', syncViewport)
      window.removeEventListener('resize', syncViewport)
      document.documentElement.style.removeProperty('--visible-height')
    }
  }, [])

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStart.current = event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart.current !== null) setDragOffset(Math.max(0, event.clientY - dragStart.current))
  }
  const pointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return
    const delta = event.clientY - dragStart.current
    dragStart.current = null
    setDragOffset(0)
    if (delta > 100) onClose()
    else if (delta < -60) setSnap(100)
    else if (delta > 28) setSnap(60)
  }

  return <>
    <button className="mobile-sheet-backdrop" aria-label={`Close ${title}`} onClick={onClose}/>
    <section className={`mobile-sheet${fullScreen ? ' mobile-sheet-full' : ''}${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={title} data-snap={snap} style={{ '--sheet-drag': `${dragOffset}px` } as CSSProperties}>
      <div className="mobile-sheet-heading">
        <div className="mobile-sheet-grab" aria-hidden="true" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}/>
        <header><h2>{title}</h2><button type="button" className="mobile-sheet-close" onClick={onClose} aria-label={`Close ${title}`}><X size={20}/></button></header>
      </div>
      <div className="mobile-sheet-content">{children}</div>
    </section>
  </>
}
