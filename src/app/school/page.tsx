"use client"

import { useState, useEffect, useCallback } from "react"
import { GraduationCap, CheckCircle, Clock, BookOpen, Trophy, ChevronDown, Loader2, Play, Calendar } from "lucide-react"

interface Course {
  id: string; name: string; credits: number; status: string
  completedDate: string | null; grade: string | null; notes: string | null; sortOrder: number
}

interface Summary {
  totalCourses: number; totalCredits: number; completedCourses: number; completedCredits: number
  activeCourses: number; activeCredits: number; remainingCourses: number; remainingCredits: number
  percentComplete: number; semesterEnd: string; daysRemaining: number
  completedThisSemester: number; creditsThisSemester: number
}

export default function SchoolPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [showCompleted, setShowCompleted] = useState(false)
  const [completingId, setCompletingId] = useState<string | null>(null)
  const [gradeInput, setGradeInput] = useState("")
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/school")
      if (res.ok) {
        const data = await res.json()
        setCourses(data.courses || [])
        setSummary(data.summary || null)
      }
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const markComplete = async (id: string) => {
    setSaving(true)
    try {
      await fetch("/api/school", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "COMPLETED", grade: gradeInput || null }),
      })
      setCompletingId(null)
      setGradeInput("")
      setToast("Course completed!")
      setTimeout(() => setToast(null), 3000)
      fetchData()
    } catch {}
    setSaving(false)
  }

  const startCourse = async (id: string) => {
    try {
      await fetch("/api/school", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "ACTIVE" }),
      })
      setToast("Course started!")
      setTimeout(() => setToast(null), 3000)
      fetchData()
    } catch {}
  }

  const active = courses.filter(c => c.status === "ACTIVE")
  const remaining = courses.filter(c => c.status === "NOT_STARTED")
  const completed = courses.filter(c => c.status === "COMPLETED")

  if (loading) return (
    <div className="space-y-4">
      <div className="h-8 bg-[#1A1A1A] rounded-lg animate-pulse w-64" />
      <div className="h-6 bg-[#1A1A1A] rounded-lg animate-pulse w-48 mt-2" />
      <div className="h-20 bg-[#1A1A1A] rounded-xl animate-pulse mt-6" />
      <div className="grid grid-cols-4 gap-3 mt-4">{[1,2,3,4].map(i => <div key={i} className="h-20 bg-[#1A1A1A] rounded-xl animate-pulse" />)}</div>
    </div>
  )

  const pct = summary?.percentComplete || 0

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-[#16A34A] text-white px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />{toast}
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
          <GraduationCap className="w-7 h-7 text-[#2563EB]" />Computer Science — BSCS
        </h1>
        <p className="text-sm text-[#A0A0A0] mt-1">Western Governors University · Self-Paced</p>
      </div>

      {/* Big Progress Bar */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-3xl font-bold text-[#F5F5F5]">{pct}%</span>
            <span className="text-sm text-[#A0A0A0] ml-2">Complete</span>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-[#16A34A]">{summary?.completedCredits || 0}</span>
            <span className="text-sm text-[#A0A0A0]"> / {summary?.totalCredits || 0} CUs</span>
          </div>
        </div>
        <div className="w-full h-4 bg-[#2D2D2D] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] rounded-full transition-all duration-1000 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-[10px] text-[#555]">
          <span>{summary?.completedCourses || 0} courses completed</span>
          <span>{summary?.remainingCourses || 0} remaining</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs text-[#A0A0A0]">Completed</span>
          </div>
          <p className="text-xl font-bold text-[#16A34A]">{summary?.completedCourses || 0}</p>
          <p className="text-[10px] text-[#555]">{summary?.completedCredits || 0} CUs</p>
        </div>
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="w-4 h-4 text-[#2563EB]" />
            <span className="text-xs text-[#A0A0A0]">Active</span>
          </div>
          <p className="text-xl font-bold text-[#2563EB]">{summary?.activeCourses || 0}</p>
          <p className="text-[10px] text-[#555]">{summary?.activeCredits || 0} CUs</p>
        </div>
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-[#A0A0A0]" />
            <span className="text-xs text-[#A0A0A0]">Remaining</span>
          </div>
          <p className="text-xl font-bold text-[#F5F5F5]">{summary?.remainingCourses || 0}</p>
          <p className="text-[10px] text-[#555]">{summary?.remainingCredits || 0} CUs</p>
        </div>
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-[#D97706]" />
            <span className="text-xs text-[#A0A0A0]">Semester Ends</span>
          </div>
          <p className="text-xl font-bold text-[#D97706]">{summary?.daysRemaining || 0}</p>
          <p className="text-[10px] text-[#555]">days until May 1</p>
        </div>
      </div>

      {/* This Semester */}
      {(summary?.completedThisSemester || 0) > 0 && (
        <div className="bg-[#16A34A]/10 border border-[#16A34A]/20 rounded-xl p-4 mb-6 flex items-center gap-3">
          <Trophy className="w-5 h-5 text-[#16A34A]" />
          <div>
            <p className="text-sm font-medium text-[#16A34A]">{summary?.completedThisSemester} course{(summary?.completedThisSemester || 0) !== 1 ? "s" : ""} completed this semester</p>
            <p className="text-[10px] text-[#16A34A]/70">{summary?.creditsThisSemester} CUs earned</p>
          </div>
        </div>
      )}

      {/* Active Courses */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-[#F5F5F5] mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#2563EB]" />Active Courses ({active.length})
        </h2>
        <div className="space-y-2">
          {active.map(course => (
            <div key={course.id} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] border-l-2 border-l-[#2563EB] overflow-hidden">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-[#2563EB]" />
                  <div>
                    <p className="text-sm font-medium text-[#F5F5F5]">{course.name}</p>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#2563EB]/15 text-[#2563EB] font-medium">{course.credits} CU{course.credits !== 1 ? "s" : ""}</span>
                  </div>
                </div>
                {completingId === course.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={gradeInput}
                      onChange={e => setGradeInput(e.target.value)}
                      placeholder="Grade (optional)"
                      className="w-28 px-2 py-1.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-xs text-[#F5F5F5] focus:outline-none focus:border-[#16A34A]"
                    />
                    <button
                      onClick={() => markComplete(course.id)}
                      disabled={saving}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#16A34A] text-white rounded-lg text-xs font-medium hover:bg-[#16A34A]/80 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                      Confirm
                    </button>
                    <button onClick={() => { setCompletingId(null); setGradeInput("") }} className="text-xs text-[#A0A0A0] hover:text-[#F5F5F5]">Cancel</button>
                  </div>
                ) : (
                  <button
                    onClick={() => setCompletingId(course.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#16A34A]/15 text-[#16A34A] rounded-lg text-xs font-medium hover:bg-[#16A34A]/25 transition-colors"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />Mark Complete
                  </button>
                )}
              </div>
            </div>
          ))}
          {active.length === 0 && (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-8 text-center">
              <p className="text-[#A0A0A0] text-sm">No active courses — start one below!</p>
            </div>
          )}
        </div>
      </div>

      {/* Remaining Courses */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-[#F5F5F5] mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#A0A0A0]" />Remaining Courses ({remaining.length})
        </h2>
        <div className="space-y-2">
          {remaining.map(course => (
            <div key={course.id} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] border-l-2 border-l-[#555] overflow-hidden">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-[#555]" />
                  <div>
                    <p className="text-sm font-medium text-[#A0A0A0]">{course.name}</p>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#2D2D2D] text-[#A0A0A0] font-medium">{course.credits} CU{course.credits !== 1 ? "s" : ""}</span>
                  </div>
                </div>
                <button
                  onClick={() => startCourse(course.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2563EB]/15 text-[#2563EB] rounded-lg text-xs font-medium hover:bg-[#2563EB]/25 transition-colors"
                >
                  <Play className="w-3 h-3" />Start
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Completed Courses */}
      <div>
        <button
          onClick={() => setShowCompleted(!showCompleted)}
          className="flex items-center gap-2 text-sm font-semibold text-[#F5F5F5] mb-3 hover:text-[#16A34A] transition-colors"
        >
          <CheckCircle className="w-4 h-4 text-[#16A34A]" />
          Completed ({completed.length} courses, {summary?.completedCredits || 0} CUs)
          <ChevronDown className={`w-4 h-4 text-[#A0A0A0] transition-transform ${showCompleted ? "rotate-180" : ""}`} />
        </button>
        {showCompleted && (
          <div className="space-y-2">
            {completed.map(course => (
              <div key={course.id} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] border-l-2 border-l-[#16A34A] overflow-hidden">
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-[#16A34A]" />
                    <div>
                      <p className="text-sm font-medium text-[#F5F5F5]">{course.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#16A34A]/15 text-[#16A34A] font-medium">{course.credits} CU{course.credits !== 1 ? "s" : ""}</span>
                        {course.completedDate && <span className="text-[10px] text-[#555]">{new Date(course.completedDate).toLocaleDateString()}</span>}
                        {course.grade && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#D97706]/15 text-[#D97706]">{course.grade}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
