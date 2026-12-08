"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { FileText, Mic, MicOff, Search, Plus, Pin, PinOff, Trash2, X, Edit3, Grid, List, Check, ChevronDown } from "lucide-react"

interface Note {
  id: string; title: string; content: string; category: string; tags: string
  isPinned: number; createdAt: string; updatedAt: string
}

const CATEGORIES = [
  { name: "Quick Thought", color: "#2563EB" },
  { name: "Work", color: "#D97706" },
  { name: "Personal", color: "#16A34A" },
  { name: "School", color: "#7C3AED" },
  { name: "Idea", color: "#EC4899" },
  { name: "Reference", color: "#6B7280" },
]

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function getCatColor(cat: string) {
  return CATEGORIES.find(c => c.name === cat)?.color || "#2563EB"
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [catFilter, setCatFilter] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  // Quick capture
  const [captureText, setCaptureText] = useState("")
  const [captureCategory, setCaptureCategory] = useState("Quick Thought")
  const [showCatPicker, setShowCatPicker] = useState(false)
  const [saving, setSaving] = useState(false)

  // Voice dictation
  const [isListening, setIsListening] = useState(false)
  const [interimText, setInterimText] = useState("")
  const [speechSupported, setSpeechSupported] = useState(false)
  const recognitionRef = useRef<any>(null)

  // Expanded note
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const [editContent, setEditContent] = useState("")
  const [editCategory, setEditCategory] = useState("")
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  // Check speech support
  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    setSpeechSupported(!!SR)
  }, [])

  const fetchNotes = useCallback(async () => {
    setLoading(true)
    try {
      let url = "/api/notes?"
      if (search) url += `search=${encodeURIComponent(search)}&`
      if (catFilter) url += `category=${encodeURIComponent(catFilter)}&`
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        setNotes(data.notes || [])
      }
    } catch {}
    setLoading(false)
  }, [search, catFilter])

  useEffect(() => { fetchNotes() }, [fetchNotes])

  // Voice dictation
  const startListening = () => {
    try {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (!SR) return
      const recognition = new SR()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = "en-US"

      recognition.onresult = (event: any) => {
        let final = ""
        let interim = ""
        for (let i = 0; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript + " "
          } else {
            interim = event.results[i][0].transcript
          }
        }
        if (final) {
          setCaptureText(prev => prev + final)
          setInterimText("")
        } else {
          setInterimText(interim)
        }
      }

      recognition.onerror = () => { setIsListening(false) }
      recognition.onend = () => { setIsListening(false) }

      recognition.start()
      recognitionRef.current = recognition
      setIsListening(true)
    } catch {
      setIsListening(false)
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
    setInterimText("")
  }

  const toggleListening = () => {
    if (isListening) stopListening()
    else startListening()
  }

  // Save new note
  const saveNote = async () => {
    const text = captureText.trim()
    if (!text) return
    setSaving(true)
    const title = text.split(/[.\n!?]/)[0]?.trim().slice(0, 80) || text.slice(0, 80)
    const content = text
    try {
      await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, category: captureCategory }),
      })
      setCaptureText("")
      setInterimText("")
      fetchNotes()
    } catch {}
    setSaving(false)
  }

  // Toggle pin
  const togglePin = async (id: string, current: number) => {
    await fetch("/api/notes", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isPinned: current ? 0 : 1 }),
    })
    fetchNotes()
  }

  // Delete note
  const deleteNote = async (id: string) => {
    await fetch(`/api/notes?id=${id}`, { method: "DELETE" })
    setExpandedId(null)
    setConfirmDelete(null)
    fetchNotes()
  }

  // Save edit
  const saveEdit = async () => {
    if (!expandedId) return
    await fetch("/api/notes", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: expandedId, title: editTitle, content: editContent, category: editCategory }),
    })
    setEditing(false)
    fetchNotes()
  }

  // Open expanded view
  const openNote = (note: Note) => {
    setExpandedId(note.id)
    setEditTitle(note.title)
    setEditContent(note.content)
    setEditCategory(note.category)
    setEditing(false)
  }

  const pinnedNotes = notes.filter(n => n.isPinned)
  const unpinnedNotes = notes.filter(n => !n.isPinned)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
            <FileText className="w-7 h-7 text-[#2563EB]" />Notes
          </h1>
          <p className="text-sm text-[#A0A0A0] mt-1">Quick capture with voice dictation</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setViewMode("grid")} className={`p-2 rounded-lg transition-colors ${viewMode === "grid" ? "bg-[#2563EB] text-white" : "text-[#A0A0A0] hover:text-white"}`}>
            <Grid className="w-4 h-4" />
          </button>
          <button onClick={() => setViewMode("list")} className={`p-2 rounded-lg transition-colors ${viewMode === "list" ? "bg-[#2563EB] text-white" : "text-[#A0A0A0] hover:text-white"}`}>
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Capture Bar */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <textarea
              value={captureText + interimText}
              onChange={e => { setCaptureText(e.target.value); setInterimText("") }}
              placeholder={isListening ? "Listening... speak now" : "Quick note — type or tap the mic to dictate..."}
              className={`w-full px-4 py-3 bg-[#0D0D0D] border rounded-xl text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none resize-none transition-colors ${
                isListening ? "border-[#DC2626] ring-2 ring-[#DC2626]/20" : "border-[#2D2D2D] focus:border-[#2563EB]"
              }`}
              rows={3}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && captureText.trim()) { e.preventDefault(); saveNote() } }}
            />
            {interimText && (
              <div className="absolute bottom-3 left-4 text-sm text-[#555] italic pointer-events-none">{interimText}</div>
            )}
          </div>

          {/* Mic + Save */}
          <div className="flex flex-col gap-2">
            {speechSupported && (
              <button
                onClick={toggleListening}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                  isListening
                    ? "bg-[#DC2626] text-white animate-pulse shadow-lg shadow-[#DC2626]/30"
                    : "bg-[#2D2D2D] text-[#A0A0A0] hover:text-white hover:bg-[#3D3D3D]"
                }`}
              >
                {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </button>
            )}
            <button
              onClick={saveNote}
              disabled={!captureText.trim() || saving}
              className="w-14 h-10 rounded-xl bg-[#2563EB] text-white flex items-center justify-center hover:bg-[#1D4ED8] disabled:opacity-30 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category + Status */}
        <div className="flex items-center gap-3 mt-3">
          <div className="relative">
            <button onClick={() => setShowCatPicker(!showCatPicker)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors bg-[#0D0D0D] border border-[#2D2D2D] text-[#A0A0A0] hover:text-white">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getCatColor(captureCategory) }} />
              {captureCategory}
              <ChevronDown className="w-3 h-3" />
            </button>
            {showCatPicker && (
              <div className="absolute top-full left-0 mt-1 bg-[#1A1A1A] border border-[#2D2D2D] rounded-xl py-1 z-20 w-40 shadow-xl">
                {CATEGORIES.map(c => (
                  <button key={c.name} onClick={() => { setCaptureCategory(c.name); setShowCatPicker(false) }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#A0A0A0] hover:text-white hover:bg-[#2D2D2D] transition-colors">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          {isListening && <span className="text-xs text-[#DC2626] animate-pulse flex items-center gap-1"><Mic className="w-3 h-3" />Listening...</span>}
          {captureText && <span className="text-xs text-[#555]">{captureText.split(/\s+/).length} words</span>}
        </div>
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#1A1A1A] border border-[#2D2D2D] rounded-xl text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={() => setCatFilter("")}
            className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              !catFilter ? "bg-[#2563EB] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D] hover:text-white"
            }`}>All</button>
          {CATEGORIES.map(c => (
            <button key={c.name} onClick={() => setCatFilter(catFilter === c.name ? "" : c.name)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                catFilter === c.name ? "text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D] hover:text-white"
              }`}
              style={catFilter === c.name ? { backgroundColor: c.color } : {}}>
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-3 mb-6 text-xs text-[#A0A0A0]">
        <span>{notes.length} notes</span>
        {pinnedNotes.length > 0 && <span>· {pinnedNotes.length} pinned</span>}
      </div>

      {/* Loading */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 h-32 animate-pulse" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
          <Mic className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
          <p className="text-[#F5F5F5] font-medium">No notes yet</p>
          <p className="text-sm text-[#555] mt-1">Type or tap the mic above to capture your first note</p>
        </div>
      ) : (
        <>
          {/* Pinned */}
          {pinnedNotes.length > 0 && (
            <div className="mb-6">
              <p className="text-xs text-[#A0A0A0] uppercase tracking-wider mb-2 flex items-center gap-1"><Pin className="w-3 h-3" />Pinned</p>
              <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" : "space-y-2"}>
                {pinnedNotes.map(note => (
                  <NoteCard key={note.id} note={note} viewMode={viewMode} onClick={() => openNote(note)} onPin={() => togglePin(note.id, note.isPinned)} />
                ))}
              </div>
            </div>
          )}

          {/* Unpinned */}
          <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" : "space-y-2"}>
            {unpinnedNotes.map(note => (
              <NoteCard key={note.id} note={note} viewMode={viewMode} onClick={() => openNote(note)} onPin={() => togglePin(note.id, note.isPinned)} />
            ))}
          </div>
        </>
      )}

      {/* Expanded Note Modal */}
      {expandedId && (() => {
        const note = notes.find(n => n.id === expandedId)
        if (!note) return null
        return (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => { setExpandedId(null); setEditing(false) }}>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-[#2D2D2D]">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getCatColor(note.category) }} />
                  <span className="text-xs text-[#A0A0A0]">{note.category}</span>
                  <span className="text-xs text-[#555]">· {timeAgo(note.updatedAt || note.createdAt)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => togglePin(note.id, note.isPinned)} className="p-1.5 text-[#A0A0A0] hover:text-[#D97706]">
                    {note.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                  </button>
                  <button onClick={() => setEditing(!editing)} className="p-1.5 text-[#A0A0A0] hover:text-[#2563EB]">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {confirmDelete === note.id ? (
                    <div className="flex items-center gap-1">
                      <button onClick={() => deleteNote(note.id)} className="px-2 py-1 bg-[#DC2626] text-white rounded text-[10px]">Delete</button>
                      <button onClick={() => setConfirmDelete(null)} className="px-2 py-1 bg-[#2D2D2D] text-[#A0A0A0] rounded text-[10px]">Cancel</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmDelete(note.id)} className="p-1.5 text-[#A0A0A0] hover:text-[#DC2626]">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => { setExpandedId(null); setEditing(false) }} className="p-1.5 text-[#A0A0A0] hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                {editing ? (
                  <div className="space-y-3">
                    <input value={editTitle} onChange={e => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-[#F5F5F5] text-lg font-semibold focus:outline-none focus:border-[#2563EB]" />
                    <textarea value={editContent} onChange={e => setEditContent(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#2563EB] resize-none"
                      rows={8} />
                    <div className="flex gap-1.5 flex-wrap">
                      {CATEGORIES.map(c => (
                        <button key={c.name} onClick={() => setEditCategory(c.name)}
                          className={`px-2 py-1 rounded text-[10px] font-medium ${editCategory === c.name ? "text-white" : "bg-[#0D0D0D] text-[#A0A0A0] border border-[#2D2D2D]"}`}
                          style={editCategory === c.name ? { backgroundColor: c.color } : {}}>
                          {c.name}
                        </button>
                      ))}
                    </div>

                    {/* Voice edit */}
                    {speechSupported && (
                      <button onClick={toggleListening}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs ${
                          isListening ? "bg-[#DC2626] text-white animate-pulse" : "bg-[#2D2D2D] text-[#A0A0A0] hover:text-white"
                        }`}>
                        {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        {isListening ? "Stop dictation" : "Dictate more"}
                      </button>
                    )}

                    <div className="flex gap-2 justify-end">
                      <button onClick={() => setEditing(false)} className="px-3 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-xs hover:text-white">Cancel</button>
                      <button onClick={saveEdit} className="px-3 py-2 bg-[#2563EB] text-white rounded-lg text-xs flex items-center gap-1 hover:bg-[#1D4ED8]">
                        <Check className="w-3.5 h-3.5" />Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-lg font-semibold text-[#F5F5F5] mb-3">{note.title}</h2>
                    <p className="text-sm text-[#A0A0A0] whitespace-pre-wrap leading-relaxed">{note.content}</p>
                    <div className="mt-4 pt-3 border-t border-[#2D2D2D] flex items-center gap-3 text-[10px] text-[#555]">
                      <span>Created {new Date(note.createdAt).toLocaleString()}</span>
                      {note.updatedAt !== note.createdAt && <span>· Updated {new Date(note.updatedAt).toLocaleString()}</span>}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

function NoteCard({ note, viewMode, onClick, onPin }: { note: Note; viewMode: string; onClick: () => void; onPin: () => void }) {
  const color = getCatColor(note.category)

  if (viewMode === "list") {
    return (
      <div onClick={onClick}
        className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3 flex items-center gap-3 cursor-pointer hover:border-[#3D3D3D] transition-colors group"
        style={{ borderLeftWidth: 3, borderLeftColor: color }}>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[#F5F5F5] truncate">{note.title}</p>
          <p className="text-xs text-[#555] truncate mt-0.5">{note.content?.slice(0, 100)}</p>
        </div>
        <span className="text-[10px] text-[#555] shrink-0">{timeAgo(note.updatedAt || note.createdAt)}</span>
        <button onClick={e => { e.stopPropagation(); onPin() }} className="opacity-0 group-hover:opacity-100 p-1 text-[#555] hover:text-[#D97706] transition-all">
          {note.isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
        </button>
      </div>
    )
  }

  return (
    <div onClick={onClick}
      className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 cursor-pointer hover:border-[#3D3D3D] transition-colors group relative"
      style={{ borderTopWidth: 3, borderTopColor: color }}>
      {note.isPinned && <Pin className="w-3 h-3 text-[#D97706] absolute top-3 right-3" />}
      <h3 className="text-sm font-medium text-[#F5F5F5] truncate pr-6">{note.title}</h3>
      <p className="text-xs text-[#555] mt-2 line-clamp-3 leading-relaxed">{note.content}</p>
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#2D2D2D]/50">
        <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ backgroundColor: color + "20", color }}>{note.category}</span>
        <span className="text-[10px] text-[#555]">{timeAgo(note.updatedAt || note.createdAt)}</span>
      </div>
    </div>
  )
}
