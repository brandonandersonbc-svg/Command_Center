"use client"

import { useState, useEffect, useCallback, useRef, useMemo, Suspense } from "react"
import {
  CheckSquare, Plus, Search, Circle, CheckCircle, Star, Pin, PinOff,
  Calendar, Clock, ChevronDown, ChevronRight, Trash2, Edit3, X,
  AlertTriangle, Loader2, LayoutList, Columns3, CalendarDays,
  ArrowUp, ArrowDown, Repeat, Filter, Sun,
} from "lucide-react"

interface Task {
  id: string; title: string; description: string | null; status: string
  priority: string; dueDate: string | null; dueTime: string | null
  category: string | null; tags: string | null; parentId: string | null
  subtasks: string | null; isRecurring: number; recurrence: string | null
  recurrenceEnd: string | null; isPinned: number; isMyDay: number
  sortOrder: number; completedAt: string | null; notes: string | null
  createdAt: string; updatedAt: string | null
}

interface Summary {
  total: number; todo: number; inProgress: number; blocked: number
  completed: number; overdue: number; dueToday: number; dueThisWeek: number
  completedThisWeek: number; myDay: number
}

const PRIORITY: Record<string, { label: string; color: string; bg: string; border: string; sort: number }> = {
  URGENT: { label: "Urgent", color: "text-[#DC2626]", bg: "bg-[#DC2626]/15", border: "border-l-[#DC2626]", sort: 0 },
  HIGH: { label: "High", color: "text-[#D97706]", bg: "bg-[#D97706]/15", border: "border-l-[#D97706]", sort: 1 },
  MEDIUM: { label: "Medium", color: "text-[#2563EB]", bg: "bg-[#2563EB]/15", border: "border-l-[#2563EB]", sort: 2 },
  LOW: { label: "Low", color: "text-[#A0A0A0]", bg: "bg-[#A0A0A0]/15", border: "border-l-[#555]", sort: 3 },
}

const STATUS: Record<string, { label: string; color: string; bg: string }> = {
  TODO: { label: "To Do", color: "text-[#A0A0A0]", bg: "bg-[#A0A0A0]/15" },
  IN_PROGRESS: { label: "In Progress", color: "text-[#2563EB]", bg: "bg-[#2563EB]/15" },
  BLOCKED: { label: "Blocked", color: "text-[#DC2626]", bg: "bg-[#DC2626]/15" },
  COMPLETED: { label: "Completed", color: "text-[#16A34A]", bg: "bg-[#16A34A]/15" },
}

const CATEGORIES = [
  { key: "Work", color: "#2563EB" },
  { key: "Personal", color: "#16A34A" },
  { key: "School", color: "#7C3AED" },
  { key: "Fitness", color: "#D97706" },
  { key: "Finance", color: "#16A34A" },
  { key: "Health", color: "#DC2626" },
  { key: "Home", color: "#0EA5E9" },
]

const RECURRENCE_OPTIONS = [
  { value: "", label: "None" },
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
]

function todayStr() { return new Date().toISOString().slice(0, 10) }

function parseNaturalDate(text: string): { title: string; dueDate: string | null; priority: string | null } {
  let title = text
  let dueDate: string | null = null
  let priority: string | null = null

  const now = new Date()
  const datePatterns: [RegExp, (...args: any[]) => string][] = [
    [/\btomorrow\b/i, () => { const d = new Date(now); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10) }],
    [/\btoday\b/i, () => now.toISOString().slice(0, 10)],
    [/\bnext week\b/i, () => { const d = new Date(now); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10) }],
    [/\bnext month\b/i, () => { const d = new Date(now); d.setMonth(d.getMonth() + 1); return d.toISOString().slice(0, 10) }],
    [/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, () => {
      const m = text.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i)
      const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
      const target = days.indexOf((m?.[0] || "monday").toLowerCase())
      const d = new Date(now)
      const diff = (target - d.getDay() + 7) % 7 || 7
      d.setDate(d.getDate() + diff)
      return d.toISOString().slice(0, 10)
    }],
  ]

  for (const [pattern, getDate] of datePatterns) {
    const m = title.match(pattern)
    if (m) {
      dueDate = getDate()
      title = title.replace(pattern, "").replace(/\s+/g, " ").replace(/\bby\b\s*$/i, "").trim()
      break
    }
  }

  if (/\burgent\b/i.test(title)) { priority = "URGENT"; title = title.replace(/\burgent\b/i, "").trim() }
  else if (/\bhigh\s*priority\b/i.test(title)) { priority = "HIGH"; title = title.replace(/\bhigh\s*priority\b/i, "").trim() }

  return { title, dueDate, priority }
}

function dueLabel(dueDate: string | null, status: string) {
  if (!dueDate || ["COMPLETED", "CANCELLED"].includes(status)) return null
  const t = todayStr()
  const diff = Math.ceil((new Date(dueDate + "T23:59:59").getTime() - Date.now()) / 86400000)
  if (diff < 0) return { text: `${Math.abs(diff)}d overdue`, color: "text-[#DC2626]", pulse: true }
  if (diff === 0) return { text: "Due today", color: "text-[#D97706]", pulse: false }
  if (diff <= 3) return { text: `${diff}d left`, color: "text-[#D97706]", pulse: false }
  if (diff <= 7) return { text: `${diff}d left`, color: "text-[#2563EB]", pulse: false }
  return { text: new Date(dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }), color: "text-[#A0A0A0]", pulse: false }
}

export default function TasksPageWrapper() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" /></div>
  return <TasksPage />
}

function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [summary, setSummary] = useState<Summary>({ total: 0, todo: 0, inProgress: 0, blocked: 0, completed: 0, overdue: 0, dueToday: 0, dueThisWeek: 0, completedThisWeek: 0, myDay: 0 })
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<"list" | "board" | "calendar">("list")
  const [filter, setFilter] = useState<"all" | "myDay" | "today" | "upcoming" | "overdue" | "completed">("all")
  const [statusFilter, setStatusFilter] = useState("")
  const [priorityFilter, setPriorityFilter] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [search, setSearch] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [quickAdd, setQuickAdd] = useState("")
  const [showAddForm, setShowAddForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [completingId, setCompletingId] = useState<string | null>(null)
  const quickAddRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    title: "", description: "", priority: "MEDIUM", dueDate: "", dueTime: "",
    category: "", tags: "", notes: "", recurrence: "", isPinned: false, isMyDay: false,
    subtasks: [] as { text: string; done: boolean }[],
  })
  const [newSubtask, setNewSubtask] = useState("")

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      let url = "/api/tasks?"
      if (filter === "myDay") url += "myDay=true&"
      else if (filter === "today") url += `due=today&`
      else if (filter === "upcoming") url += `due=upcoming&`
      else if (filter === "overdue") url += `overdue=true&`
      else if (filter === "completed") url += `status=COMPLETED&`

      if (statusFilter && filter !== "completed") url += `status=${statusFilter}&`
      if (priorityFilter) url += `priority=${priorityFilter}&`
      if (categoryFilter) url += `category=${encodeURIComponent(categoryFilter)}&`
      if (search) url += `search=${encodeURIComponent(search)}&`

      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        setTasks(data.tasks || [])
        setSummary(data.summary || summary)
      }
    } catch {}
    setLoading(false)
  }, [filter, statusFilter, priorityFilter, categoryFilter, search])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const handleQuickAdd = async () => {
    if (!quickAdd.trim()) return
    const parsed = parseNaturalDate(quickAdd)
    setSaving(true)
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: parsed.title, dueDate: parsed.dueDate, priority: parsed.priority || "MEDIUM" }),
    })
    setQuickAdd("")
    fetchTasks()
    setSaving(false)
    quickAddRef.current?.focus()
  }

  const handleCreate = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        isPinned: form.isPinned ? 1 : 0,
        isMyDay: form.isMyDay ? 1 : 0,
        isRecurring: form.recurrence ? 1 : 0,
        subtasks: form.subtasks.length > 0 ? form.subtasks : null,
      }),
    })
    setShowAddForm(false)
    setForm({ title: "", description: "", priority: "MEDIUM", dueDate: "", dueTime: "", category: "", tags: "", notes: "", recurrence: "", isPinned: false, isMyDay: false, subtasks: [] })
    fetchTasks()
    setSaving(false)
  }

  const updateTask = async (id: string, updates: Record<string, any>) => {
    if (updates.status === "COMPLETED") setCompletingId(id)
    await fetch("/api/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    })
    fetchTasks()
    if (updates.status === "COMPLETED") setTimeout(() => setCompletingId(null), 800)
  }

  const deleteTask = async (id: string) => {
    await fetch(`/api/tasks?id=${id}`, { method: "DELETE" })
    setExpandedId(null)
    fetchTasks()
  }

  const toggleSubtask = async (task: Task, idx: number) => {
    try {
      const subs = JSON.parse(task.subtasks || "[]")
      subs[idx].done = !subs[idx].done
      await updateTask(task.id, { subtasks: subs })
    } catch {}
  }

  // Sort: pinned first, then by priority, then due date
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return b.isPinned - a.isPinned
    if (a.status === "COMPLETED" && b.status !== "COMPLETED") return 1
    if (a.status !== "COMPLETED" && b.status === "COMPLETED") return -1
    const pa = PRIORITY[a.priority]?.sort ?? 2
    const pb = PRIORITY[b.priority]?.sort ?? 2
    if (pa !== pb) return pa - pb
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
    if (a.dueDate) return -1
    if (b.dueDate) return 1
    return 0
  })

  // Calendar view data
  const [calendarMonth] = useState(() => new Date())
  const calendarDays = useMemo(() => Array.from({ length: 35 }, (_, i) => {
    const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)
    const startDay = first.getDay()
    const d = new Date(first)
    d.setDate(1 - startDay + i)
    return d
  }), [calendarMonth])

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
            <CheckSquare className="w-7 h-7 text-[#7C3AED]" />Tasks
          </h1>
          <p className="text-sm text-[#A0A0A0] mt-1">Your personal command center to-do list</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View Toggle */}
          {[
            { key: "list" as const, icon: LayoutList, label: "List" },
            { key: "board" as const, icon: Columns3, label: "Board" },
            { key: "calendar" as const, icon: CalendarDays, label: "Calendar" },
          ].map(v => (
            <button key={v.key} onClick={() => setView(v.key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                view === v.key ? "bg-[#7C3AED] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D] hover:text-[#F5F5F5]"
              }`}>
              <v.icon className="w-3.5 h-3.5" />{v.label}
            </button>
          ))}
          <button onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#7C3AED] text-white rounded-lg text-xs font-medium hover:bg-[#6D28D9] transition-colors">
            <Plus className="w-4 h-4" />New Task
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
        {[
          { label: "Total", value: summary.total, color: "text-[#F5F5F5]" },
          { label: "Due Today", value: summary.dueToday, color: summary.dueToday > 0 ? "text-[#D97706]" : "text-[#F5F5F5]" },
          { label: "Overdue", value: summary.overdue, color: summary.overdue > 0 ? "text-[#DC2626]" : "text-[#F5F5F5]" },
          { label: "In Progress", value: summary.inProgress, color: "text-[#2563EB]" },
          { label: "Done This Week", value: summary.completedThisWeek, color: "text-[#16A34A]" },
        ].map(s => (
          <div key={s.label} className="bg-[#1A1A1A] rounded-lg border border-[#2D2D2D] p-3 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[9px] text-[#A0A0A0] uppercase tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Add */}
      <div className="mb-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Plus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
            <input
              ref={quickAddRef}
              value={quickAdd}
              onChange={e => setQuickAdd(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleQuickAdd()}
              placeholder='Add a task... try "Buy groceries tomorrow" or "Call doctor urgent"'
              className="w-full pl-10 pr-4 py-3 bg-[#1A1A1A] border border-[#2D2D2D] rounded-xl text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none focus:border-[#7C3AED] transition-colors"
            />
          </div>
          {quickAdd.trim() && (
            <button onClick={handleQuickAdd} disabled={saving}
              className="px-4 py-3 bg-[#7C3AED] text-white rounded-xl text-sm font-medium hover:bg-[#6D28D9] disabled:opacity-50 transition-colors">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add"}
            </button>
          )}
        </div>
      </div>

      {/* Smart Filters */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-hide">
        {[
          { key: "all" as const, label: "All", count: summary.total },
          { key: "myDay" as const, label: "My Day", count: summary.myDay, icon: Sun },
          { key: "today" as const, label: "Today", count: summary.dueToday },
          { key: "upcoming" as const, label: "Upcoming", count: summary.dueThisWeek },
          { key: "overdue" as const, label: "Overdue", count: summary.overdue },
          { key: "completed" as const, label: "Completed", count: summary.completedThisWeek },
        ].map(f => (
          <button key={f.key} onClick={() => { setFilter(f.key); setStatusFilter(""); setPriorityFilter(""); setCategoryFilter("") }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              filter === f.key ? "bg-[#7C3AED] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D] hover:text-[#F5F5F5]"
            }`}>
            {f.icon && <f.icon className="w-3 h-3" />}
            {f.label}
            {f.count > 0 && <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-white/10">{f.count}</span>}
          </button>
        ))}
      </div>

      {/* Search + Category Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks..."
            className="w-full pl-10 pr-4 py-2 bg-[#1A1A1A] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none focus:border-[#7C3AED]" />
        </div>
        <div className="flex gap-1 flex-wrap">
          {CATEGORIES.map(c => (
            <button key={c.key} onClick={() => setCategoryFilter(categoryFilter === c.key ? "" : c.key)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
                categoryFilter === c.key ? "text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D] hover:text-[#F5F5F5]"
              }`}
              style={categoryFilter === c.key ? { backgroundColor: c.color } : {}}>
              {c.key}
            </button>
          ))}
        </div>
      </div>

      {/* Add Task Form */}
      {showAddForm && (
        <div className="bg-[#1A1A1A] rounded-xl border border-[#7C3AED]/30 p-5 mb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F5F5F5]">New Task</h3>
            <button onClick={() => setShowAddForm(false)} className="p-1 text-[#A0A0A0] hover:text-[#F5F5F5]"><X className="w-4 h-4" /></button>
          </div>
          <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Task title *"
            className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#7C3AED]" />
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description..."
            rows={2} className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] resize-none focus:outline-none focus:border-[#7C3AED]" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] text-[#A0A0A0] uppercase block mb-1">Priority</label>
              <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">
                <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-[#A0A0A0] uppercase block mb-1">Due Date</label>
              <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] [color-scheme:dark]" />
            </div>
            <div>
              <label className="text-[10px] text-[#A0A0A0] uppercase block mb-1">Category</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">
                <option value="">None</option>
                {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.key}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-[#A0A0A0] uppercase block mb-1">Recurrence</label>
              <select value={form.recurrence} onChange={e => setForm({ ...form, recurrence: e.target.value })}
                className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">
                {RECURRENCE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
          </div>
          <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Notes..."
            rows={2} className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] resize-none focus:outline-none focus:border-[#7C3AED]" />
          {/* Subtasks */}
          <div>
            <label className="text-[10px] text-[#A0A0A0] uppercase block mb-1">Subtasks</label>
            {form.subtasks.map((s, i) => (
              <div key={i} className="flex items-center gap-2 mb-1">
                <span className="text-xs text-[#F5F5F5] flex-1">{s.text}</span>
                <button onClick={() => setForm({ ...form, subtasks: form.subtasks.filter((_, j) => j !== i) })} className="text-[#555] hover:text-[#DC2626]"><X className="w-3 h-3" /></button>
              </div>
            ))}
            <div className="flex gap-2">
              <input value={newSubtask} onChange={e => setNewSubtask(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && newSubtask.trim()) { setForm({ ...form, subtasks: [...form.subtasks, { text: newSubtask.trim(), done: false }] }); setNewSubtask("") } }}
                placeholder="Add subtask..." className="flex-1 px-3 py-1.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-xs text-[#F5F5F5]" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-[#A0A0A0] cursor-pointer">
              <input type="checkbox" checked={form.isPinned} onChange={e => setForm({ ...form, isPinned: e.target.checked })} className="rounded" />
              <Pin className="w-3 h-3" />Pin to top
            </label>
            <label className="flex items-center gap-2 text-xs text-[#A0A0A0] cursor-pointer">
              <input type="checkbox" checked={form.isMyDay} onChange={e => setForm({ ...form, isMyDay: e.target.checked })} className="rounded" />
              <Star className="w-3 h-3" />My Day
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowAddForm(false)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm hover:text-[#F5F5F5]">Cancel</button>
            <button onClick={handleCreate} disabled={!form.title.trim() || saving}
              className="px-4 py-2 bg-[#7C3AED] text-white rounded-lg text-sm font-medium hover:bg-[#6D28D9] disabled:opacity-40">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Task"}
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" /></div>
      ) : view === "list" ? (
        /* ═══ LIST VIEW ═══ */
        <div className="space-y-1.5">
          {sortedTasks.length === 0 ? (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
              <CheckSquare className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
              <p className="text-[#F5F5F5] font-medium">No tasks</p>
              <p className="text-sm text-[#A0A0A0] mt-1">Add your first task above</p>
            </div>
          ) : sortedTasks.map(task => {
            const pc = PRIORITY[task.priority] || PRIORITY.MEDIUM
            const sc = STATUS[task.status] || STATUS.TODO
            const dl = dueLabel(task.dueDate, task.status)
            const isExpanded = expandedId === task.id
            const isCompleting = completingId === task.id
            let subtaskList: { text: string; done: boolean }[] = []
            try { subtaskList = JSON.parse(task.subtasks || "[]") } catch {}
            const subtaskDone = subtaskList.filter(s => s.done).length
            const catColor = CATEGORIES.find(c => c.key === task.category)?.color

            return (
              <div key={task.id}
                className={`bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] border-l-[3px] ${pc.border} overflow-hidden transition-all duration-200 hover:border-[#3D3D3D] ${
                  isCompleting ? "opacity-50 scale-[0.98]" : ""
                } ${task.status === "COMPLETED" ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-3 p-3 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : task.id)}>
                  {/* Complete toggle */}
                  <button onClick={e => { e.stopPropagation(); updateTask(task.id, { status: task.status === "COMPLETED" ? "TODO" : "COMPLETED" }) }}
                    className="mt-0.5 shrink-0 transition-transform duration-200 hover:scale-110">
                    {task.status === "COMPLETED"
                      ? <CheckCircle className="w-5 h-5 text-[#16A34A]" />
                      : <Circle className="w-5 h-5 text-[#555] hover:text-[#7C3AED]" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-medium ${task.status === "COMPLETED" ? "line-through text-[#555]" : "text-[#F5F5F5]"}`}>{task.title}</span>
                      {task.isPinned === 1 && <Pin className="w-3 h-3 text-[#D97706]" />}
                      {task.isMyDay === 1 && <Star className="w-3 h-3 text-[#D97706] fill-[#D97706]" />}
                      {task.isRecurring === 1 && <Repeat className="w-3 h-3 text-[#7C3AED]" />}
                      {catColor && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: catColor }} />}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${pc.bg} ${pc.color}`}>{pc.label}</span>
                      {task.category && <span className="text-[10px] text-[#A0A0A0]">{task.category}</span>}
                      {dl && <span className={`text-[10px] ${dl.color} ${dl.pulse ? "animate-pulse" : ""}`}>{dl.text}</span>}
                      {subtaskList.length > 0 && (
                        <span className="text-[10px] text-[#A0A0A0]">{subtaskDone}/{subtaskList.length} subtasks</span>
                      )}
                    </div>
                  </div>

                  <ChevronDown className={`w-4 h-4 text-[#555] shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </div>

                {/* Expanded Detail */}
                {isExpanded && (
                  <div className="border-t border-[#2D2D2D] p-4 space-y-3">
                    {task.description && <p className="text-sm text-[#A0A0A0]">{task.description}</p>}

                    {/* Subtasks */}
                    {subtaskList.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <p className="text-[10px] text-[#A0A0A0] uppercase tracking-wider">Subtasks</p>
                          <div className="flex-1 h-1.5 bg-[#2D2D2D] rounded-full overflow-hidden">
                            <div className="h-full bg-[#16A34A] rounded-full transition-all" style={{ width: `${subtaskList.length > 0 ? (subtaskDone / subtaskList.length) * 100 : 0}%` }} />
                          </div>
                          <span className="text-[10px] text-[#A0A0A0]">{subtaskDone}/{subtaskList.length}</span>
                        </div>
                        {subtaskList.map((sub, i) => (
                          <div key={i} className="flex items-center gap-2 py-1 cursor-pointer hover:bg-[#2D2D2D]/30 rounded px-2 -mx-2"
                            onClick={() => toggleSubtask(task, i)}>
                            {sub.done ? <CheckCircle className="w-3.5 h-3.5 text-[#16A34A]" /> : <Circle className="w-3.5 h-3.5 text-[#555]" />}
                            <span className={`text-xs ${sub.done ? "line-through text-[#555]" : "text-[#F5F5F5]"}`}>{sub.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {task.notes && (
                      <div>
                        <p className="text-[10px] text-[#A0A0A0] uppercase tracking-wider mb-1">Notes</p>
                        <p className="text-xs text-[#A0A0A0] whitespace-pre-wrap">{task.notes}</p>
                      </div>
                    )}

                    {/* Meta */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px]">
                      <div><span className="text-[#555]">Created</span><br /><span className="text-[#A0A0A0]">{new Date(task.createdAt).toLocaleDateString()}</span></div>
                      {task.dueDate && <div><span className="text-[#555]">Due</span><br /><span className="text-[#A0A0A0]">{new Date(task.dueDate).toLocaleDateString()}{task.dueTime ? ` ${task.dueTime}` : ""}</span></div>}
                      {task.completedAt && <div><span className="text-[#555]">Completed</span><br /><span className="text-[#16A34A]">{new Date(task.completedAt).toLocaleDateString()}</span></div>}
                      {task.recurrence && <div><span className="text-[#555]">Repeats</span><br /><span className="text-[#7C3AED]">{task.recurrence.toLowerCase()}</span></div>}
                    </div>

                    {/* Status Actions */}
                    <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[#2D2D2D]">
                      <span className="text-[10px] text-[#555] mr-1">Status:</span>
                      {["TODO", "IN_PROGRESS", "BLOCKED", "COMPLETED"].map(s => {
                        const cfg = STATUS[s]
                        return (
                          <button key={s} onClick={() => updateTask(task.id, { status: s })}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                              task.status === s ? `${cfg.bg} ${cfg.color} ring-1 ring-current` : "bg-[#2D2D2D] text-[#A0A0A0] hover:text-[#F5F5F5]"
                            }`}>{cfg.label}</button>
                        )
                      })}
                      <div className="flex-1" />
                      <button onClick={() => updateTask(task.id, { isPinned: task.isPinned ? 0 : 1 })}
                        className={`p-1.5 rounded-lg transition-colors ${task.isPinned ? "text-[#D97706]" : "text-[#555] hover:text-[#D97706]"}`}>
                        {task.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                      </button>
                      <button onClick={() => updateTask(task.id, { isMyDay: task.isMyDay ? 0 : 1 })}
                        className={`p-1.5 rounded-lg transition-colors ${task.isMyDay ? "text-[#D97706]" : "text-[#555] hover:text-[#D97706]"}`}>
                        <Star className={`w-3.5 h-3.5 ${task.isMyDay ? "fill-[#D97706]" : ""}`} />
                      </button>
                      <button onClick={() => deleteTask(task.id)} className="p-1.5 rounded-lg text-[#555] hover:text-[#DC2626]">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : view === "board" ? (
        /* ═══ BOARD VIEW (Kanban) ═══ */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {["TODO", "IN_PROGRESS", "BLOCKED", "COMPLETED"].map(status => {
            const cfg = STATUS[status]
            const statusTasks = sortedTasks.filter(t => t.status === status)
            return (
              <div key={status} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
                <div className="px-3 py-2.5 border-b border-[#2D2D2D] flex items-center justify-between">
                  <span className={`text-xs font-semibold ${cfg.color}`}>{cfg.label}</span>
                  <span className="text-[10px] text-[#555] bg-[#2D2D2D] px-1.5 py-0.5 rounded-full">{statusTasks.length}</span>
                </div>
                <div className="p-2 space-y-1.5 max-h-[60vh] overflow-y-auto">
                  {statusTasks.length === 0 ? (
                    <p className="text-[10px] text-[#555] text-center py-4">No tasks</p>
                  ) : statusTasks.map(task => {
                    const pc = PRIORITY[task.priority] || PRIORITY.MEDIUM
                    const dl = dueLabel(task.dueDate, task.status)
                    return (
                      <div key={task.id}
                        className={`bg-[#0D0D0D] rounded-lg border border-[#2D2D2D] border-l-2 ${pc.border} p-2.5 cursor-pointer hover:border-[#3D3D3D] transition-colors`}
                        onClick={() => { setView("list"); setExpandedId(task.id) }}>
                        <p className={`text-xs font-medium ${task.status === "COMPLETED" ? "line-through text-[#555]" : "text-[#F5F5F5]"}`}>{task.title}</p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className={`text-[8px] px-1 py-0.5 rounded ${pc.bg} ${pc.color}`}>{pc.label}</span>
                          {task.category && <span className="text-[8px] text-[#555]">{task.category}</span>}
                          {dl && <span className={`text-[8px] ${dl.color}`}>{dl.text}</span>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* ═══ CALENDAR VIEW ═══ */
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2D2D2D]">
            <h3 className="text-sm font-semibold text-[#F5F5F5]">
              {calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h3>
          </div>
          <div className="grid grid-cols-7 text-center">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
              <div key={d} className="py-2 text-[10px] text-[#555] font-medium border-b border-[#2D2D2D]">{d}</div>
            ))}
            {calendarDays.map((day, i) => {
              const dateStr = day.toISOString().slice(0, 10)
              const isToday = dateStr === todayStr()
              const isCurrentMonth = day.getMonth() === calendarMonth.getMonth()
              const dayTasks = tasks.filter(t => t.dueDate === dateStr && t.status !== "COMPLETED")
              return (
                <div key={i} className={`min-h-[70px] p-1 border-b border-r border-[#2D2D2D] ${!isCurrentMonth ? "opacity-30" : ""}`}>
                  <span className={`text-[10px] inline-flex items-center justify-center w-5 h-5 rounded-full ${
                    isToday ? "bg-[#7C3AED] text-white font-bold" : "text-[#A0A0A0]"
                  }`}>{day.getDate()}</span>
                  {dayTasks.slice(0, 3).map(t => {
                    const pc = PRIORITY[t.priority] || PRIORITY.MEDIUM
                    return (
                      <div key={t.id} className={`text-[8px] px-1 py-0.5 rounded mt-0.5 truncate cursor-pointer ${pc.bg} ${pc.color}`}
                        onClick={() => { setView("list"); setExpandedId(t.id) }}>
                        {t.title}
                      </div>
                    )
                  })}
                  {dayTasks.length > 3 && <p className="text-[8px] text-[#555] mt-0.5">+{dayTasks.length - 3} more</p>}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
