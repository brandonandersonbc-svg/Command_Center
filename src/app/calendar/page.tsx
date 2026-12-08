"use client"
import { Calendar } from "lucide-react"

export default function CalendarPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
        <Calendar className="w-7 h-7 text-[#2563EB]" />Calendar
      </h1>
      <p className="text-sm text-[#A0A0A0] mt-1">Your unified schedule</p>
      <div className="mt-8 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
        <Calendar className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
        <p className="text-[#A0A0A0]">Coming soon</p>
        <p className="text-[11px] text-[#555] mt-1">Events, reminders, work schedule, school deadlines</p>
      </div>
    </div>
  )
}
