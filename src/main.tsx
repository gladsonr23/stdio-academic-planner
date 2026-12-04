import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, ChevronRight, FileText, History, Lightbulb, Menu, Monitor, Moon, PanelLeftClose, PanelLeftOpen, PencilLine, Search, Send, Sparkles, Sun, Target, X } from 'lucide-react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './coming-soon.css'
import { QuestionBanksV2, StudyNotesV2 } from './academic-collections'
import type { AcademicDocument, AcademicSubject } from './academic-collections'
import { StdioViewer } from './stdio-viewer'
import { StdioLogo } from './stdio-logo'
import { AdminPortal } from './admin-portal'
import './helper-theme.css'
import './themes.css'
import { PaletteSwitcher } from './palette-switcher'
import { ThemeProvider, useTheme } from './lib/theme-context'
import { BottomSheet, BottomTabBar } from './mobile-experience'

type View = 'questions' | 'notes'

function AppShell({ children, view, setView, drawer, setDrawer }: {
  children: React.ReactNode
  view: View
  setView: (view: View) => void
  drawer: boolean
  setDrawer: (open: boolean) => void
}) {
  const nav: [View, string][] = [['questions', 'Question Bank'], ['notes', 'Study Notes']]
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 1100px)').matches)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileContextTitle, setMobileContextTitle] = useState(view === 'questions' ? 'Question Bank' : 'Study Notes')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { mode, setMode } = useTheme()

  useEffect(() => {
    const breakpoint = window.matchMedia('(max-width: 1100px)')
    const syncSidebar = () => setCollapsed(breakpoint.matches)
    breakpoint.addEventListener('change', syncSidebar)
    return () => breakpoint.removeEventListener('change', syncSidebar)
  }, [])

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    const main = document.querySelector('.workspace-main')
    const syncTitle = () => {
      const nestedTitle = main?.querySelector<HTMLElement>('.stdio-viewer-heading h1, .resource-title h2, .collection-heading h2')?.innerText.trim()
      setMobileContextTitle(nestedTitle || (view === 'questions' ? 'Question Bank' : 'Study Notes'))
    }
    const observer = new MutationObserver(syncTitle)
    if (main) observer.observe(main, { childList: true, subtree: true, characterData: true })
    syncTitle()
    return () => observer.disconnect()
  }, [view])

  const searchResults = searchQuery.trim() ? Array.from(document.querySelectorAll<HTMLElement>('.curriculum-list > button, .resource-card, .semester-grid > button'))
    .filter(item => item.innerText.toLowerCase().includes(searchQuery.trim().toLowerCase())).slice(0, 8) : []
  const goToSearchResult = (item: HTMLElement) => {
    const action = item.matches('button') ? item : item.querySelector<HTMLElement>('button')
    action?.click()
    setSearchOpen(false)
    setSearchQuery('')
  }

  return <div className={`app-shell${collapsed ? ' sidebar-collapsed' : ''}${mobileMenuOpen ? ' mobile-menu-open' : ''}${drawer ? ' drawer-open' : ''}${moreOpen || searchOpen ? ' mobile-sheet-open' : ''}`}>
    <aside className="app-sidebar" aria-label="Main navigation">
      <div className="sidebar-brand"><StdioLogo className="brand-logo"/><div className="sidebar-product"><b>Academic Planner</b><small>Study workspace</small></div>
        <button className="sidebar-collapse" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <PanelLeftOpen size={17}/> : <PanelLeftClose size={17}/>}</button>
      </div>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav">{nav.map(([key, label]) => <button key={key} onClick={() => { setView(key); setMobileMenuOpen(false) }} className={view === key ? 'active' : ''} aria-current={view === key ? 'page' : undefined} aria-label={label} title={label}>
        {key === 'questions' ? <FileText size={18}/> : <BookOpen size={18}/>}<span>{label}</span>
      </button>)}</nav>
      <div className="sidebar-spacer"/>
      <div className="sidebar-bottom">
        <div className="sidebar-section-label">PREFERENCES</div>
        <div className="appearance-control" role="group" aria-label="Appearance">
          <button className={mode === 'light' ? 'selected' : ''} onClick={() => setMode('light')} aria-label="Use light theme" aria-pressed={mode === 'light'} title="Light"><Sun size={16}/></button>
          <button className={mode === 'dark' ? 'selected' : ''} onClick={() => setMode('dark')} aria-label="Use dark theme" aria-pressed={mode === 'dark'} title="Dark"><Moon size={16}/></button>
          <button className={mode === 'system' ? 'selected' : ''} onClick={() => setMode('system')} aria-label="Use system theme" aria-pressed={mode === 'system'} title="System"><Monitor size={16}/></button>
        </div>
        <div className="sidebar-profile"><span className="profile-avatar">G</span><span className="profile-copy"><b>Student workspace</b><small>Academic Planner</small></span><span className="profile-status" title="Workspace ready"/></div>
      </div>
    </aside>
    {mobileMenuOpen && <button className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation"/>}
    <div className="workspace-column">
      <header className="workspace-topbar">
        <button className="mobile-menu-button" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu size={19}/></button>
        <span className="mobile-wordmark" aria-hidden="true">stdio</span>
        <button className="mobile-back-button" onClick={() => { document.querySelector<HTMLButtonElement>('.stdio-viewer-back')?.click() ?? document.querySelector<HTMLButtonElement>('.page:not(.stdio-source-hidden) .collection-back:not(.semester-back)')?.click() ?? document.querySelector<HTMLButtonElement>('.page:not(.stdio-source-hidden) .semester-back')?.click() }} aria-label="Go back"><ArrowLeft size={19}/></button>
        <div className="workspace-breadcrumb"><span>Academic Planner</span><span className="breadcrumb-separator">/</span><b>{view === 'questions' ? 'Question Bank' : 'Study Notes'}</b></div>
        <span className="mobile-breadcrumb-title">{mobileContextTitle}</span>
        <button className="topbar-search" aria-label="Search materials" onClick={() => { if (window.matchMedia('(max-width: 1023px)').matches) setSearchOpen(true) }}><Search size={15}/><span>Search materials</span><kbd>⌘K</kbd></button>
        <PaletteSwitcher />
        <button className={`assistant-trigger${drawer ? ' is-active' : ''}`} onClick={() => setDrawer(!drawer)} aria-expanded={drawer} aria-controls="stdio-ai-drawer"><Sparkles size={16}/><span>Assistant</span><kbd>⌘J</kbd></button>
      </header>
      <main className="workspace-main">{children}</main>
      {drawer && <ToolDrawer close={() => setDrawer(false)} />}
      <div className="terminal-status" aria-label="Academic Planner sync status"><span><i/> synced</span><span>Academic Planner / {view === 'questions' ? 'Question Bank' : 'Study Notes'}</span><span>sem 3 · 5 subjects</span></div>
      <BottomTabBar view={view} setView={setView} onMore={() => setMoreOpen(true)} moreActive={moreOpen}/>
      {moreOpen && <BottomSheet title="More" onClose={() => setMoreOpen(false)} className="more-sheet">
        <div className="mobile-more-section"><span className="mobile-sheet-label">Appearance</span><div className="appearance-control" role="group" aria-label="Appearance">
          <button className={mode === 'light' ? 'selected' : ''} onClick={() => setMode('light')} aria-label="Use light theme" aria-pressed={mode === 'light'} title="Light"><Sun size={18}/><span>Light</span></button>
          <button className={mode === 'dark' ? 'selected' : ''} onClick={() => setMode('dark')} aria-label="Use dark theme" aria-pressed={mode === 'dark'} title="Dark"><Moon size={18}/><span>Dark</span></button>
          <button className={mode === 'system' ? 'selected' : ''} onClick={() => setMode('system')} aria-label="Use system theme" aria-pressed={mode === 'system'} title="System"><Monitor size={18}/><span>Auto</span></button>
        </div></div>
        <div className="mobile-more-section"><span className="mobile-sheet-label">Color palette</span><PaletteSwitcher /></div>
        <div className="mobile-workspace-card"><span className="profile-avatar">G</span><span><b>Student workspace</b><small>Academic Planner · Ready</small></span></div>
      </BottomSheet>}
      {searchOpen && <BottomSheet title="Search materials" onClose={() => { setSearchOpen(false); setSearchQuery('') }} fullScreen className="search-sheet">
        <label className="mobile-search-field"><Search size={20}/><input ref={searchInputRef} value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Search current materials" aria-label="Search current materials"/><button onClick={() => setSearchQuery('')} aria-label="Clear search"><X size={18}/></button></label>
        {!searchQuery.trim() ? <p className="mobile-search-hint">Search visible subjects, files, and semesters.</p> : searchResults.length ? <div className="mobile-search-results">{searchResults.map((item, index) => <button key={`${item.innerText}-${index}`} onClick={() => goToSearchResult(item)}><span>{item.innerText.trim().split('\n').filter(Boolean).slice(0, 2).join(' · ')}</span><ChevronRight size={18}/></button>)}</div> : <p className="mobile-search-hint">No current materials match “{searchQuery}”.</p>}
      </BottomSheet>}
    </div>
  </div>
}

function ToolDrawer({ close }: { close: () => void }) {
  const drawerRef = useRef<HTMLElement>(null)
  const closeRef = useRef(close)
  const dragStart = useRef<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [mobileSnap, setMobileSnap] = useState(60)
  const [dragOffset, setDragOffset] = useState(0)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const [contextItems, setContextItems] = useState([
    { id: 'subject', label: 'Operating Systems', Icon: BookOpen, active: true },
    { id: 'type', label: 'Question bank', Icon: FileText, active: false },
    { id: 'page', label: 'Page 2', Icon: FileText, active: false },
  ])
  closeRef.current = close
  useEffect(() => {
    const panel = drawerRef.current
    if (!panel) return
    panel.querySelector<HTMLButtonElement>('.assistant-close')?.focus()
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return }
      if (event.key !== 'Tab') return
      const controls = Array.from(panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'))
      if (!controls.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', handleKeydown)
    return () => {
      window.removeEventListener('keydown', handleKeydown)
      document.querySelector<HTMLButtonElement>('.assistant-trigger')?.focus()
    }
  }, [])
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const viewport = window.visualViewport
    const syncKeyboard = () => {
      const keyboardOpen = !!viewport && window.innerHeight - viewport.height > 120
      if (keyboardOpen) setMobileSnap(100)
      document.body.toggleAttribute('data-keyboard-open', keyboardOpen)
      document.documentElement.style.setProperty('--visible-height', `${viewport?.height ?? window.innerHeight}px`)
    }
    syncKeyboard()
    viewport?.addEventListener('resize', syncKeyboard)
    window.addEventListener('resize', syncKeyboard)
    return () => {
      document.body.style.overflow = previousOverflow
      document.body.removeAttribute('data-keyboard-open')
      document.documentElement.style.removeProperty('--visible-height')
      viewport?.removeEventListener('resize', syncKeyboard)
      window.removeEventListener('resize', syncKeyboard)
    }
  }, [])
  const dragDown = (event: React.PointerEvent<HTMLDivElement>) => { dragStart.current = event.clientY; setIsDragging(true); event.currentTarget.setPointerCapture(event.pointerId) }
  const dragMove = (event: React.PointerEvent<HTMLDivElement>) => { if (dragStart.current !== null) setDragOffset(Math.max(0, event.clientY - dragStart.current)) }
  const dragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return
    const delta = event.clientY - dragStart.current
    dragStart.current = null
    setIsDragging(false)
    setDragOffset(0)
    if (delta > 100) closeRef.current()
    else if (delta < -60) setMobileSnap(100)
    else if (delta > 28) setMobileSnap(60)
  }
  const prompts = [
    { label: 'Explain this question', Icon: Lightbulb },
    { label: 'Give me a 5-mark answer', Icon: PencilLine },
    { label: 'Has this concept appeared before?', Icon: History },
    { label: 'What should I revise from Unit 3?', Icon: Target },
  ]
  return <>
    <button className="assistant-drawer-overlay" onClick={close} aria-label="Close assistant panel" />
    <aside className="tool-drawer" id="stdio-ai-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="stdio-ai-title" data-mobile-snap={mobileSnap} data-dragging={isDragging ? '' : undefined} style={{ '--sheet-drag': `${dragOffset}px` } as React.CSSProperties}>
    <div className="assistant-sheet-handle" aria-label="Drag to resize or close assistant" onPointerDown={dragDown} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}><i/></div>
    <header><div><div className="assistant-brand-line"><b id="stdio-ai-title">STDIO AI</b><span className="assistant-beta-badge">beta</span></div><p>Using your study material</p></div><button className="icon-button assistant-close" onClick={close} aria-label="Close assistant"><X size={18}/></button></header>
    <div className="assistant-sheet-content">
      <div className="assistant-context">{contextItems.map(({ id, label, Icon, active }) => <span className={active ? 'context-active' : ''} key={id}><Icon size={13}/>{label}<button onClick={() => setContextItems(items => items.filter(item => item.id !== id))} aria-label={`Remove ${label} context`}><X size={11}/></button></span>)}</div>
      <h3>How can I <span className="marker-word">help</span> with this material?</h3>
      <div className="prompts">{prompts.map(({label, Icon}, index) => <button key={label}><span className="suggestion-icon"><Icon size={17}/></span><span className="suggestion-label">{label}</span><kbd>{String(index + 1).padStart(2, '0')}</kbd><kbd>↵</kbd></button>)}</div>
      <details className="sources" open={window.matchMedia('(min-width: 1024px)').matches}><summary>Sources · 3</summary><p><span>OS_Unit3.pdf · Faculty material</span><span>OS_Question_Bank.pdf · Question bank</span></p></details>
    </div>
    <div className="assistant-composer"><label className="chat-input"><span className="prompt-symbol" aria-hidden="true">$</span><textarea ref={composerRef} rows={1} aria-label="Ask STDIO AI" placeholder="Ask about your material…" onInput={event => { event.currentTarget.style.height = 'auto'; event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 120)}px` }} onFocus={() => setMobileSnap(100)}/><button aria-label="Send"><Send size={16}/></button></label><p className="assistant-footnote">AI can make mistakes. Check your sources.</p></div>
    </aside>
  </>
}

function App() {
  const [view, setView] = useState<View>('questions')
  const [drawer, setDrawer] = useState(false)
  const [viewer, setViewer] = useState<{ document: AcademicDocument; subject: AcademicSubject; category: string } | null>(null)
  const openDocument = (document: AcademicDocument, subject: AcademicSubject, category: string) => setViewer({ document, subject, category })
  const content = view === 'questions' ? <QuestionBanksV2 onOpen={openDocument}/> : <StudyNotesV2 onOpen={openDocument}/>

  return <AppShell view={view} setView={nextView => { setViewer(null); setView(nextView) }} drawer={drawer} setDrawer={setDrawer}>
    <div className={'page ' + (viewer ? 'stdio-source-hidden' : '')} aria-hidden={viewer ? true : undefined}>{content}</div>
    {viewer && <StdioViewer {...viewer} onBack={() => setViewer(null)} />}
  </AppShell>
}

const isAdminPath = window.location.pathname.replace(/\/$/, '') === '/admin'
createRoot(document.getElementById('root')!).render(<ThemeProvider>{isAdminPath ? <AdminPortal/> : <App/>}</ThemeProvider>)
