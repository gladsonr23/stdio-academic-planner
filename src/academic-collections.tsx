import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronRight, Clock3, FileText, FlaskConical, LayoutGrid, List, Search } from 'lucide-react'
import './academic-collections.css'
import './resource-status.css'

export type AcademicSubject = { id?: string; code: string; name: string; shortName: string; credits: number }
export type AcademicDocument = { id: string; title: string; exam_type: string | null; unit_number: number | null; academic_year: string | null; file_name: string; storage_key: string }
type Subject = AcademicSubject
type Document = AcademicDocument
type SubjectApiRow = { id: string; subject_code: string; subject_name: string; short_name: string; credits: number }

const fallbackSubjects: Subject[] = [
  { code: '21MAB201T', name: 'Transforms and Boundary Value Problems', shortName: 'TBVP', credits: 4 },
  { code: '21CSS201T', name: 'Computer Organization and Architecture', shortName: 'COA', credits: 4 },
  { code: '21CSC201J', name: 'Data Structures and Algorithms', shortName: 'DSA', credits: 4 },
  { code: '21CSC202J', name: 'Operating Systems', shortName: 'OS', credits: 4 },
  { code: '21CSC203P', name: 'Advanced Programming Practice', shortName: 'APP', credits: 4 },
]

function useNeonSubjects() {
  const [subjects, setSubjects] = useState(fallbackSubjects)
  const [source, setSource] = useState<'loading' | 'neon' | 'sample'>('loading')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/subjects?semester=3', { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Subjects API unavailable'); return response.json() })
      .then(({ subjects: rows }: { subjects: SubjectApiRow[] }) => {
        setSubjects(rows.map(row => ({ id: row.id, code: row.subject_code, name: row.subject_name, shortName: row.short_name, credits: row.credits })))
        setSource('neon')
      })
      .catch(error => { if (error.name !== 'AbortError') setSource('sample') })
    return () => controller.abort()
  }, [])
  return { subjects, source }
}

function useNeonDocuments(subjectCode: string | undefined, type: 'question_bank' | 'study_note') {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(false)
  const [connected, setConnected] = useState(false)
  useEffect(() => {
    if (!subjectCode) { setDocuments([]); return }
    const controller = new AbortController()
    setLoading(true)
    setConnected(false)
    fetch(`/api/documents?subjectCode=${encodeURIComponent(subjectCode)}&type=${type}`, { signal: controller.signal, cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error('Documents API unavailable'); return response.json() })
      .then(({ documents: rows }: { documents: Document[] }) => { setDocuments(rows); setConnected(true); setLoading(false) })
      .catch(error => { if (error.name !== 'AbortError') { setDocuments([]); setConnected(false); setLoading(false) } })
    return () => controller.abort()
  }, [subjectCode, type])
  return { documents, loading, connected }
}

function SemesterPicker({ onChange }: { onChange: (semester: number) => void }) {
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
  const [layout, setLayout] = useState<'grid' | 'list'>(() => {
    try { return localStorage.getItem('stdio.semester-layout') === 'list' ? 'list' : 'grid' } catch { return 'grid' }
  })
  useEffect(() => { try { localStorage.setItem('stdio.semester-layout', layout) } catch { /* Keep the current choice for this session. */ } }, [layout])
  return <section className="semester-landing"><div className="semester-landing-heading"><div><p className="eyebrow">YOUR COURSE MATERIAL</p><h2>Choose your <span className="marker-word">semester</span></h2></div><span>Semester III is available now</span><ViewToggle layout={layout} onChange={setLayout}/></div><div className={`semester-grid${layout === 'list' ? ' semester-grid-list' : ''}`}>{Array.from({ length: 8 }, (_, index) => index + 1).map(number =>
    <button onClick={() => onChange(number)} key={number} className={`semester-card ${number === 3 ? 'semester-available' : [1, 2, 4].includes(number) ? 'semester-coming' : 'semester-not-beta'}`} aria-label={`Open Semester ${roman[number - 1]}`} title={number > 4 ? 'Coming in a later release' : undefined}>
      <span className="semester-card-top"><b className="semester-number">{String(number).padStart(2, '0')}</b><i className="semester-icon">{number === 3 ? <BookOpen size={22}/> : number < 5 ? <Clock3 size={19}/> : <FlaskConical size={19}/>}</i></span>
      <strong>Semester {roman[number - 1]}</strong><small>{number === 3 ? '5 subjects' : number < 5 ? 'Coming soon' : 'Not in beta'}</small>
      <span className="semester-card-footer"><span>{number === 3 ? 'Explore subjects' : number < 5 ? 'Soon' : 'Not in beta'}</span><i>{number === 3 ? <ArrowUpRight size={16}/> : number < 5 ? <Clock3 size={14}/> : <FlaskConical size={14}/>}</i></span>
      <span className="semester-status">{number === 3 ? 'LIVE' : number < 5 ? 'SOON' : 'NOT IN BETA'}</span>
    </button>)}</div></section>
}

function ViewToggle({ layout, onChange }: { layout: 'grid' | 'list'; onChange: (layout: 'grid' | 'list') => void }) {
  return <div className="semester-view-toggle" role="group" aria-label="Semester display">
    <button type="button" aria-label="Grid view" aria-pressed={layout === 'grid'} className={layout === 'grid' ? 'selected' : ''} onClick={() => onChange('grid')}><LayoutGrid size={17}/></button>
    <button type="button" aria-label="List view" aria-pressed={layout === 'list'} className={layout === 'list' ? 'selected' : ''} onClick={() => onChange('list')}><List size={17}/></button>
  </div>
}

function ComingSoon({ semester, content }: { semester: number; content: string }) {
  return <section className="semester-coming-soon" aria-live="polite"><p className="eyebrow">SEMESTER {String(semester).padStart(2, '0')}</p><h2>Coming soon</h2><p>{content} for this semester are not part of the beta yet.</p></section>
}

function SubjectList({ subjects, source, title, onSelect }: { subjects: Subject[]; source: 'loading' | 'neon' | 'sample'; title: string; onSelect: (subject: Subject) => void }) {
  const [query, setQuery] = useState('')
  const visibleSubjects = subjects.filter(subject => `${subject.name} ${subject.shortName} ${subject.code}`.toLowerCase().includes(query.trim().toLowerCase()))
  const credits = subjects.reduce((total, subject) => total + subject.credits, 0)
  return <section className="collection-section"><div className="collection-heading"><div><p className="eyebrow">SEMESTER 03</p><h2>{title}</h2></div><span>{source === 'loading' ? 'Loading…' : `${subjects.length} subjects · ${credits} credits`}</span></div><label className="subject-search"><Search size={18}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search subjects" aria-label="Search subjects"/><span>{visibleSubjects.length} shown</span></label><div className="curriculum-list">{source === 'loading' ? Array.from({ length: subjects.length }, (_, index) => <div className="subject-skeleton" key={`subject-skeleton-${index}`} aria-hidden="true"><span><i/><i/></span><i/><i/><i/></div>) : visibleSubjects.map(subject =>
    <button key={subject.code} onClick={() => onSelect(subject)}><span className="subject-identity"><b>{subject.name}</b><span className="subject-detail"><small>{subject.code}</small><span>Notes, papers and study resources</span></span></span><span className="credit-badge">{subject.credits} credits</span><span className="subject-open">Open subject <ArrowUpRight size={16}/></span><ChevronRight className="subject-chevron" size={18} /></button>)}{source !== 'loading' && visibleSubjects.length === 0 && <div className="subject-no-results">No subjects match “{query}”.</div>}</div></section>
}

function CollectionHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return <section className="page-heading collection-hero"><div className="collection-header-copy"><p className="eyebrow">{eyebrow}</p><h1>{title === 'Study Notes' ? <>Study <span className="marker-word">Notes</span></> : <>Question <span className="marker-word">Bank</span></>}</h1><p className="lede">{subtitle}</p></div><svg className="notebook-doodle" viewBox="0 0 180 128" role="img" aria-label="A notebook doodle with a pencil, ruler, and sticky note"><g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"><path className="doodle-sticky" d="M112 15h46v44h-46z"/><path d="M121 28h27M121 36h22M121 44h17"/><path className="doodle-pencil" d="m23 89 63-63 11 11-63 63-16 5zM23 89l11 11M86 26l11 11M18 105l5-16"/><path className="doodle-ruler" d="m103 88 54-9 3 17-54 9zM116 87l2 8M127 85l2 8M138 83l2 8M149 81l2 8"/></g></svg></section>
}

function EmptyResources({ loading, connected, label }: { loading: boolean; connected: boolean; label: string }) {
  return <div className={`resource-empty${loading ? ' is-loading' : ''}`} aria-live="polite">{loading && <span className="resource-loading-skeleton" aria-hidden="true"><i/><i/><i/></span>}<FileText size={22} /><b>{loading ? 'Loading…' : connected ? 'No files yet' : 'Couldn’t load files'}</b><p>{connected ? `Published ${label} will appear here.` : 'Please check your connection and try again.'}</p></div>
}

export function QuestionBanksV2({ onOpen }: { onOpen: (document: AcademicDocument, subject: AcademicSubject, category: string) => void }) {
  const [semester, setSemester] = useState<number | null>(null)
  const [subject, setSubject] = useState<Subject | null>(null)
  const { subjects, source } = useNeonSubjects()
  const { documents, loading, connected } = useNeonDocuments(subject?.code, 'question_bank')
  const changeSemester = (number: number) => { setSemester(number); setSubject(null) }
  return <><CollectionHeader eyebrow="ACADEMIC ARCHIVE" title="Question Bank" subtitle="Browse question banks by semester and subject." />{semester === null ? <SemesterPicker onChange={changeSemester} /> : <><button className="collection-back semester-back" onClick={() => { setSemester(null); setSubject(null) }}><ArrowLeft size={15} /> All semesters</button>{semester !== 3 ? <ComingSoon semester={semester} content="Question banks" /> : subject ?
    <section className="collection-section resource-view"><button className="collection-back" onClick={() => setSubject(null)}><ArrowLeft size={15} /> Semester III subjects</button><div className="resource-title"><div><p className="eyebrow">{subject.code} · {subject.credits} CREDITS</p><h2>{subject.name}</h2></div></div>{documents.length ? <div className="resource-grid">{documents.map(document =>
      <button className="resource-card" onClick={() => onOpen(document, subject, 'Question bank')} key={document.id}><FileText size={21} /><div><span>QUESTION BANK{document.exam_type ? ` · ${document.exam_type === 'SEMESTER' ? 'SEM' : document.exam_type}` : ''} · {document.academic_year ?? 'YEAR NOT SET'}</span><b>{document.title}</b><small>Open in STDiO Viewer <ChevronRight size={14} /></small></div></button>)}</div> : <EmptyResources loading={loading} connected={connected} label="question banks" />}</section>
    : <SubjectList subjects={subjects} source={source} title="Choose a subject" onSelect={setSubject} />}</>}</>
}

export function StudyNotesV2({ onOpen }: { onOpen: (document: AcademicDocument, subject: AcademicSubject, category: string) => void }) {
  const [semester, setSemester] = useState<number | null>(null)
  const [subject, setSubject] = useState<Subject | null>(null)
  const { subjects, source } = useNeonSubjects()
  const { documents, loading, connected } = useNeonDocuments(subject?.code, 'study_note')
  const changeSemester = (number: number) => { setSemester(number); setSubject(null) }
  return <><CollectionHeader eyebrow="MATERIAL LIBRARY" title="Study Notes" subtitle="Focused notes, organized around your semester and subjects." />{semester === null ? <SemesterPicker onChange={changeSemester} /> : <><button className="collection-back semester-back" onClick={() => { setSemester(null); setSubject(null) }}><ArrowLeft size={15} /> All semesters</button>{semester !== 3 ? <ComingSoon semester={semester} content="Study notes" /> : subject ?
    <section className="collection-section resource-view"><button className="collection-back" onClick={() => setSubject(null)}><ArrowLeft size={15} /> Semester III subjects</button><div className="resource-title"><div><p className="eyebrow">{subject.code} · {subject.credits} CREDITS</p><h2>{subject.name}</h2></div></div>{documents.length ? <div className="resource-grid notes-resources">{documents.map(document =>
      <article className="resource-card" key={document.id}><BookOpen size={21} /><div><span>{document.unit_number ? `UNIT ${document.unit_number}` : 'STUDY NOTE'}</span><b>{document.title}</b><small>{document.file_name}</small><button className="btn outline" onClick={() => onOpen(document, subject, document.unit_number ? `Unit ${document.unit_number}` : 'Study note')}>Open in STDiO Viewer</button></div></article>)}</div> : <EmptyResources loading={loading} connected={connected} label="study notes" />}</section>
    : <SubjectList subjects={subjects} source={source} title="Choose a subject" onSelect={setSubject} />}</>}</>
}
