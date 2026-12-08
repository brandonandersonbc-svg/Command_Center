"use client"
import { Dumbbell } from "lucide-react"

export default function FitnessPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
        <Dumbbell className="w-7 h-7 text-[#DC2626]" />Fitness
      </h1>
      <p className="text-sm text-[#A0A0A0] mt-1">Workouts, PRs, and progress tracking</p>
      <div className="mt-8 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
        <Dumbbell className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
        <p className="text-[#A0A0A0]">Coming soon</p>
        <p className="text-[11px] text-[#555] mt-1">Workout logging, personal records, programs</p>
      </div>
    </div>
  )
}
