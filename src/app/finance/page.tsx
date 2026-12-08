"use client"
import { DollarSign } from "lucide-react"

export default function FinancePage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
        <DollarSign className="w-7 h-7 text-[#16A34A]" />Finance
      </h1>
      <p className="text-sm text-[#A0A0A0] mt-1">Track investments, budget, and net worth</p>
      <div className="mt-8 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
        <DollarSign className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
        <p className="text-[#A0A0A0]">Coming soon</p>
        <p className="text-[11px] text-[#555] mt-1">Crypto portfolio, budget tracking, net worth</p>
      </div>
    </div>
  )
}
