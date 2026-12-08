"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Dumbbell, Search, Plus, X, Loader2, ChevronDown, ChevronRight, Star, Clock,
  Trophy, Calendar, Play, Filter, Flame, Target, TrendingUp, Check, Trash2, Edit3,
} from "lucide-react"

interface Exercise { id: string; name: string; description: string | null; muscleGroup: string; secondaryMuscles: string | null; equipmentType: string; difficulty: string; videoUrl: string | null; instructions: string | null; tips: string | null }
interface Routine { id: string; name: string; description: string | null; type: string; targetMuscles: string | null; estimatedDuration: number | null; difficulty: string; exercises: string; isActive: number }
interface WorkoutLog { id: string; routineId: string | null; routineName: string | null; date: string; startTime: string | null; endTime: string | null; duration: number | null; exercises: string; notes: string | null; rating: number | null; bodyweight: number | null }
interface PR { id: string; exerciseId: string | null; exerciseName: string; type: string; value: number; unit: string; date: string; previousRecord: number | null; notes: string | null }

const MUSCLE_GROUPS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs (Quads)", "Legs (Hamstrings)", "Legs (Glutes)", "Calves", "Core", "Full Body"]
const EQUIPMENT_TYPES = ["Barbell", "Dumbbell", "Kettlebell", "Bodyweight", "Cable", "Machine", "Band"]
const WORKOUT_TYPES = ["Push", "Pull", "Legs", "Upper Body", "Lower Body", "Full Body", "Arms", "Chest & Triceps", "Back & Biceps", "Shoulders", "Core", "Cardio", "Custom"]
const DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"]

function formatDate(d: string) { return new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) }

export default function FitnessPage() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "exercises" | "routines" | "log" | "prs">("dashboard")
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [routines, setRoutines] = useState<Routine[]>([])
  const [logs, setLogs] = useState<WorkoutLog[]>([])
  const [prs, setPrs] = useState<PR[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [muscleFilter, setMuscleFilter] = useState("")
  const [equipFilter, setEquipFilter] = useState("")
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null)

  // Forms
  const [showAddExercise, setShowAddExercise] = useState(false)
  const [showAddRoutine, setShowAddRoutine] = useState(false)
  const [showLogWorkout, setShowLogWorkout] = useState(false)
  const [showAddPR, setShowAddPR] = useState(false)
  const [saving, setSaving] = useState(false)

  // Exercise form
  const [exForm, setExForm] = useState({ name: "", description: "", muscleGroup: "Chest", secondaryMuscles: "", equipmentType: "Barbell", difficulty: "INTERMEDIATE", videoUrl: "", instructions: "", tips: "" })

  // Routine form
  const [routineForm, setRoutineForm] = useState({ name: "", description: "", type: "Full Body", difficulty: "INTERMEDIATE", estimatedDuration: 60 })
  const [routineExercises, setRoutineExercises] = useState<{ exerciseId: string; name: string; sets: number; reps: string; weight: string; rest: string }[]>([])
  const [routineSearch, setRoutineSearch] = useState("")

  // Log form
  const [logForm, setLogForm] = useState({ routineId: "", date: "", notes: "", rating: 0, bodyweight: "" })
  const [logExercises, setLogExercises] = useState<{ name: string; exerciseId: string; sets: { reps: string; weight: string }[] }[]>([])

  // PR form
  const [prForm, setPrForm] = useState({ exerciseName: "", value: "", unit: "lbs", date: "", notes: "" })

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    setLogForm(f => ({ ...f, date: f.date || today }))
    setPrForm(f => ({ ...f, date: f.date || today }))
  }, [])

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [exRes, rtRes, lgRes, prRes] = await Promise.all([
        fetch("/api/exercises"), fetch("/api/workouts"), fetch("/api/workouts/log?limit=20"), fetch("/api/prs"),
      ])
      if (exRes.ok) setExercises((await exRes.json()).exercises || [])
      if (rtRes.ok) setRoutines((await rtRes.json()).routines || [])
      if (lgRes.ok) setLogs((await lgRes.json()).logs || [])
      if (prRes.ok) { const d = await prRes.json(); setPrs(d.latestByExercise || d.records || []) }
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  // Filtered exercises
  const filteredExercises = exercises.filter(ex => {
    if (muscleFilter && ex.muscleGroup !== muscleFilter) return false
    if (equipFilter && ex.equipmentType !== equipFilter) return false
    if (searchQuery && !ex.name.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  // Group exercises by muscle group
  const groupedExercises: Record<string, Exercise[]> = {}
  for (const ex of filteredExercises) {
    if (!groupedExercises[ex.muscleGroup]) groupedExercises[ex.muscleGroup] = []
    groupedExercises[ex.muscleGroup].push(ex)
  }

  const submitExercise = async () => {
    if (!exForm.name.trim()) return
    setSaving(true)
    await fetch("/api/exercises", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(exForm) })
    setShowAddExercise(false)
    setExForm({ name: "", description: "", muscleGroup: "Chest", secondaryMuscles: "", equipmentType: "Barbell", difficulty: "INTERMEDIATE", videoUrl: "", instructions: "", tips: "" })
    fetchAll()
    setSaving(false)
  }

  const submitRoutine = async () => {
    if (!routineForm.name.trim() || routineExercises.length === 0) return
    setSaving(true)
    await fetch("/api/workouts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...routineForm, exercises: JSON.stringify(routineExercises), targetMuscles: routineForm.type }) })
    setShowAddRoutine(false)
    setRoutineForm({ name: "", description: "", type: "Full Body", difficulty: "INTERMEDIATE", estimatedDuration: 60 })
    setRoutineExercises([])
    fetchAll()
    setSaving(false)
  }

  const submitLog = async () => {
    if (logExercises.length === 0) return
    setSaving(true)
    const routine = routines.find(r => r.id === logForm.routineId)
    const res = await fetch("/api/workouts/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...logForm, routineName: routine?.name || "Free Workout", exercises: JSON.stringify(logExercises), bodyweight: logForm.bodyweight ? parseFloat(logForm.bodyweight) : null }) })
    if (res.ok) {
      const data = await res.json()
      if (data.prsCreated?.length > 0) alert(`New PRs! ${data.prsCreated.join(", ")}`)
    }
    setShowLogWorkout(false)
    setLogForm({ routineId: "", date: new Date().toISOString().slice(0, 10), notes: "", rating: 0, bodyweight: "" })
    setLogExercises([])
    fetchAll()
    setSaving(false)
  }

  const submitPR = async () => {
    if (!prForm.exerciseName.trim() || !prForm.value) return
    setSaving(true)
    await fetch("/api/prs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...prForm, type: "WEIGHT", value: parseFloat(prForm.value) }) })
    setShowAddPR(false)
    setPrForm({ exerciseName: "", value: "", unit: "lbs", date: new Date().toISOString().slice(0, 10), notes: "" })
    fetchAll()
    setSaving(false)
  }

  const startRoutineLog = (routine: Routine) => {
    const exList = typeof routine.exercises === 'string' ? JSON.parse(routine.exercises) : routine.exercises
    setLogForm({ routineId: routine.id, date: new Date().toISOString().slice(0, 10), notes: "", rating: 0, bodyweight: "" })
    setLogExercises(exList.map((ex: any) => ({ name: ex.name, exerciseId: ex.exerciseId || "", sets: Array.from({ length: ex.sets || 3 }, () => ({ reps: ex.reps || "10", weight: ex.weight || "" })) })))
    setShowLogWorkout(true)
    setActiveTab("log")
  }

  const addExToRoutine = (ex: Exercise) => {
    setRoutineExercises(prev => [...prev, { exerciseId: ex.id, name: ex.name, sets: 3, reps: "10", weight: "", rest: "90" }])
    setRoutineSearch("")
  }

  const [weekStreak, setWeekStreak] = useState(0)
  useEffect(() => {
    const now = new Date()
    let streak = 0
    for (let w = 0; w < 12; w++) {
      const weekStart = new Date(now.getTime() - (w * 7 + now.getDay()) * 86400000)
      const weekEnd = new Date(weekStart.getTime() + 7 * 86400000)
      const ws = weekStart.toISOString().slice(0, 10)
      const we = weekEnd.toISOString().slice(0, 10)
      if (logs.some(l => l.date >= ws && l.date <= we)) streak++
      else break
    }
    setWeekStreak(streak)
  }, [logs])

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#DC2626]" /></div>

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3"><Dumbbell className="w-7 h-7 text-[#DC2626]" />Fitness</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">Workouts, exercises, and personal records</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {([["dashboard", "Dashboard", Target], ["exercises", "Exercises", Dumbbell], ["routines", "Routines", Calendar], ["log", "Log", Flame], ["prs", "PRs", Trophy]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${activeTab === key ? "bg-[#DC2626] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] hover:text-[#F5F5F5] border border-[#2D2D2D]"}`}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* ═══ DASHBOARD ═══ */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 text-center">
              <p className="text-2xl font-bold text-[#DC2626]">{logs.length}</p>
              <p className="text-[10px] text-[#A0A0A0] uppercase tracking-wider">Total Workouts</p>
            </div>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 text-center">
              <p className="text-2xl font-bold text-[#F5F5F5]">{weekStreak}</p>
              <p className="text-[10px] text-[#A0A0A0] uppercase tracking-wider">Week Streak</p>
            </div>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 text-center">
              <p className="text-2xl font-bold text-[#16A34A]">{prs.length}</p>
              <p className="text-[10px] text-[#A0A0A0] uppercase tracking-wider">Personal Records</p>
            </div>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 text-center">
              <p className="text-2xl font-bold text-[#2563EB]">{routines.length}</p>
              <p className="text-[10px] text-[#A0A0A0] uppercase tracking-wider">Routines</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Last Workout */}
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
              <h3 className="text-sm font-semibold text-[#F5F5F5] mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-[#A0A0A0]" />Last Workout</h3>
              {logs[0] ? (
                <div>
                  <p className="text-xs text-[#F5F5F5]">{logs[0].routineName || "Free Workout"}</p>
                  <p className="text-[10px] text-[#A0A0A0] mt-1">{formatDate(logs[0].date)} {logs[0].duration ? `· ${logs[0].duration} min` : ""}</p>
                  {logs[0].rating && <div className="flex gap-0.5 mt-1">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`w-3 h-3 ${i < logs[0].rating! ? "text-[#D97706] fill-[#D97706]" : "text-[#2D2D2D]"}`} />)}</div>}
                </div>
              ) : <p className="text-xs text-[#A0A0A0]">No workouts logged yet</p>}
            </div>

            {/* Recent PRs */}
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
              <h3 className="text-sm font-semibold text-[#F5F5F5] mb-3 flex items-center gap-2"><Trophy className="w-4 h-4 text-[#D97706]" />Recent PRs</h3>
              {prs.length > 0 ? (
                <div className="space-y-2">
                  {prs.slice(0, 4).map(pr => (
                    <div key={pr.id} className="flex items-center justify-between">
                      <span className="text-xs text-[#F5F5F5]">{pr.exerciseName}</span>
                      <span className="text-xs font-bold text-[#D97706]">{pr.value} {pr.unit}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-xs text-[#A0A0A0]">No PRs recorded yet</p>}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => { setShowLogWorkout(true); setActiveTab("log") }} className="flex items-center gap-2 px-4 py-2.5 bg-[#DC2626] text-white rounded-lg text-sm font-medium hover:bg-[#DC2626]/80"><Play className="w-4 h-4" />Start Workout</button>
            <button onClick={() => setActiveTab("exercises")} className="flex items-center gap-2 px-4 py-2.5 bg-[#1A1A1A] text-[#A0A0A0] rounded-lg text-sm font-medium hover:text-[#F5F5F5] border border-[#2D2D2D]"><Dumbbell className="w-4 h-4" />Browse Exercises</button>
          </div>
        </div>
      )}

      {/* ═══ EXERCISES ═══ */}
      {activeTab === "exercises" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A0A0]" />
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search exercises..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#1A1A1A] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none focus:border-[#DC2626]" />
            </div>
            <button onClick={() => setShowAddExercise(true)} className="flex items-center gap-2 px-4 py-2.5 bg-[#DC2626] text-white rounded-lg text-sm font-medium"><Plus className="w-4 h-4" />Add Exercise</button>
          </div>

          {/* Muscle group filters */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            <button onClick={() => setMuscleFilter("")} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${!muscleFilter ? "bg-[#DC2626] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D]"}`}>All</button>
            {MUSCLE_GROUPS.map(mg => (
              <button key={mg} onClick={() => setMuscleFilter(muscleFilter === mg ? "" : mg)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${muscleFilter === mg ? "bg-[#DC2626] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D]"}`}>{mg}</button>
            ))}
          </div>

          {/* Equipment filters */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            {EQUIPMENT_TYPES.map(eq => (
              <button key={eq} onClick={() => setEquipFilter(equipFilter === eq ? "" : eq)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${equipFilter === eq ? "bg-[#2563EB] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D]"}`}>{eq}</button>
            ))}
          </div>

          <p className="text-xs text-[#A0A0A0]">{filteredExercises.length} exercises</p>

          {/* Exercise list */}
          {Object.entries(groupedExercises).map(([group, exs]) => (
            <div key={group} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#2D2D2D] bg-[#DC2626]/5">
                <h3 className="text-sm font-semibold text-[#F5F5F5]">{group} <span className="text-[#A0A0A0] font-normal">({exs.length})</span></h3>
              </div>
              {exs.map(ex => (
                <div key={ex.id} className="border-b border-[#2D2D2D]/50 last:border-0">
                  <button onClick={() => setExpandedExercise(expandedExercise === ex.id ? null : ex.id)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#2D2D2D]/20 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-[#F5F5F5]">{ex.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-[#2563EB]/15 text-[#60A5FA]">{ex.equipmentType}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${ex.difficulty === "BEGINNER" ? "bg-[#16A34A]/15 text-[#16A34A]" : ex.difficulty === "ADVANCED" ? "bg-[#DC2626]/15 text-[#DC2626]" : "bg-[#D97706]/15 text-[#D97706]"}`}>{ex.difficulty}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-[#A0A0A0] transition-transform ${expandedExercise === ex.id ? "rotate-180" : ""}`} />
                  </button>
                  {expandedExercise === ex.id && (
                    <div className="px-4 pb-4 space-y-2">
                      {ex.description && <p className="text-xs text-[#A0A0A0]">{ex.description}</p>}
                      {ex.secondaryMuscles && <p className="text-[10px] text-[#555]">Secondary: {ex.secondaryMuscles}</p>}
                      {ex.instructions && <div><p className="text-[10px] text-[#A0A0A0] uppercase mb-1">Instructions</p><p className="text-xs text-[#A0A0A0]">{ex.instructions}</p></div>}
                      {ex.tips && <div><p className="text-[10px] text-[#A0A0A0] uppercase mb-1">Tips</p><p className="text-xs text-[#A0A0A0]">{ex.tips}</p></div>}
                      {ex.videoUrl && <a href={ex.videoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[#2563EB] hover:underline">Watch Video →</a>}
                      <button onClick={() => { if (showAddRoutine) addExToRoutine(ex) }} className="text-xs text-[#DC2626] hover:underline">Add to Routine</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}

          {/* Add Exercise Modal */}
          {showAddExercise && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAddExercise(false)}>
              <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-lg w-full p-5 space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-[#F5F5F5]">Add Exercise</h3><button onClick={() => setShowAddExercise(false)}><X className="w-4 h-4 text-[#A0A0A0]" /></button></div>
                <input value={exForm.name} onChange={e => setExForm({ ...exForm, name: e.target.value })} placeholder="Exercise name *" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#DC2626]" />
                <textarea value={exForm.description} onChange={e => setExForm({ ...exForm, description: e.target.value })} placeholder="Description" rows={2} className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] resize-none focus:outline-none focus:border-[#DC2626]" />
                <div className="grid grid-cols-3 gap-3">
                  <div><label className="text-[10px] text-[#A0A0A0] uppercase">Muscle Group *</label><select value={exForm.muscleGroup} onChange={e => setExForm({ ...exForm, muscleGroup: e.target.value })} className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">{MUSCLE_GROUPS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
                  <div><label className="text-[10px] text-[#A0A0A0] uppercase">Equipment *</label><select value={exForm.equipmentType} onChange={e => setExForm({ ...exForm, equipmentType: e.target.value })} className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">{EQUIPMENT_TYPES.map(e => <option key={e} value={e}>{e}</option>)}</select></div>
                  <div><label className="text-[10px] text-[#A0A0A0] uppercase">Difficulty</label><select value={exForm.difficulty} onChange={e => setExForm({ ...exForm, difficulty: e.target.value })} className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">{DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                </div>
                <input value={exForm.secondaryMuscles} onChange={e => setExForm({ ...exForm, secondaryMuscles: e.target.value })} placeholder="Secondary muscles (e.g., Triceps, Shoulders)" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#DC2626]" />
                <input value={exForm.videoUrl} onChange={e => setExForm({ ...exForm, videoUrl: e.target.value })} placeholder="Video URL (optional)" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#DC2626]" />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowAddExercise(false)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm">Cancel</button>
                  <button onClick={submitExercise} disabled={!exForm.name.trim() || saving} className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-sm font-medium disabled:opacity-40">{saving ? "Saving..." : "Add Exercise"}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ ROUTINES ═══ */}
      {activeTab === "routines" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-[#A0A0A0]">{routines.length} routines</p>
            <button onClick={() => setShowAddRoutine(true)} className="flex items-center gap-2 px-4 py-2 bg-[#DC2626] text-white rounded-lg text-sm font-medium"><Plus className="w-4 h-4" />Create Routine</button>
          </div>

          {routines.length === 0 ? (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
              <Dumbbell className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
              <p className="text-[#A0A0A0]">No routines yet</p>
              <p className="text-[11px] text-[#555] mt-1">Create your first workout routine from your exercise library</p>
            </div>
          ) : routines.map(routine => {
            const exList = (() => { try { return JSON.parse(routine.exercises) } catch { return [] } })()
            return (
              <div key={routine.id} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-[#F5F5F5]">{routine.name}</h3>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[9px] font-medium bg-[#DC2626]/15 text-[#DC2626]">{routine.type}</span>
                      {routine.estimatedDuration && <span className="text-[10px] text-[#A0A0A0]">{routine.estimatedDuration} min</span>}
                    </div>
                  </div>
                  {routine.description && <p className="text-xs text-[#A0A0A0] mb-2">{routine.description}</p>}
                  <div className="space-y-1">
                    {exList.map((ex: any, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-[#A0A0A0]">
                        <span className="text-[10px] text-[#555] w-4">{i + 1}.</span>
                        <span className="text-[#F5F5F5]">{ex.name}</span>
                        <span className="text-[#555]">·</span>
                        <span>{ex.sets} × {ex.reps}{ex.weight ? ` @ ${ex.weight}` : ""}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => startRoutineLog(routine)} className="mt-3 flex items-center gap-2 px-3 py-1.5 bg-[#DC2626] text-white rounded-lg text-xs font-medium"><Play className="w-3 h-3" />Start Workout</button>
                </div>
              </div>
            )
          })}

          {/* Create Routine Modal */}
          {showAddRoutine && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAddRoutine(false)}>
              <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-[#F5F5F5]">Create Routine</h3><button onClick={() => setShowAddRoutine(false)}><X className="w-4 h-4 text-[#A0A0A0]" /></button></div>
                <div className="grid grid-cols-2 gap-3">
                  <input value={routineForm.name} onChange={e => setRoutineForm({ ...routineForm, name: e.target.value })} placeholder="Routine name *" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#DC2626]" />
                  <select value={routineForm.type} onChange={e => setRoutineForm({ ...routineForm, type: e.target.value })} className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">{WORKOUT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select>
                </div>
                <textarea value={routineForm.description} onChange={e => setRoutineForm({ ...routineForm, description: e.target.value })} placeholder="Description (optional)" rows={2} className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] resize-none focus:outline-none focus:border-[#DC2626]" />

                {/* Add exercises from glossary */}
                <div>
                  <label className="text-[10px] text-[#A0A0A0] uppercase mb-1 block">Add Exercises</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#A0A0A0]" />
                    <input value={routineSearch} onChange={e => setRoutineSearch(e.target.value)} placeholder="Search exercises to add..."
                      className="w-full pl-9 pr-4 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] focus:outline-none focus:border-[#DC2626]" />
                  </div>
                  {routineSearch && (
                    <div className="mt-1 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg max-h-40 overflow-y-auto">
                      {exercises.filter(ex => ex.name.toLowerCase().includes(routineSearch.toLowerCase())).slice(0, 10).map(ex => (
                        <button key={ex.id} onClick={() => addExToRoutine(ex)} className="w-full text-left px-3 py-2 text-xs text-[#F5F5F5] hover:bg-[#2D2D2D]/30 flex items-center gap-2">
                          <Plus className="w-3 h-3 text-[#DC2626]" />{ex.name} <span className="text-[#555]">({ex.muscleGroup})</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Exercise list in routine */}
                {routineExercises.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[10px] text-[#A0A0A0] uppercase">{routineExercises.length} exercises</p>
                    {routineExercises.map((ex, i) => (
                      <div key={i} className="flex items-center gap-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg px-3 py-2">
                        <span className="text-xs text-[#555] w-4">{i + 1}.</span>
                        <span className="text-xs text-[#F5F5F5] flex-1">{ex.name}</span>
                        <input type="number" value={ex.sets} onChange={e => { const n = [...routineExercises]; n[i].sets = parseInt(e.target.value) || 3; setRoutineExercises(n) }} className="w-12 px-2 py-1 bg-[#1A1A1A] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" />
                        <span className="text-[10px] text-[#555]">×</span>
                        <input value={ex.reps} onChange={e => { const n = [...routineExercises]; n[i].reps = e.target.value; setRoutineExercises(n) }} className="w-12 px-2 py-1 bg-[#1A1A1A] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" placeholder="reps" />
                        <input value={ex.weight} onChange={e => { const n = [...routineExercises]; n[i].weight = e.target.value; setRoutineExercises(n) }} className="w-16 px-2 py-1 bg-[#1A1A1A] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" placeholder="weight" />
                        <button onClick={() => setRoutineExercises(prev => prev.filter((_, j) => j !== i))}><Trash2 className="w-3.5 h-3.5 text-[#DC2626]" /></button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowAddRoutine(false)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm">Cancel</button>
                  <button onClick={submitRoutine} disabled={!routineForm.name.trim() || routineExercises.length === 0 || saving} className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-sm font-medium disabled:opacity-40">{saving ? "Saving..." : "Create Routine"}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ LOG ═══ */}
      {activeTab === "log" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-[#A0A0A0]">{logs.length} workouts logged</p>
            <button onClick={() => { setShowLogWorkout(true); setLogExercises([{ name: "", exerciseId: "", sets: [{ reps: "", weight: "" }] }]) }} className="flex items-center gap-2 px-4 py-2 bg-[#DC2626] text-white rounded-lg text-sm font-medium"><Plus className="w-4 h-4" />Log Workout</button>
          </div>

          {logs.map(log => {
            const exList = (() => { try { return JSON.parse(log.exercises) } catch { return [] } })()
            return (
              <div key={log.id} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F5F5F5]">{log.routineName || "Free Workout"}</h3>
                    <p className="text-[10px] text-[#A0A0A0]">{formatDate(log.date)} {log.duration ? `· ${log.duration} min` : ""}</p>
                  </div>
                  {log.rating && <div className="flex gap-0.5">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < log.rating! ? "text-[#D97706] fill-[#D97706]" : "text-[#2D2D2D]"}`} />)}</div>}
                </div>
                <div className="space-y-1">
                  {exList.map((ex: any, i: number) => (
                    <div key={i} className="text-xs text-[#A0A0A0]">
                      <span className="text-[#F5F5F5]">{ex.name}</span>: {(ex.sets || []).map((s: any, j: number) => <span key={j}>{s.weight ? `${s.weight}×` : ""}{s.reps}{j < (ex.sets || []).length - 1 ? ", " : ""}</span>)}
                    </div>
                  ))}
                </div>
                {log.notes && <p className="text-xs text-[#555] mt-2 italic">{log.notes}</p>}
              </div>
            )
          })}

          {logs.length === 0 && (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
              <Flame className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
              <p className="text-[#A0A0A0]">No workouts logged yet</p>
              <p className="text-[11px] text-[#555] mt-1">Start a workout from a routine or log a free workout</p>
            </div>
          )}

          {/* Log Workout Modal */}
          {showLogWorkout && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowLogWorkout(false)}>
              <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-[#F5F5F5]">Log Workout</h3><button onClick={() => setShowLogWorkout(false)}><X className="w-4 h-4 text-[#A0A0A0]" /></button></div>

                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-[10px] text-[#A0A0A0] uppercase">Date</label><input type="date" value={logForm.date} onChange={e => setLogForm({ ...logForm, date: e.target.value })} className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] [color-scheme:dark]" /></div>
                  <div><label className="text-[10px] text-[#A0A0A0] uppercase">Bodyweight (lbs)</label><input value={logForm.bodyweight} onChange={e => setLogForm({ ...logForm, bodyweight: e.target.value })} placeholder="Optional" className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" /></div>
                </div>

                {/* Rating */}
                <div>
                  <label className="text-[10px] text-[#A0A0A0] uppercase">Rating</label>
                  <div className="flex gap-1 mt-1">{[1,2,3,4,5].map(n => <button key={n} onClick={() => setLogForm({ ...logForm, rating: n })}><Star className={`w-5 h-5 ${n <= logForm.rating ? "text-[#D97706] fill-[#D97706]" : "text-[#2D2D2D]"}`} /></button>)}</div>
                </div>

                {/* Exercises */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] text-[#A0A0A0] uppercase">Exercises</p>
                    <button onClick={() => setLogExercises(prev => [...prev, { name: "", exerciseId: "", sets: [{ reps: "", weight: "" }] }])} className="text-xs text-[#DC2626]"><Plus className="w-3 h-3 inline" /> Add Exercise</button>
                  </div>
                  {logExercises.map((ex, i) => (
                    <div key={i} className="bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <input value={ex.name} onChange={e => { const n = [...logExercises]; n[i].name = e.target.value; setLogExercises(n) }} placeholder="Exercise name" className="flex-1 px-2 py-1.5 bg-[#1A1A1A] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5]" list={`ex-list-${i}`} />
                        <datalist id={`ex-list-${i}`}>{exercises.map(e => <option key={e.id} value={e.name} />)}</datalist>
                        <button onClick={() => setLogExercises(prev => prev.filter((_, j) => j !== i))}><Trash2 className="w-3.5 h-3.5 text-[#DC2626]" /></button>
                      </div>
                      {ex.sets.map((set, j) => (
                        <div key={j} className="flex items-center gap-2 ml-4">
                          <span className="text-[10px] text-[#555] w-6">Set {j + 1}</span>
                          <input value={set.weight} onChange={e => { const n = [...logExercises]; n[i].sets[j].weight = e.target.value; setLogExercises(n) }} placeholder="lbs" className="w-16 px-2 py-1 bg-[#1A1A1A] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" />
                          <span className="text-[10px] text-[#555]">×</span>
                          <input value={set.reps} onChange={e => { const n = [...logExercises]; n[i].sets[j].reps = e.target.value; setLogExercises(n) }} placeholder="reps" className="w-16 px-2 py-1 bg-[#1A1A1A] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" />
                          <button onClick={() => { const n = [...logExercises]; n[i].sets = n[i].sets.filter((_, k) => k !== j); setLogExercises(n) }}><X className="w-3 h-3 text-[#555]" /></button>
                        </div>
                      ))}
                      <button onClick={() => { const n = [...logExercises]; n[i].sets.push({ reps: "", weight: "" }); setLogExercises(n) }} className="text-[10px] text-[#DC2626] ml-4"><Plus className="w-3 h-3 inline" /> Add Set</button>
                    </div>
                  ))}
                </div>

                <textarea value={logForm.notes} onChange={e => setLogForm({ ...logForm, notes: e.target.value })} placeholder="Workout notes..." rows={2} className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] resize-none" />

                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowLogWorkout(false)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm">Cancel</button>
                  <button onClick={submitLog} disabled={logExercises.every(e => !e.name.trim()) || saving} className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-sm font-medium disabled:opacity-40">{saving ? "Saving..." : "Save Workout"}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ PRs ═══ */}
      {activeTab === "prs" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-[#A0A0A0]">{prs.length} personal records</p>
            <button onClick={() => setShowAddPR(true)} className="flex items-center gap-2 px-4 py-2 bg-[#D97706] text-white rounded-lg text-sm font-medium"><Plus className="w-4 h-4" />Add PR</button>
          </div>

          {prs.length === 0 ? (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
              <Trophy className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
              <p className="text-[#A0A0A0]">No PRs yet</p>
              <p className="text-[11px] text-[#555] mt-1">Log workouts or add PRs manually — they auto-detect when you beat a record</p>
            </div>
          ) : (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
              <div className="grid grid-cols-4 gap-4 px-4 py-2 border-b border-[#2D2D2D] text-[10px] text-[#A0A0A0] uppercase tracking-wider">
                <span>Exercise</span><span>Record</span><span>Date</span><span>Previous</span>
              </div>
              {prs.map(pr => (
                <div key={pr.id} className="grid grid-cols-4 gap-4 px-4 py-3 border-b border-[#2D2D2D]/30 hover:bg-[#2D2D2D]/10">
                  <span className="text-xs text-[#F5F5F5]">{pr.exerciseName}</span>
                  <span className="text-xs font-bold text-[#D97706]">{pr.value} {pr.unit}</span>
                  <span className="text-xs text-[#A0A0A0]">{formatDate(pr.date)}</span>
                  <span className="text-xs text-[#555]">{pr.previousRecord ? `${pr.previousRecord} ${pr.unit}` : "—"}</span>
                </div>
              ))}
            </div>
          )}

          {/* Add PR Modal */}
          {showAddPR && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAddPR(false)}>
              <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-md w-full p-5 space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-[#F5F5F5]">Add Personal Record</h3><button onClick={() => setShowAddPR(false)}><X className="w-4 h-4 text-[#A0A0A0]" /></button></div>
                <input value={prForm.exerciseName} onChange={e => setPrForm({ ...prForm, exerciseName: e.target.value })} placeholder="Exercise name *" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" list="pr-exercise-list" />
                <datalist id="pr-exercise-list">{exercises.map(e => <option key={e.id} value={e.name} />)}</datalist>
                <div className="grid grid-cols-3 gap-3">
                  <input value={prForm.value} onChange={e => setPrForm({ ...prForm, value: e.target.value })} placeholder="Weight *" type="number" className="px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
                  <select value={prForm.unit} onChange={e => setPrForm({ ...prForm, unit: e.target.value })} className="px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]"><option value="lbs">lbs</option><option value="kg">kg</option></select>
                  <input type="date" value={prForm.date} onChange={e => setPrForm({ ...prForm, date: e.target.value })} className="px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] [color-scheme:dark]" />
                </div>
                <input value={prForm.notes} onChange={e => setPrForm({ ...prForm, notes: e.target.value })} placeholder="Notes (e.g., 5 reps)" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowAddPR(false)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm">Cancel</button>
                  <button onClick={submitPR} disabled={!prForm.exerciseName.trim() || !prForm.value || saving} className="px-4 py-2 bg-[#D97706] text-white rounded-lg text-sm font-medium disabled:opacity-40">{saving ? "Saving..." : "Add PR"}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
