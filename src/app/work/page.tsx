"use client"
import { Briefcase } from "lucide-react"

export default function WorkPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
        <Briefcase className="w-7 h-7 text-[#D97706]" />Work
      </h1>
      <p className="text-sm text-[#A0A0A0] mt-1">Community Ambulance projects and goals</p>
      <div className="mt-8 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
        <Briefcase className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
        <p className="text-[#A0A0A0]">Coming soon</p>
        <p className="text-[11px] text-[#555] mt-1">Projects, goals, meeting notes, promotions</p>
      </div>
    </div>
  )
}
