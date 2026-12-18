'use client'

import { useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import useSWR from 'swr'
import { ArrowDown, ArrowUp, BookOpen, Check, Copy, Flower2, Heart, ImagePlus, Minus, Plus, RotateCcw, RotateCw, Search, Trash2, Undo2, Redo2 } from 'lucide-react'

type Entry = { id: string; title: string; content: string; entryDate: string; category: string; favorite: boolean }
type Page = { id: string; entryId: string; pageIndex: number; background: string }
type Element = { id: string; pageId: string; elementType: string; content: string; assetPath: string | null; x: number; y: number; width: number; height: number; rotation: number; zIndex: number; caption: string; properties: Record<string, string | number | boolean> }
type Media = { id: string; entryId: string | null; pageId: string | null; assetPath: string; filename: string; contentType: string; size: number; caption: string }
type Month = { id: string; year: number; month: number; coverTitle: string; coverNote: string; highlights: string[] }
type JournalData = { entries: Entry[]; pages: Page[]; elements: Element[]; media: Media[]; tags: { id: string; entryId: string; tag: string }[]; months: Month[] }
type Template = { name: string; title: string; content: string }

const templates: Template[] = [
  { name: 'Daily Diary', title: 'A page from today', content: 'What is on my heart today?\n\nA small thing I want to remember:\n\n' },
  { name: 'Gratitude Journal', title: 'Three things I am grateful for', content: 'Today I am grateful for…\n\n1.\n2.\n3.\n\nOne thing I want to carry with me: ' },
  { name: 'Travel Memories', title: 'A place I want to remember', content: 'Where I went:\n\nWhat surprised me:\n\nA detail I never want to forget:\n\n' },
  { name: 'Monthly Memories', title: 'A month in little moments', content: 'The feeling of this month:\n\nA moment I want to keep:\n\nWhat I learned:\n\n' },
  { name: 'My Favorite Moments', title: 'A moment to keep', content: 'The moment:\n\nWhy it matters to me:\n\n' },
  { name: 'Photo Collage', title: 'Collected moments', content: 'A few images, a few words, a life in progress.\n\n' },
  { name: 'Free Scrapbook Page', title: 'A little piece of my life', content: '' },
]
const stickerLibrary = [
  { label: 'Dried flower', type: 'botanical' },
  { label: 'Butterfly', type: 'sticker' },
  { label: 'Little star', type: 'sticker' },
  { label: 'Vintage stamp', type: 'label' },
  { label: 'Heart', type: 'sticker' },
  { label: 'Paper scrap', type: 'note' },
  { label: 'Washi tape', type: 'tape' },
  { label: 'Polaroid frame', type: 'polaroid' },
  { label: 'Vintage label', type: 'label' },
]
const fetcher = async (url: string): Promise<JournalData> => {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(response.status === 401 ? 'Sign in to open your journal.' : 'Your journal could not be loaded.')
  return response.json()
}
const localDate = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const photoUrl = (pathname: string) => `/api/journal/file?pathname=${encodeURIComponent(pathname)}`
const readResponse = async (response: Response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || 'That change could not be saved.')
  }
  return response.json()
}

export function JournalWorkspace({ initialQuery = '' }: { initialQuery?: string }) {
  const { data, error, isLoading, mutate } = useSWR<JournalData>('/api/planner/journal', fetcher)
  const [selectedEntryId, setSelectedEntryId] = useState('')
  const [selectedPageId, setSelectedPageId] = useState('')
  const [query, setQuery] = useState(initialQuery)
  const [monthFilter, setMonthFilter] = useState('')
  const [templateName, setTemplateName] = useState(templates[0].name)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const [dragging, setDragging] = useState<{ id: string; startX: number; startY: number; x: number; y: number } | null>(null)
  const [dragPosition, setDragPosition] = useState<{ id: string; x: number; y: number } | null>(null)
  const [undoStack, setUndoStack] = useState<Element[]>([])
  const [redoStack, setRedoStack] = useState<Element[]>([])
  const canvasRef = useRef<HTMLDivElement>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const entries = data?.entries ?? []
  const selectedEntry = entries.find((entry) => entry.id === selectedEntryId) ?? entries[0]
  const pages = data?.pages ?? []
  const entryPages = pages.filter((item) => item.entryId === selectedEntry?.id).sort((a, b) => a.pageIndex - b.pageIndex)
  const page = entryPages.find((item) => item.id === selectedPageId) ?? entryPages[0]
  const elements = (data?.elements ?? []).filter((element) => element.pageId === page?.id).sort((a, b) => a.zIndex - b.zIndex)
  const selectedMonth = monthFilter || '2027-01'
  const [yearText, monthText] = selectedMonth.split('-').map(Number)
  const album = (data?.months ?? []).find((item) => item.year === yearText && item.month === monthText)
  const visibleEntries = useMemo(() => entries.filter((entry) => {
    if (monthFilter && !entry.entryDate.startsWith(monthFilter)) return false
    const term = query.trim().toLowerCase()
    const tags = (data?.tags ?? []).filter((tag) => tag.entryId === entry.id).map((tag) => tag.tag).join(' ')
    return !term || `${entry.title} ${entry.content} ${entry.category} ${tags}`.toLowerCase().includes(term)
  }), [entries, data?.tags, query, monthFilter])
  const selectedTemplate = templates.find((template) => template.name === templateName) ?? templates[0]

  async function post(url: string, method: string, payload?: unknown) {
    return readResponse(await fetch(url, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    }))
  }

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setNotice('')
    const form = new FormData(event.currentTarget)
    try {
      const entry = await post('/api/planner/journal', 'POST', {
        title: String(form.get('title') || selectedTemplate.title).trim() || selectedTemplate.title,
        content: selectedTemplate.content,
        entryDate: localDate(),
        category: 'Personal',
      }) as Entry & { pageId: string }
      await mutate()
      setSelectedEntryId(entry.id)
      setSelectedPageId(entry.pageId)
      setQuery('')
    } catch (createError) {
      setNotice(createError instanceof Error ? createError.message : 'Your page could not be created.')
    } finally {
      setPending(false)
    }
  }

  async function patchEntry(values: Record<string, unknown>) {
    if (!selectedEntry) return
    try {
      await post(`/api/planner/journal/${selectedEntry.id}`, 'PATCH', values)
      await mutate()
    } catch (saveError) {
      setNotice(saveError instanceof Error ? saveError.message : 'Your entry could not be saved.')
    }
  }

  function queueEntrySave(values: Record<string, unknown>) {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => { void patchEntry(values) }, 650)
  }

  async function saveTags(value: string) {
    await patchEntry({ tags: value.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 12) })
  }

  async function createElement(elementType: string, content: string, assetPath?: string | null) {
    if (!page) {
      setNotice('Create a journal entry before adding page elements.')
      return
    }
    setNotice('')
    try {
      await post('/api/planner/elements', 'POST', {
        pageId: page.id,
        elementType,
        content,
        assetPath: assetPath ?? null,
        x: 8 + (elements.length % 3) * 4,
        y: 10 + (elements.length % 4) * 5,
        width: elementType === 'photo' || elementType === 'polaroid' ? 34 : 26,
        height: elementType === 'photo' || elementType === 'polaroid' ? 34 : 19,
        rotation: elements.length % 2 ? -2 : 2,
        zIndex: elements.length + 1,
      })
      await mutate()
    } catch (elementError) {
      setNotice(elementError instanceof Error ? elementError.message : 'That scrapbook element could not be added.')
    }
  }

  async function saveElement(element: Element, values: Partial<Element>, record = true) {
    setNotice('')
    if (record) {
      setUndoStack((stack) => [...stack.slice(-19), element])
      setRedoStack([])
    }
    try {
      await post(`/api/planner/elements/${element.id}`, 'PATCH', values)
      await mutate()
    } catch (elementError) {
      setNotice(elementError instanceof Error ? elementError.message : 'That layout change could not be saved.')
    }
  }

  async function deleteElement(element: Element) {
    if (!window.confirm('Remove this scrapbook piece from the page?')) return
    try {
      await post(`/api/planner/elements/${element.id}`, 'DELETE')
      await mutate()
    } catch (deleteError) {
      setNotice(deleteError instanceof Error ? deleteError.message : 'That piece could not be removed.')
    }
  }

  async function duplicateElement(element: Element) {
    if (!page) return
    try {
      await post('/api/planner/elements', 'POST', { ...element, id: undefined, pageId: page.id, x: Math.min(element.x + 5, 72), y: Math.min(element.y + 5, 75), zIndex: elements.length + 1 })
      await mutate()
    } catch (duplicateError) {
      setNotice(duplicateError instanceof Error ? duplicateError.message : 'That piece could not be copied.')
    }
  }

  async function uploadPhotos(files: FileList | null) {
    if (!files || !page || !selectedEntry) return
    setPending(true)
    setNotice('')
    try {
      for (const file of Array.from(files)) {
        const body = new FormData()
        body.set('file', file)
        body.set('pageId', page.id)
        body.set('entryId', selectedEntry.id)
        const media = await readResponse(await fetch('/api/journal/upload', { method: 'POST', body })) as Media
        await createElement('photo', '', media.assetPath)
      }
      await mutate()
    } catch (uploadError) {
      setNotice(uploadError instanceof Error ? uploadError.message : 'Photo upload failed. Choose an image under 4 MiB.')
    } finally {
      setPending(false)
      if (uploadRef.current) uploadRef.current.value = ''
    }
  }

  async function addPage() {
    if (!selectedEntry) return
    try {
      const createdPage = await post('/api/planner/pages', 'POST', { entryId: selectedEntry.id, pageIndex: pages.filter((item) => item.entryId === selectedEntry.id).length, background: 'paper' }) as Page
      setSelectedPageId(createdPage.id)
      await mutate()
    } catch (pageError) {
      setNotice(pageError instanceof Error ? pageError.message : 'A new page could not be added.')
    }
  }

  async function savePageBackground(background: string) {
    if (!page || !['paper', 'linen', 'sand', 'cream'].includes(background)) return
    try {
      await post(`/api/planner/pages/${page.id}`, 'PATCH', { background })
      await mutate()
    } catch (pageError) {
      setNotice(pageError instanceof Error ? pageError.message : 'That paper could not be changed.')
    }
  }

  async function saveAlbum(values: { coverTitle?: string; coverNote?: string; highlights?: string[] }) {
    const payload = { year: yearText, month: monthText, ...values }
    try {
      await post(album ? `/api/planner/months/${album.id}` : '/api/planner/months', album ? 'PATCH' : 'POST', payload)
      await mutate()
    } catch (albumError) {
      setNotice(albumError instanceof Error ? albumError.message : 'Your month cover could not be saved.')
    }
  }

  function onCanvasPointerDown(event: ReactPointerEvent<HTMLDivElement>, element: Element) {
    if (!(event.target as HTMLElement).closest('[data-drag-handle]')) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging({ id: element.id, startX: event.clientX, startY: event.clientY, x: element.x, y: element.y })
  }

  function onCanvasPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    setDragPosition({
      id: dragging.id,
      x: Math.max(0, Math.min(78, dragging.x + ((event.clientX - dragging.startX) / rect.width) * 100)),
      y: Math.max(0, Math.min(78, dragging.y + ((event.clientY - dragging.startY) / rect.height) * 100)),
    })
  }

  function onCanvasPointerUp() {
    if (dragging && dragPosition?.id === dragging.id) {
      const element = elements.find((item) => item.id === dragging.id)
      if (element) void saveElement(element, { x: dragPosition.x, y: dragPosition.y })
    }
    setDragging(null)
    setDragPosition(null)
  }

  async function undo() {
    const previous = undoStack.at(-1)
    if (!previous) return
    const current = elements.find((element) => element.id === previous.id)
    if (!current) return
    setUndoStack((stack) => stack.slice(0, -1))
    setRedoStack((stack) => [...stack, current])
    await saveElement(current, { x: previous.x, y: previous.y, width: previous.width, height: previous.height, rotation: previous.rotation, zIndex: previous.zIndex }, false)
  }

  async function redo() {
    const next = redoStack.at(-1)
    if (!next) return
    const current = elements.find((element) => element.id === next.id)
    if (!current) return
    setRedoStack((stack) => stack.slice(0, -1))
    setUndoStack((stack) => [...stack, current])
    await saveElement(current, { x: next.x, y: next.y, width: next.width, height: next.height, rotation: next.rotation, zIndex: next.zIndex }, false)
  }

  return (
    <section className="journal-workspace" aria-label="Personal journal and scrapbook">
      <div className="journal-workspace-heading">
        <div><span className="small-cap">A PAGE OF YOUR OWN</span><h2>My Journal <span>– A Little Piece of My Life</span></h2><p className="section-lede">Collect the words, images, and small moments you want to keep.</p></div>
        <form className="journal-create-form" onSubmit={createEntry}>
          <label className="sr-only" htmlFor="journal-entry-title">Memory title</label><input id="journal-entry-title" name="title" maxLength={180} placeholder={selectedTemplate.title} />
          <label className="sr-only" htmlFor="journal-template">Choose a journal template</label>
          <select id="journal-template" value={templateName} onChange={(event) => setTemplateName(event.target.value)}>{templates.map((template) => <option key={template.name}>{template.name}</option>)}</select>
          <button className="primary-action" type="submit" disabled={pending}><Plus size={15} /> New memory</button>
        </form>
      </div>

      {error && <p className="journal-notice" role="alert">{error.message}</p>}
      {notice && <p className="journal-notice" role="alert">{notice}</p>}
      <div className="journal-browser">
        <aside className="journal-entries-panel">
          <div className="journal-filter-row"><label className="journal-search"><Search size={15} /><span className="sr-only">Search memories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a memory…" /></label><label className="sr-only" htmlFor="journal-month">Browse by month</label><input id="journal-month" type="month" value={monthFilter} onChange={(event) => setMonthFilter(event.target.value)} /></div>
          {isLoading ? <p className="planner-loading">Turning the pages…</p> : visibleEntries.length ? <ul className="journal-entry-list">{visibleEntries.map((entry) => <li key={entry.id}><button type="button" className={`journal-entry-choice ${selectedEntry?.id === entry.id ? 'journal-entry-choice-active' : ''}`} onClick={() => { setSelectedEntryId(entry.id); setSelectedPageId(''); setNotice('') }}><span className="journal-entry-date">{new Date(`${entry.entryDate}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span><strong>{entry.title}</strong><span className="journal-entry-preview">{entry.content.slice(0, 92) || 'A blank page, waiting for you.'}</span>{entry.favorite && <Heart size={14} fill="currentColor" aria-label="Favorite memory" />}</button></li>)}</ul> : <div className="journal-empty"><BookOpen size={21} /><p>No memories found. Make the first page yours.</p></div>}
        </aside>

        <div className="journal-editor-column">
          <section className="month-album-card paper-card">
            <div className="month-album-top"><span className="small-cap">YOUR MONTHLY MEMORY ALBUM</span><label className="sr-only" htmlFor="album-month">Choose an album month</label><input id="album-month" type="month" value={selectedMonth} onChange={(event) => setMonthFilter(event.target.value)} /></div>
            <label className="sr-only" htmlFor="album-title">Album cover title</label><input id="album-title" className="album-title-input" key={`${selectedMonth}-${album?.coverTitle ?? ''}`} defaultValue={album?.coverTitle ?? new Date(yearText, monthText - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' })} onBlur={(event) => void saveAlbum({ coverTitle: event.target.value.slice(0, 120) })} />
            <label className="sr-only" htmlFor="album-note">Monthly note</label><textarea id="album-note" className="album-note-input" key={`${selectedMonth}-note-${album?.coverNote ?? ''}`} defaultValue={album?.coverNote ?? ''} onBlur={(event) => void saveAlbum({ coverNote: event.target.value.slice(0, 2000) })} placeholder="A note about this month…" rows={2} />
            <label className="sr-only" htmlFor="album-highlights">Monthly highlights, one per line</label><textarea id="album-highlights" className="album-note-input" key={`${selectedMonth}-highlights-${album?.highlights.join('|') ?? ''}`} defaultValue={(album?.highlights ?? []).join('\n')} onBlur={(event) => void saveAlbum({ highlights: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean).slice(0, 20) })} placeholder="Highlights, one per line…" rows={2} />
            <span className="album-entry-count">{entries.filter((entry) => entry.entryDate.startsWith(selectedMonth)).length} memories · {entries.filter((entry) => entry.favorite && entry.entryDate.startsWith(selectedMonth)).length} favorites</span>
          </section>

          {!selectedEntry ? <div className="journal-first-page paper-card"><Flower2 size={28} strokeWidth={1.2} /><h3>Your story, in your own hand.</h3><p>Choose a template and create a memory to begin your journal.</p></div> : <>
            <div className="journal-entry-tools"><span className="small-cap">{selectedEntry.entryDate} · {selectedEntry.category}</span><div className="journal-entry-actions"><button type="button" className="icon-button compact" aria-label={selectedEntry.favorite ? 'Remove favorite' : 'Mark as favorite'} aria-pressed={selectedEntry.favorite} onClick={() => void patchEntry({ favorite: !selectedEntry.favorite })}><Heart size={15} fill={selectedEntry.favorite ? 'currentColor' : 'none'} /></button><button type="button" className="icon-button compact" aria-label="Delete this memory" onClick={async () => { if (!window.confirm(`Delete “${selectedEntry.title}” and its scrapbook pages?`)) return; try { await post(`/api/planner/journal/${selectedEntry.id}`, 'DELETE'); setSelectedEntryId(''); await mutate() } catch (deleteError) { setNotice(deleteError instanceof Error ? deleteError.message : 'That memory could not be deleted.') } }}><Trash2 size={14} /></button></div></div>
            <label className="sr-only" htmlFor="journal-title">Memory title</label><input id="journal-title" className="journal-title-input" key={`${selectedEntry.id}-title`} defaultValue={selectedEntry.title} maxLength={180} onChange={(event) => queueEntrySave({ title: event.target.value })} />
            <label className="sr-only" htmlFor="journal-date">Memory date</label><input id="journal-date" className="journal-date-input" type="date" key={`${selectedEntry.id}-date`} defaultValue={selectedEntry.entryDate} onChange={(event) => void patchEntry({ entryDate: event.target.value })} />
            <label className="sr-only" htmlFor="journal-category">Memory category</label><input id="journal-category" className="journal-tags-input" key={`${selectedEntry.id}-category`} defaultValue={selectedEntry.category} onBlur={(event) => void patchEntry({ category: event.target.value })} placeholder="Personal" />
            <label className="sr-only" htmlFor="journal-tags">Tags, separated by commas</label><input id="journal-tags" className="journal-tags-input" key={`${selectedEntry.id}-tags`} defaultValue={(data?.tags ?? []).filter((tag) => tag.entryId === selectedEntry.id).map((tag) => tag.tag).join(', ')} onBlur={(event) => void saveTags(event.target.value)} placeholder="Add tags, separated by commas…" />
            <label className="sr-only" htmlFor="journal-content">Write your memory</label><textarea id="journal-content" className="journal-textarea journal-content-editor" key={`${selectedEntry.id}-content`} defaultValue={selectedEntry.content} onChange={(event) => queueEntrySave({ content: event.target.value })} placeholder="Begin anywhere…" />
            <div className="journal-save-note"><Check size={14} /> Changes save as you write.</div>

            <div className="scrapbook-toolbar">
              <span className="small-cap">DECORATE THIS PAGE</span>
              <div className="scrapbook-tool-buttons"><button type="button" onClick={() => void createElement('text', 'A little note to keep…')}><Plus size={14} /> Text</button><button type="button" onClick={() => uploadRef.current?.click()} disabled={!page}><ImagePlus size={14} /> Photos</button><input ref={uploadRef} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => void uploadPhotos(event.target.files)} />{stickerLibrary.map((item) => <button type="button" key={item.label} onClick={() => void createElement(item.type, item.label)}><Plus size={13} /> {item.label}</button>)}</div>
            </div>

            {page && <div className="scrapbook-page-controls"><div className="scrapbook-page-tabs" aria-label="Scrapbook pages">{entryPages.map((entryPage, index) => <button key={entryPage.id} type="button" className={(entryPage.id === page.id ? 'scrapbook-page-active' : '')} aria-pressed={entryPage.id === page.id} onClick={() => setSelectedPageId(entryPage.id)}>Page {index + 1}</button>)}</div><label>Paper<select aria-label="Scrapbook paper style" value={page.background} onChange={(event) => void savePageBackground(event.target.value)}><option value="paper">Lined paper</option><option value="linen">Linen</option><option value="sand">Sand</option><option value="cream">Ivory</option></select></label></div>}
            {page && <div className={`scrapbook-canvas scrapbook-canvas-${page.background}`} ref={canvasRef} onPointerDown={(event) => { const target = (event.target as HTMLElement).closest('[data-element-id]'); const element = elements.find((item) => item.id === target?.getAttribute('data-element-id')); if (element) onCanvasPointerDown(event, element) }} onPointerMove={onCanvasPointerMove} onPointerUp={onCanvasPointerUp} onPointerCancel={onCanvasPointerUp}>
              {elements.map((element) => {
                const position = dragPosition?.id === element.id ? dragPosition : null
                const style = { left: `${position?.x ?? element.x}%`, top: `${position?.y ?? element.y}%`, width: `${element.width}%`, minHeight: `${Math.max(10, element.height)}%`, transform: `rotate(${element.rotation}deg)`, zIndex: element.zIndex }
                return <article key={element.id} data-element-id={element.id} className={`scrapbook-element scrapbook-element-${element.elementType}`} style={style}>
                  <div className="scrapbook-element-tools"><button type="button" data-drag-handle aria-label={`Move ${element.content || 'page element'}`} title="Drag to move"><span className="drag-grip">···</span></button><button type="button" aria-label="Rotate left" onClick={() => void saveElement(element, { rotation: element.rotation - 15 })}><RotateCcw size={12} /></button><button type="button" aria-label="Rotate right" onClick={() => void saveElement(element, { rotation: element.rotation + 15 })}><RotateCw size={12} /></button><button type="button" aria-label="Make smaller" onClick={() => void saveElement(element, { width: Math.max(12, element.width - 4), height: Math.max(10, element.height - 3) })}><Minus size={12} /></button><button type="button" aria-label="Make larger" onClick={() => void saveElement(element, { width: Math.min(70, element.width + 4), height: Math.min(65, element.height + 3) })}><Plus size={12} /></button><button type="button" aria-label="Duplicate piece" onClick={() => void duplicateElement(element)}><Copy size={12} /></button>{element.assetPath && element.elementType === 'photo' && <button type="button" aria-label="Make a photo sticker" onClick={() => void createElement('sticker', 'Photo sticker', element.assetPath)}><Heart size={12} /></button>}<button type="button" aria-label="Bring forward" onClick={() => void saveElement(element, { zIndex: Math.min(500, element.zIndex + 1) })}><ArrowUp size={12} /></button><button type="button" aria-label="Send backward" onClick={() => void saveElement(element, { zIndex: Math.max(0, element.zIndex - 1) })}><ArrowDown size={12} /></button><button type="button" aria-label="Remove piece" onClick={() => void deleteElement(element)}><Trash2 size={12} /></button></div>
                  {element.assetPath ? <><img className={`scrapbook-photo ${element.elementType === 'sticker' ? 'scrapbook-photo-sticker' : ''}`} src={photoUrl(element.assetPath)} alt={element.caption || (element.elementType === 'sticker' ? 'Photo sticker' : 'Personal scrapbook photo')} /><label className="sr-only" htmlFor={`caption-${element.id}`}>Photo caption</label><input id={`caption-${element.id}`} className="scrapbook-caption" defaultValue={element.caption} placeholder="Add a caption…" onBlur={(event) => void saveElement(element, { caption: event.target.value })} /></> : <textarea aria-label={`Edit ${element.content || element.elementType}`} className="scrapbook-element-content" defaultValue={element.content} key={`${element.id}-${element.content}`} onBlur={(event) => event.target.value !== element.content && void saveElement(element, { content: event.target.value })} />}
                </article>
              })}
            </div>}
            <div className="scrapbook-bottom-tools"><button className="quiet-action" type="button" onClick={() => void undo()} disabled={!undoStack.length}><Undo2 size={14} /> Undo</button><button className="quiet-action" type="button" onClick={() => void redo()} disabled={!redoStack.length}><Redo2 size={14} /> Redo</button><button className="quiet-action" type="button" onClick={() => void addPage()}><Plus size={14} /> Add page</button><button className="quiet-action" type="button" disabled={entryPages.length < 2} onClick={async () => { if (!page || entryPages.length < 2 || !window.confirm('Remove this scrapbook page and its decorations?')) return; try { await post(`/api/planner/pages/${page.id}`, 'DELETE'); setSelectedPageId(''); await mutate() } catch (deleteError) { setNotice(deleteError instanceof Error ? deleteError.message : 'This page could not be removed.') } }}><Trash2 size={14} /> Remove page</button></div>
          </>}
        </div>
      </div>
    </section>
  )
}
