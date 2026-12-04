import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, FileText, Minus, PanelLeft, Plus, RotateCcw, RotateCw } from 'lucide-react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask, TextLayer } from 'pdfjs-dist'
import './stdio-pdf-reader.css'

type PdfJsModule = typeof import('pdfjs-dist')
let pdfJsRuntime: PdfJsModule | null = null

async function loadPdfJs() {
  if (pdfJsRuntime) return pdfJsRuntime
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  pdfJsRuntime = pdfjs
  return pdfjs
}

type Props = {
  documentId: string
  title: string
  fileName: string
  jumpToPage: number | null
}

type PageSize = { width: number; height: number }

function PdfThumbnail({ pdf, pageNumber, selected, onSelect }: { pdf: PDFDocumentProxy; pageNumber: number; selected: boolean; onSelect: () => void }) {
  const wrapperRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrapper = wrapperRef.current
    const canvas = canvasRef.current
    if (!wrapper || !canvas) return
    let task: RenderTask | undefined
    let cancelled = false
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      void (async () => {
        try {
          const page = await pdf.getPage(pageNumber)
          if (cancelled) return
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: 104 / base.width })
          const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
          canvas.width = Math.ceil(viewport.width * ratio)
          canvas.height = Math.ceil(viewport.height * ratio)
          canvas.style.width = `${viewport.width}px`
          canvas.style.height = `${viewport.height}px`
          task = page.render({ canvas, viewport, transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0] })
          await task.promise
        } catch (error) {
          if (!cancelled && !(error instanceof Error && error.name === 'RenderingCancelledException')) console.warn('PDF thumbnail could not render', error)
        }
      })()
    }, { root: wrapper.closest('.stdio-pdf-thumbnails'), rootMargin: '120px' })
    observer.observe(wrapper)
    return () => { cancelled = true; observer.disconnect(); task?.cancel() }
  }, [pdf, pageNumber])

  return <button ref={wrapperRef} type="button" className={`stdio-pdf-thumb${selected ? ' selected' : ''}`} data-pdf-thumb={pageNumber} aria-label={`Go to page ${pageNumber}`} aria-current={selected ? 'page' : undefined} onClick={onSelect}>
    <span className="stdio-pdf-thumb-paper"><canvas ref={canvasRef}/></span>
    <span>{pageNumber}</span>
  </button>
}

export function StdioPdfReader({ documentId, title, fileName, jumpToPage }: Props) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [displayScale, setDisplayScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [fitWidth, setFitWidth] = useState(true)
  const [showThumbnails, setShowThumbnails] = useState(true)
  const [stageWidth, setStageWidth] = useState(0)
  const [pageSize, setPageSize] = useState<PageSize | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textLayerRef = useRef<HTMLDivElement>(null)
  const pageRenderRef = useRef<RenderTask | null>(null)
  const textRenderRef = useRef<TextLayer | null>(null)

  useEffect(() => {
    const abort = new AbortController()
    let loadingTask: PDFDocumentLoadingTask | undefined
    let cancelled = false
    setLoading(true)
    setError('')
    setPdf(null)
    setPdfData(null)
    setPageNumber(1)
    void (async () => {
      try {
        const pdfjs = await loadPdfJs()
        if (cancelled) return
        const response = await fetch(`/api/file?id=${encodeURIComponent(documentId)}&stream=1`, { signal: abort.signal })
        if (!response.ok) {
          let message = 'This PDF could not be opened.'
          try { message = (await response.json() as { error?: string }).error || message } catch { /* Keep the readable fallback. */ }
          throw new Error(message)
        }
        const data = new Uint8Array(await response.arrayBuffer())
        if (cancelled) return
        setPdfData(data.slice())
        loadingTask = pdfjs.getDocument({ data: data.slice() })
        const loaded = await loadingTask.promise
        if (cancelled) return
        setPdf(loaded)
      } catch (cause) {
        if (!cancelled && !(cause instanceof DOMException && cause.name === 'AbortError')) setError(cause instanceof Error ? cause.message : 'This PDF could not be opened.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true; abort.abort(); void loadingTask?.destroy() }
  }, [documentId, retryKey])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const observer = new ResizeObserver(entries => setStageWidth(entries[0]?.contentRect.width ?? 0))
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (jumpToPage && pdf && jumpToPage >= 1 && jumpToPage <= pdf.numPages) setPageNumber(jumpToPage)
  }, [jumpToPage, pdf])

  useEffect(() => {
    const thumb = document.querySelector<HTMLElement>(`[data-pdf-thumb="${pageNumber}"]`)
    thumb?.scrollIntoView({ block: 'nearest' })
  }, [pageNumber, showThumbnails])

  useEffect(() => {
    if (!pdf || !canvasRef.current || !textLayerRef.current || !stageWidth) return
    let cancelled = false
    let renderTask: RenderTask | undefined
    let textLayer: TextLayer | undefined
    const canvas = canvasRef.current
    const container = textLayerRef.current
    container.replaceChildren()
    setPageSize(null)
    void (async () => {
      try {
        const page = await pdf.getPage(pageNumber)
        if (cancelled) return
        const baseViewport = page.getViewport({ scale: 1, rotation })
        const pageScale = Math.max(0.5, fitWidth ? Math.min((stageWidth - 44) / baseViewport.width, 2) : zoom)
        const viewport = page.getViewport({ scale: pageScale, rotation })
        setDisplayScale(pageScale)
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.ceil(viewport.width * pixelRatio)
        canvas.height = Math.ceil(viewport.height * pixelRatio)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`
        container.style.width = `${viewport.width}px`
        container.style.height = `${viewport.height}px`
        setPageSize({ width: viewport.width, height: viewport.height })
        renderTask = page.render({ canvas, viewport, transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0] })
        pageRenderRef.current = renderTask
        await renderTask.promise
        if (cancelled) return
        const textContent = await page.getTextContent()
        if (cancelled) return
        const pdfjs = await loadPdfJs()
        if (cancelled) return
        textLayer = new pdfjs.TextLayer({ textContentSource: textContent, container, viewport })
        textRenderRef.current = textLayer
        await textLayer.render()
      } catch (cause) {
        if (!cancelled && !(cause instanceof Error && cause.name === 'RenderingCancelledException')) setError('This page could not be rendered. Reload the PDF and try again.')
      }
    })()
    return () => {
      cancelled = true
      renderTask?.cancel()
      textLayer?.cancel()
      pageRenderRef.current = null
      textRenderRef.current = null
    }
  }, [fitWidth, pageNumber, pdf, rotation, stageWidth, zoom])

  function changeZoom(amount: number) {
    const base = fitWidth ? displayScale : zoom
    setFitWidth(false)
    setZoom(Math.min(2.5, Math.max(0.5, Math.round((base + amount) * 10) / 10)))
  }

  function downloadPdf() {
    if (!pdfData) return
    const blob = new Blob([pdfData.slice().buffer], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const link = window.document.createElement('a')
    link.href = url
    link.download = fileName || `${title}.pdf`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="stdio-pdf-reader">
    <div className="stdio-pdf-toolbar" role="toolbar" aria-label="PDF controls">
      <button type="button" onClick={() => setShowThumbnails(value => !value)} aria-label={showThumbnails ? 'Hide page thumbnails' : 'Show page thumbnails'} title={showThumbnails ? 'Hide thumbnails' : 'Show thumbnails'}><PanelLeft size={16}/></button>
      <div className="stdio-pdf-toolbar-file"><FileText size={16}/><span title={fileName}>{fileName}</span></div>
      <div className="stdio-pdf-pages">
        <button type="button" onClick={() => setPageNumber(value => Math.max(1, value - 1))} disabled={!pdf || pageNumber <= 1} aria-label="Previous page"><ChevronLeft size={16}/></button>
        <input aria-label="Current PDF page" type="number" min={1} max={pdf?.numPages ?? 1} value={pageNumber} disabled={!pdf} onChange={event => { const next = Number(event.target.value); if (Number.isInteger(next) && next >= 1 && next <= (pdf?.numPages ?? 1)) setPageNumber(next) }} />
        <span>/ {pdf?.numPages ?? '—'}</span>
        <button type="button" onClick={() => setPageNumber(value => Math.min(pdf?.numPages ?? value, value + 1))} disabled={!pdf || pageNumber >= pdf.numPages} aria-label="Next page"><ChevronRight size={16}/></button>
      </div>
      <div className="stdio-pdf-zoom">
        <button type="button" onClick={() => changeZoom(-0.1)} disabled={!pdf || (!fitWidth && zoom <= 0.5)} aria-label="Zoom out"><Minus size={16}/></button>
        <button type="button" className={fitWidth ? 'fit-active' : ''} onClick={() => setFitWidth(true)} disabled={!pdf} aria-label="Fit page to width">{fitWidth ? 'Fit' : `${Math.round(zoom * 100)}%`}</button>
        <button type="button" onClick={() => changeZoom(0.1)} disabled={!pdf || (!fitWidth && zoom >= 2.5)} aria-label="Zoom in"><Plus size={16}/></button>
      </div>
      <div className="stdio-pdf-toolbar-actions">
        <button type="button" onClick={() => setRotation(value => (value + 270) % 360)} disabled={!pdf} aria-label="Rotate counterclockwise" title="Rotate counterclockwise"><RotateCcw size={16}/></button>
        <button type="button" onClick={() => setRotation(value => (value + 90) % 360)} disabled={!pdf} aria-label="Rotate clockwise" title="Rotate clockwise"><RotateCw size={16}/></button>
        <button type="button" onClick={downloadPdf} disabled={!pdfData} aria-label="Download PDF" title="Download PDF"><Download size={16}/></button>
        <button type="button" onClick={() => setRetryKey(value => value + 1)} aria-label="Reload PDF" title="Reload PDF"><RotateCw size={16}/></button>
      </div>
    </div>
    <div className={`stdio-pdf-reader-body${showThumbnails ? '' : ' no-thumbnails'}`}>
      {showThumbnails && pdf && <nav className="stdio-pdf-thumbnails" aria-label="PDF pages">
        {Array.from({ length: pdf.numPages }, (_, index) => <PdfThumbnail key={index + 1} pdf={pdf} pageNumber={index + 1} selected={pageNumber === index + 1} onSelect={() => setPageNumber(index + 1)}/>) }
      </nav>}
      <div className="stdio-pdf-stage" ref={stageRef} aria-label={`${title}, page ${pageNumber}`}>
        {loading && <div className="stdio-pdf-state" role="status"><span className="stdio-pdf-spinner"/>Loading PDF…</div>}
        {!loading && error && <div className="stdio-pdf-state stdio-pdf-error" role="alert"><FileText size={22}/><b>Couldn’t open this PDF</b><span>{error}</span><button type="button" onClick={() => setRetryKey(value => value + 1)}>Try again</button></div>}
        {!loading && !error && pdf && <div className="stdio-pdf-page" style={pageSize ? { width: pageSize.width, height: pageSize.height } : undefined}>
          <canvas ref={canvasRef} aria-label={`Page ${pageNumber}`}/>
          <div ref={textLayerRef} className="stdio-pdf-text-layer"/>
        </div>}
      </div>
    </div>
  </div>
}
