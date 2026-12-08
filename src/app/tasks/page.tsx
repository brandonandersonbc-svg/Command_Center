"use client"
import { CheckSquare } from "lucide-react"

export default function TasksPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
        <CheckSquare className="w-7 h-7 text-[#7C3AED]" />Tasks
      </h1>
      <p className="text-sm text-[#A0A0A0] mt-1">Personal to-do management</p>
      <div className="mt-8 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
        <CheckSquare className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
        <p className="text-[#A0A0A0]">Coming soon</p>
        <p className="text-[11px] text-[#555] mt-1">Personal tasks, priorities, deadlines</p>
      </div>
    </div>
  )
}
