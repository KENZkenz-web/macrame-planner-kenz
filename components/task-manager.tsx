'use client'

import { useMemo, useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { ArrowRight, Check, Circle, Pencil, Plus, Search, Trash2, X } from 'lucide-react'

type Task = {
  id: string
  title: string
  description: string
  notes: string
  scheduledAt: string
  priority: 'low' | 'medium' | 'high'
  recurrence: 'daily' | 'weekly' | 'monthly' | null
  categoryId: string | null
  completed: boolean
  completedAt: string | null
}
type Category = { id: string; name: string; color: string }
type TaskResponse = { tasks: Task[]; categories: Category[] }
type ViewName = 'Today' | 'Upcoming' | 'Completed' | 'Overdue' | 'Weekly' | 'Monthly' | 'All tasks'
type TaskDraft = { title: string; description: string; notes: string; scheduledAt: string; priority: Task['priority']; recurrence: Task['recurrence']; categoryId: string }

const fetcher = async (url: string): Promise<TaskResponse> => {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(response.status === 401 ? 'Sign in to load your tasks.' : 'Your tasks could not be loaded.')
  return response.json()
}
const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const toDateTimeInput = (value?: string) => {
  const date = value ? new Date(value) : new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}
const blankDraft = (): TaskDraft => ({ title: '', description: '', notes: '', scheduledAt: toDateTimeInput(), priority: 'medium', recurrence: null, categoryId: '' })
const viewNames: ViewName[] = ['Today', 'Upcoming', 'Completed', 'Overdue', 'Weekly', 'Monthly', 'All tasks']

function taskDate(task: Task) {
  return localDay(new Date(task.scheduledAt))
}

export function TaskManager({ compact = false, onViewAll, date, initialQuery = '' }: { compact?: boolean; onViewAll?: () => void; date?: string; initialQuery?: string }) {
  const { data, error, isLoading, mutate } = useSWR<TaskResponse>('/api/planner/tasks', fetcher)
  const [view, setView] = useState<ViewName>('Today')
  const [query, setQuery] = useState(initialQuery)
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [draft, setDraft] = useState<TaskDraft>(blankDraft)
  const [categoryName, setCategoryName] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)

  const tasks = data?.tasks ?? []
  const categories = data?.categories ?? []
  const today = localDay(new Date())
  const compactDay = date ?? today
  const startOfWeek = new Date()
  startOfWeek.setDate(startOfWeek.getDate() - ((startOfWeek.getDay() + 6) % 7))
  const weekStart = localDay(startOfWeek)
  const weekEndDate = new Date(startOfWeek)
  weekEndDate.setDate(weekEndDate.getDate() + 7)
  const weekEnd = localDay(weekEndDate)
  const monthStart = `${today.slice(0, 7)}-01`
  const nextMonthDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
  const nextMonth = localDay(nextMonthDate)

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const day = taskDate(task)
    if (compact && day !== compactDay) return false
    if (!compact) {
      if (view === 'Today' && day !== today) return false
      if (view === 'Upcoming' && (day <= today || task.completed)) return false
      if (view === 'Completed' && !task.completed) return false
      if (view === 'Overdue' && (day >= today || task.completed)) return false
      if (view === 'Weekly' && (day < weekStart || day >= weekEnd)) return false
      if (view === 'Monthly' && (day < monthStart || day >= nextMonth)) return false
    }
    if (dateFilter && day !== dateFilter) return false
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
    if (statusFilter === 'pending' && task.completed) return false
    if (statusFilter === 'completed' && !task.completed) return false
    if (categoryFilter !== 'all' && task.categoryId !== categoryFilter) return false
    const normalizedQuery = query.trim().toLowerCase()
    return !normalizedQuery || `${task.title} ${task.description} ${task.notes}`.toLowerCase().includes(normalizedQuery)
  }).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)), [tasks, compact, compactDay, today, view, weekStart, weekEnd, monthStart, nextMonth, dateFilter, priorityFilter, statusFilter, categoryFilter, query])

  const completedToday = tasks.filter((task) => taskDate(task) === today && task.completed).length
  const scheduledToday = tasks.filter((task) => taskDate(task) === today).length
  const weekTasks = tasks.filter((task) => taskDate(task) >= weekStart && taskDate(task) < weekEnd)
  const monthTasks = tasks.filter((task) => taskDate(task) >= monthStart && taskDate(task) < nextMonth)
  const summary = [
    { label: 'All tasks', value: tasks.length },
    { label: 'Completed', value: tasks.filter((task) => task.completed).length },
    { label: 'Still to tend', value: tasks.filter((task) => !task.completed).length },
    { label: 'Today complete', value: `${scheduledToday ? Math.round(completedToday / scheduledToday * 100) : 0}%` },
    { label: 'This week', value: `${weekTasks.filter((task) => task.completed).length}/${weekTasks.length}` },
    { label: 'This month', value: `${monthTasks.filter((task) => task.completed).length}/${monthTasks.length}` },
  ]

  async function request(url: string, method: string, payload?: unknown) {
    const response = await fetch(url, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      throw new Error(body?.error || 'That change could not be saved.')
    }
    return response.status === 204 ? null : response.json()
  }

  function openNewTask() {
    setEditing(null)
    setDraft(blankDraft())
    setShowForm(true)
    setNotice('')
  }

  function openEditTask(task: Task) {
    setEditing(task)
    setDraft({
      title: task.title,
      description: task.description,
      notes: task.notes,
      scheduledAt: toDateTimeInput(task.scheduledAt),
      priority: task.priority,
      recurrence: task.recurrence,
      categoryId: task.categoryId ?? '',
    })
    setShowForm(true)
    setNotice('')
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setNotice('')
    try {
      const payload = { ...draft, categoryId: draft.categoryId || null, scheduledAt: new Date(draft.scheduledAt).toISOString() }
      await request(editing ? `/api/planner/tasks/${editing.id}` : '/api/planner/tasks', editing ? 'PATCH' : 'POST', payload)
      await mutate()
      setShowForm(false)
      setEditing(null)
      setDraft(blankDraft())
    } catch (saveError) {
      setNotice(saveError instanceof Error ? saveError.message : 'That change could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleTask(task: Task) {
    setNotice('')
    try {
      await request(`/api/planner/tasks/${task.id}`, 'PATCH', { completed: !task.completed })
      await mutate()
    } catch (toggleError) {
      setNotice(toggleError instanceof Error ? toggleError.message : 'That task could not be updated.')
    }
  }

  async function deleteTask(task: Task) {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return
    setNotice('')
    try {
      await request(`/api/planner/tasks/${task.id}`, 'DELETE')
      await mutate()
    } catch (deleteError) {
      setNotice(deleteError instanceof Error ? deleteError.message : 'That task could not be deleted.')
    }
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = categoryName.trim()
    if (!name) return
    setNotice('')
    try {
      await request('/api/planner/categories', 'POST', { name })
      setCategoryName('')
      await mutate()
    } catch (categoryError) {
      setNotice(categoryError instanceof Error ? categoryError.message : 'That category could not be saved.')
    }
  }

  return (
    <section className={`task-manager ${compact ? 'task-manager-compact' : ''}`} aria-label="Task management">
      <div className="task-manager-heading">
        <div>
          <span className="small-cap">A GENTLE RHYTHM</span>
          <h2>{compact ? 'Today, in its own time' : 'Tasks, with room to breathe'}</h2>
          {!compact && <p className="section-lede">Keep the small promises that make a life feel like yours.</p>}
        </div>
        <button className="primary-action task-add-button" type="button" onClick={openNewTask}><Plus size={15} /> Add a task</button>
      </div>

      {data && <div className="task-stat-grid" aria-label="Task productivity summary">
        {summary.map((item) => <div className="task-stat" key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}
      </div>}

      {!compact && <>
        <div className="task-view-tabs" aria-label="Task views">
          {viewNames.map((name) => <button key={name} className={view === name ? 'task-view-active' : ''} type="button" aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}
        </div>
        <div className="task-filters">
          <label className="task-search"><Search size={15} /><span className="sr-only">Search tasks</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a task…" /></label>
          <label><span className="sr-only">Filter by date</span><input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>
          <label><span className="sr-only">Filter by priority</span><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="all">Every priority</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select></label>
          <label><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Every status</option><option value="pending">Pending</option><option value="completed">Completed</option></select></label>
          <label><span className="sr-only">Filter by category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Every category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        </div>
        <form className="category-form" onSubmit={createCategory}><label className="sr-only" htmlFor="new-category">Create a category</label><input id="new-category" maxLength={64} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Create a category…" /><button type="submit" aria-label="Save category"><Plus size={15} /></button></form>
      </>}

      {showForm && <form className="task-editor" onSubmit={saveTask}>
        <div className="task-editor-heading"><h3>{editing ? 'Tend to this task' : 'Make room for something'}</h3><button className="icon-button compact" type="button" aria-label="Close task editor" onClick={() => setShowForm(false)}><X size={15} /></button></div>
        <label>Task title<input required maxLength={180} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="What would you like to make room for?" /></label>
        <label>Description<textarea maxLength={4000} rows={2} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} placeholder="A little more context, if you like…" /></label>
        <div className="task-editor-fields">
          <label>Date & time<input required type="datetime-local" value={draft.scheduledAt} onChange={(event) => setDraft((current) => ({ ...current, scheduledAt: event.target.value }))} /></label>
          <label>Priority<select value={draft.priority} onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.value as Task['priority'] }))}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
          <label>Category<select value={draft.categoryId} onChange={(event) => setDraft((current) => ({ ...current, categoryId: event.target.value }))}><option value="">No category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label>Repeat<select value={draft.recurrence ?? ''} onChange={(event) => setDraft((current) => ({ ...current, recurrence: (event.target.value || null) as Task['recurrence'] }))}><option value="">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
        </div>
        <label>Notes<textarea maxLength={4000} rows={2} value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} placeholder="Keep a note for later…" /></label>
        {notice && <p className="task-notice" role="alert">{notice}</p>}
        <div className="task-editor-actions"><button className="primary-action" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add to my tasks'}</button><button className="quiet-action" type="button" onClick={() => setShowForm(false)}>Cancel</button></div>
      </form>}

      {error && <p className="task-notice" role="alert">{error.message}</p>}
      {notice && !showForm && <p className="task-notice" role="alert">{notice}</p>}
      {isLoading ? <p className="planner-loading">Gathering your tasks…</p> : visibleTasks.length === 0 ? <div className="task-empty"><Circle size={21} /><h3>{compact ? 'A little open space.' : 'Nothing here just yet.'}</h3><p>{compact ? 'Add a task whenever you are ready.' : 'Change the view or add a task to begin.'}</p></div> : <ul className="task-list task-manager-list">
        {visibleTasks.slice(0, compact ? 4 : undefined).map((task) => {
          const category = categories.find((item) => item.id === task.categoryId)
          return <li key={task.id} className={`task-row task-manager-row ${task.completed ? 'task-done' : ''}`}>
            <button className="task-check" aria-label={`${task.completed ? 'Restore' : 'Complete'}: ${task.title}`} aria-pressed={task.completed} onClick={() => void toggleTask(task)}><Check size={13} /></button>
            <div className="task-main"><span className="task-label">{task.title}</span><span className="task-details">{new Date(task.scheduledAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}{category ? ` · ${category.name}` : ''} · {task.priority} priority{task.recurrence ? ` · ${task.recurrence}` : ''}</span>{task.description && <p className="task-description">{task.description}</p>}{task.notes && <p className="task-note-text">Note: {task.notes}</p>}</div>
            <div className="task-actions"><button className="icon-button compact" type="button" aria-label={`Edit ${task.title}`} onClick={() => openEditTask(task)}><Pencil size={14} /></button><button className="icon-button compact" type="button" aria-label={`Delete ${task.title}`} onClick={() => void deleteTask(task)}><Trash2 size={14} /></button></div>
          </li>
        })}
      </ul>}
      {compact && <button className="view-all-action" type="button" onClick={onViewAll}>Open task list <ArrowRight size={14} /></button>}
    </section>
  )
}
