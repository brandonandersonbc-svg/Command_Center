"use client"
import { Apple } from "lucide-react"

export default function NutritionPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
        <Apple className="w-7 h-7 text-[#16A34A]" />Nutrition
      </h1>
      <p className="text-sm text-[#A0A0A0] mt-1">Meal plans and macro tracking</p>
      <div className="mt-8 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
        <Apple className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
        <p className="text-[#A0A0A0]">Coming soon</p>
        <p className="text-[11px] text-[#555] mt-1">Calories, macros, meal planning, diet tracking</p>
      </div>
    </div>
  )
}
