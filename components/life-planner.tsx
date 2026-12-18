'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { JournalWorkspace } from '@/components/journal-workspace'
import { TaskManager } from '@/components/task-manager'
import { authClient } from '@/lib/auth-client'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  CircleDollarSign,
  Flower2,
  Goal,
  Heart,
  Leaf,
  Menu,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'

type PlannerSection = 'Overview' | 'Calendar' | 'Daily planner' | 'Tasks' | 'Monthly planner' | 'Goals' | 'Habits' | 'Finance' | 'Journal' | 'Settings'
type PlannerTask = { id: string; title: string; scheduledAt: string; completed: boolean }

const navItems: { label: PlannerSection; icon: typeof CalendarDays }[] = [
  { label: 'Overview', icon: Flower2 },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Daily planner', icon: Sun },
  { label: 'Tasks', icon: CheckSquare },
  { label: 'Monthly planner', icon: BookOpen },
  { label: 'Goals', icon: Goal },
  { label: 'Habits', icon: Heart },
  { label: 'Finance', icon: CircleDollarSign },
  { label: 'Journal', icon: BookOpen },
  { label: 'Settings', icon: Settings2 },
]

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function LifePlanner({ userName }: { userName: string }) {
  const [section, setSection] = useState<PlannerSection>('Overview')
  const [selectedDay, setSelectedDay] = useState(18)
  const [monthOffset, setMonthOffset] = useState(0)
  const { data: taskData } = useSWR<{ tasks: PlannerTask[] }>('/api/planner/tasks', async (url: string) => {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) throw new Error('Tasks unavailable')
    return response.json()
  })
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [plannerSearchTerm, setPlannerSearchTerm] = useState('')
  const [searchVersion, setSearchVersion] = useState(0)
  const [habits, setHabits] = useState(Array.from({ length: 21 }, (_, index) => index % 7 < (Math.floor(index / 7) === 1 ? 3 : 2)))
  const [preferences, setPreferences] = useState({ name: userName, week: 'Monday', word: 'Rooted' })
  const [preferencesSaved, setPreferencesSaved] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const monthDate = useMemo(() => new Date(2027, 0 + monthOffset, 1), [monthOffset])
  const month = monthNames[monthDate.getMonth()]
  const daysInMonth = new Date(2027, monthDate.getMonth() + 1, 0).getDate()
  const firstWeekday = new Date(2027, monthDate.getMonth(), 1).getDay()
  const displayDay = Math.min(selectedDay, daysInMonth)
  const selectedDate = new Date(2027, monthDate.getMonth(), displayDay)
  const calendarDate = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`
  const calendarTaskCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const task of taskData?.tasks ?? []) {
      const scheduledDate = new Date(task.scheduledAt)
      const key = `${scheduledDate.getFullYear()}-${String(scheduledDate.getMonth() + 1).padStart(2, '0')}-${String(scheduledDate.getDate()).padStart(2, '0')}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [taskData?.tasks])
  const tasksOnSelectedDate = (taskData?.tasks ?? []).filter((task) => {
    const scheduledDate = new Date(task.scheduledAt)
    return `${scheduledDate.getFullYear()}-${String(scheduledDate.getMonth() + 1).padStart(2, '0')}-${String(scheduledDate.getDate()).padStart(2, '0')}` === calendarDate
  })
  const dateLabel = selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()
  const weekdayLabel = selectedDate.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()
  const daySuffix = displayDay % 100 >= 11 && displayDay % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[displayDay % 10] || 'th')

  const changeSection = (next: PlannerSection) => {
    setSection(next)
    setMobileNavOpen(false)
  }

  const pageTitle = section === 'Overview' ? 'A life, well tended.' : section
  const greeting = section === 'Overview' ? 'Your year, gently in view' : `A thoughtful place for your ${section.toLowerCase()}`

  return (
    <main className="planner-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><Flower2 size={23} strokeWidth={1.3} /></div>
          <div><span className="brand-name">The Well Kept Year</span><span className="brand-caption">A life planner · 2027</span></div>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={18} /></button>
        </div>
        <div className="nav-label">YOUR PLANNER</div>
        <nav className="main-nav" aria-label="Planner sections">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-link ${section === label ? 'nav-link-active' : ''}`} onClick={() => changeSection(label)} aria-current={section === label ? 'page' : undefined}>
              <Icon size={17} strokeWidth={1.55} /><span>{label}</span>{label === 'Overview' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="small-cap">A NOTE TO SELF</span>
          <p>“How we spend our days is, of course, how we spend our lives.”</p>
          <span className="note-author">— Annie Dillard</span>
        </div>
        <button className="profile-button" onClick={() => changeSection('Settings')}>
          <span className="profile-avatar">{userName.trim().charAt(0).toUpperCase() || 'P'}</span><span className="profile-copy"><strong>{userName}</strong><small>My personal planner</small></span><ChevronDown size={15} />
        </button>
        <button className="sign-out-button" type="button" onClick={async () => { await authClient.signOut(); window.location.reload() }}>Sign out</button>
      </aside>

      {mobileNavOpen && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}

      <section className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>2027</span><span className="breadcrumb-slash">/</span><span>{section}</span></div>
          <div className="topbar-actions"><button className="search-trigger" aria-label="Search planner" onClick={() => setSearchOpen((open) => !open)}><Search size={17} /><span>Search</span><kbd className="font-mono">⌘ K</kbd></button><span className="topbar-divider" /><span className="today-label">{dateLabel}</span></div>
        </header>

        {searchOpen && <div className="search-panel"><Search size={16} /><label className="sr-only" htmlFor="planner-search">Search your planner</label><input id="planner-search" autoFocus value={plannerSearchTerm} placeholder="Search tasks or memories…" onChange={(event) => setPlannerSearchTerm(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false); if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229 && plannerSearchTerm.trim()) { event.preventDefault(); if (section !== 'Journal') changeSection('Tasks'); setSearchVersion((version) => version + 1); setSearchOpen(false) } }} /><button className="icon-button compact" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={15} /></button></div>}
        <div className="content-wrap">
          <div className="page-intro">
            <div><p className="eyebrow"><span className="eyebrow-rule" />{greeting}</p><h1 className="font-serif">{pageTitle}</h1><p className="intro-description">A quieter way to make room for what matters.</p></div>
            <button className="year-switcher" onClick={() => setMonthOffset((offset) => (offset + 1) % 12)}><span className="year-seal"><Leaf size={17} strokeWidth={1.4} /></span><span>YOUR YEAR</span><strong>2027</strong><ChevronDown size={14} /></button>
          </div>

          {section === 'Overview' || section === 'Daily planner' || section === 'Calendar' ? (
            <div className="planner-grid">
              <div className="primary-column">
                <article className="day-card paper-card">
                  <div className="day-card-top"><div><span className="small-cap">{weekdayLabel} · A DAY TO TEND TO</span><h2>{month} <span>{selectedDay}</span><sup>{daySuffix}</sup></h2></div><div className="weather-note"><Sun size={17} strokeWidth={1.5} /><span>Light finds a way</span></div></div>
                  <div className="calendar-heading"><button className="icon-button compact" aria-label="Previous month" onClick={() => setMonthOffset((offset) => (offset + 11) % 12)}><ArrowLeft size={16} /></button><span>{month} 2027</span><button className="icon-button compact" aria-label="Next month" onClick={() => setMonthOffset((offset) => (offset + 1) % 12)}><ArrowRight size={16} /></button></div>
                  <div className="calendar-grid" role="grid" aria-label={`${month} 2027 calendar`}>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <span key={`${day}-${index}`} className="weekday" role="columnheader">{day}</span>)}
                    {Array.from({ length: firstWeekday }, (_, index) => <span key={`blank-${index}`} className="calendar-empty" />)}
                    {Array.from({ length: daysInMonth }, (_, index) => {
                      const day = index + 1
                      const dateKey = `2027-${String(monthDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                      const taskCount = calendarTaskCounts.get(dateKey) ?? 0
                      const hasTasks = taskCount > 0
                      return <button key={day} role="gridcell" aria-label={`${month} ${day}, 2027${taskCount ? `, ${taskCount} tasks` : ''}`} aria-selected={selectedDay === day} onClick={() => { setSelectedDay(day); setSection('Daily planner') }} className={`calendar-day ${selectedDay === day ? 'calendar-day-selected' : ''} ${hasTasks ? 'calendar-day-marked' : ''}`}>{day}</button>
                    })}
                  </div>
                  <div className="calendar-legend"><span><i className="legend-dot" /> A day with a little something</span><button onClick={() => { setSelectedDay(18); setMonthOffset(0) }}>Today</button></div>
                  {tasksOnSelectedDate.length > 0 && <div className="calendar-task-list"><span className="small-cap">ON THIS DAY</span>{tasksOnSelectedDate.slice(0, 3).map((task) => <p key={task.id}>{task.completed ? '✓ ' : ''}{task.title}</p>)}{tasksOnSelectedDate.length > 3 && <span>+{tasksOnSelectedDate.length - 3} more</span>}</div>}
                </article>

                <TaskManager compact date={calendarDate} onViewAll={() => changeSection('Tasks')} />
              </div>

              <div className="secondary-column">
                <article className="intention-card paper-card"><div className="ornament-icon"><Flower2 size={21} strokeWidth={1.25} /></div><span className="small-cap">A THOUGHT FOR TODAY</span><p className="intention-quote">“Almost everything will work again if you unplug it for a few minutes, including you.”</p><span className="quote-author">— Anne Lamott</span><span className="intention-bottom-rule" /></article>
                <article className="focus-card paper-card"><div className="section-heading compact-heading"><div><span className="small-cap">YOUR NORTH STAR</span><h2>This season</h2></div><button className="icon-button compact" aria-label="Edit seasonal intention" onClick={() => changeSection('Goals')}><ArrowRight size={16} /></button></div><div className="focus-illustration" aria-hidden="true"><span className="fine-branch branch-one" /><span className="fine-branch branch-two" /><Leaf className="focus-leaf leaf-one" size={30} strokeWidth={1} /><Leaf className="focus-leaf leaf-two" size={25} strokeWidth={1} /><Leaf className="focus-leaf leaf-three" size={20} strokeWidth={1} /></div><p className="focus-title">Tend to what’s growing.</p><p className="focus-copy">Less rushing, more making. A little progress is still progress.</p><button className="text-action focus-action" onClick={() => changeSection('Goals')}>Visit your goals <ArrowRight size={14} /></button></article>
                <article className="reflection-card"><div className="reflection-heading"><span className="reflection-mark"><Sparkles size={16} strokeWidth={1.5} /></span><span className="small-cap">A MOMENT TO KEEP</span></div><button className="reflection-note-link" type="button" onClick={() => changeSection('Journal')}>Write a memory in your journal <ArrowRight size={14} /></button></article>
              </div>
            </div>
          ) : section === 'Tasks' ? (
            <TaskManager key={searchVersion} initialQuery={plannerSearchTerm} />
          ) : section === 'Monthly planner' ? (
            <article className="wide-card paper-card"><div className="section-heading"><div><span className="small-cap">THE MONTH, WITH ROOM TO BREATHE</span><h2>{month}, 2027</h2></div><div className="month-controls"><button className="icon-button compact" aria-label="Previous month" onClick={() => setMonthOffset((offset) => (offset + 11) % 12)}><ArrowLeft size={16} /></button><button className="icon-button compact" aria-label="Next month" onClick={() => setMonthOffset((offset) => (offset + 1) % 12)}><ArrowRight size={16} /></button></div></div><p className="section-lede">A little room for plans, and plenty of room for life.</p><div className="month-overview-grid">{['What I’m looking forward to', 'A promise to myself', 'Things to make room for', 'At month’s end, I hope…'].map((item) => <label className="monthly-prompt" key={item}><span className="small-cap">{item.toUpperCase()}</span><textarea rows={4} aria-label={item} placeholder="A few words, when you’re ready…" /></label>)}</div></article>
          ) : section === 'Goals' ? (
            <article className="wide-card paper-card"><span className="small-cap">GROW WITH INTENTION</span><h2 className="wide-title">What would feel meaningful?</h2><p className="section-lede">A few steady intentions, held lightly.</p><div className="goal-list">{[{ title: 'Create a home that feels like a deep breath', sub: 'HOME & EVERYDAY', amount: '3 of 8 small steps' }, { title: 'Make more room for my own work', sub: 'CREATIVITY', amount: '2 of 5 small steps' }, { title: 'Care for my body with kindness', sub: 'WELLBEING', amount: '4 of 10 small steps' }].map((goal) => <div className="goal-row" key={goal.title}><span className="goal-glyph"><Leaf size={18} strokeWidth={1.3} /></span><div className="goal-info"><span className="small-cap">{goal.sub}</span><h3>{goal.title}</h3><span className="goal-track"><i /></span></div><span className="goal-amount">{goal.amount}</span></div>)}</div><button className="primary-action" onClick={() => changeSection('Tasks')}><Plus size={15} /> Add an intention</button></article>
          ) : section === 'Habits' ? (
            <article className="wide-card paper-card"><span className="small-cap">SMALL THINGS, OFTEN</span><h2 className="wide-title">The rituals that hold you.</h2><p className="section-lede">Gentle repetition is its own kind of devotion.</p><div className="habit-table"><div className="habit-head"><span>YOUR RITUAL</span>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>{['A few pages before bed', 'Step outside before noon', 'Water before the second coffee'].map((habit, row) => <div className="habit-row" key={habit}><span>{habit}</span>{Array.from({ length: 7 }, (_, index) => <button key={index} aria-label={`${habit}, ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][index]}`} aria-pressed={habits[row * 7 + index]} onClick={() => setHabits((current) => current.map((checked, habitIndex) => habitIndex === row * 7 + index ? !checked : checked))} className={`habit-check ${habits[row * 7 + index] ? 'habit-check-done' : ''}`}><Check size={12} /></button>)}</div>)}</div></article>
          ) : section === 'Finance' ? (
            <article className="wide-card paper-card"><span className="small-cap">A CONSIDERED APPROACH</span><h2 className="wide-title">Money, with intention.</h2><p className="section-lede">A little clarity makes space for better choices.</p><div className="finance-grid"><div className="finance-tile"><span className="small-cap">SET ASIDE THIS MONTH</span><strong>$480</strong><span>of your $600 intention</span><div className="finance-track"><i /></div></div><div className="finance-tile"><span className="small-cap">ONE THING TO REMEMBER</span><p>Spend on what makes ordinary days feel a little more like yours.</p></div></div><div className="budget-row"><span>Home & everyday</span><span>$240 <i> / $300</i></span></div><div className="budget-row"><span>Future me</span><span>$160 <i> / $200</i></span></div><div className="budget-row"><span>Little pleasures</span><span>$80 <i> / $100</i></span></div></article>
          ) : section === 'Journal' ? (
            <JournalWorkspace key={searchVersion} initialQuery={plannerSearchTerm} />
          ) : (
            <article className="wide-card paper-card settings-card"><span className="small-cap">MAKE IT FEEL LIKE YOURS</span><h2 className="wide-title">A few gentle preferences.</h2><p className="section-lede">This is your space. Let it feel that way.</p><label className="setting-row"><span>Your name</span><input value={preferences.name} onChange={(event) => setPreferences((current) => ({ ...current, name: event.target.value }))} aria-label="Your name" /></label><label className="setting-row"><span>Week begins on</span><select value={preferences.week} onChange={(event) => setPreferences((current) => ({ ...current, week: event.target.value }))} aria-label="Week begins on"><option>Monday</option><option>Sunday</option></select></label><label className="setting-row"><span>A word for 2027</span><input value={preferences.word} onChange={(event) => setPreferences((current) => ({ ...current, word: event.target.value }))} aria-label="A word for 2027" /></label><button className="primary-action" onClick={() => setPreferencesSaved(true)}>{preferencesSaved ? 'Preferences saved' : 'Save preferences'} <Check size={15} /></button></article>
          )}

          <footer className="page-footer"><span>Made with care, for the life you’re living.</span><span>2027 <i>·</i> A year to come home to yourself</span></footer>
        </div>
      </section>
    </main>
  )
}
