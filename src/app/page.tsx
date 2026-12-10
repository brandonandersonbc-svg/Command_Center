"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  DollarSign, Dumbbell, Apple, Calendar, CheckSquare,
  Briefcase, GraduationCap, FileText, Settings, ChevronRight,
} from "lucide-react"

const MODULES = [
  {
    href: "/finance",
    title: "Finance",
    description: "Track investments, budget, and net worth",
    icon: DollarSign,
    color: "#16A34A",
    stats: [
      { label: "Portfolio", value: "loading", key: "portfolio" },
      { label: "P&L", value: "loading", key: "pl" },
      { label: "BTC Price", value: "loading", key: "btc" },
    ],
  },
  {
    href: "/fitness",
    title: "Fitness",
    description: "Workouts, PRs, and progress tracking",
    icon: Dumbbell,
    color: "#DC2626",
    stats: [
      { label: "Last Workout", value: "—" },
      { label: "Weekly Streak", value: "—" },
      { label: "Program", value: "—" },
    ],
  },
  {
    href: "/nutrition",
    title: "Nutrition",
    description: "Meal plans and macro tracking",
    icon: Apple,
    color: "#16A34A",
    stats: [
      { label: "Calories Today", value: "—" },
      { label: "Protein", value: "—" },
      { label: "Current Diet", value: "—" },
    ],
  },
  {
    href: "/calendar",
    title: "Calendar",
    description: "Your unified schedule",
    icon: Calendar,
    color: "#2563EB",
    stats: [
      { label: "Events Today", value: "—" },
      { label: "Next Up", value: "—" },
      { label: "This Week", value: "—" },
    ],
  },
  {
    href: "/tasks",
    title: "Tasks",
    description: "Personal to-do management",
    icon: CheckSquare,
    color: "#7C3AED",
    stats: [
      { label: "Active", value: "—" },
      { label: "Due Today", value: "—" },
      { label: "Done This Week", value: "—" },
    ],
  },
  {
    href: "/work",
    title: "Work",
    description: "Community Ambulance projects and goals",
    icon: Briefcase,
    color: "#D97706",
    stats: [
      { label: "Active Projects", value: "—" },
      { label: "Goals", value: "—" },
      { label: "Notes", value: "—" },
    ],
  },
  {
    href: "/school",
    title: "School",
    description: "CS degree progress at WGU",
    icon: GraduationCap,
    color: "#2563EB",
    stats: [
      { label: "Progress", value: "44.8%" },
      { label: "Credits", value: "52/116" },
      { label: "Active", value: "4 courses" },
    ],
  },
  {
    href: "/notes",
    title: "Notes",
    description: "Ideas, journal, and reference",
    icon: FileText,
    color: "#A0A0A0",
    stats: [
      { label: "Recent Notes", value: "—" },
      { label: "Categories", value: "—" },
      { label: "Pinned", value: "—" },
    ],
  },
  {
    href: "/settings",
    title: "Settings",
    description: "Customize your command center",
    icon: Settings,
    color: "#A0A0A0",
    stats: [
      { label: "Theme", value: "Dark" },
      { label: "Modules", value: "9" },
      { label: "Version", value: "1.0" },
    ],
  },
]

export default function Dashboard() {
  const [greeting, setGreeting] = useState("Welcome")
  const [dateStr, setDateStr] = useState("")
  const [financeData, setFinanceData] = useState<any>(null)

  useEffect(() => {
    const hour = new Date().getHours()
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening")
    setDateStr(new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }))
    fetch("/api/finance").then(r => r.ok ? r.json() : null).then(d => setFinanceData(d)).catch(() => {})
  }, [])

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#F5F5F5]">
          {greeting}, Brian
        </h1>
        <p className="text-sm text-[#A0A0A0] mt-1">{dateStr}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODULES.map((mod) => {
          const Icon = mod.icon
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="group bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-5 hover:border-[#3D3D3D] hover:shadow-lg hover:shadow-black/20 transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${mod.color}15` }}>
                    <Icon size={20} style={{ color: mod.color }} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#F5F5F5]">{mod.title}</h2>
                    <p className="text-[11px] text-[#A0A0A0]">{mod.description}</p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-[#3D3D3D] group-hover:text-[#A0A0A0] transition-colors" />
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#2D2D2D]">
                {mod.stats.map((stat: any) => {
                  let displayValue = stat.value
                  if (mod.href === "/finance" && financeData) {
                    if (stat.key === "portfolio") displayValue = "$" + (financeData.totalValue || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })
                    if (stat.key === "pl") {
                      const pl = financeData.totalPL || 0
                      displayValue = (pl >= 0 ? "+" : "") + "$" + Math.abs(pl).toLocaleString(undefined, { maximumFractionDigits: 0 })
                    }
                    if (stat.key === "btc") displayValue = "$" + (financeData.prices?.bitcoin?.usd || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })
                  }
                  return (
                  <div key={stat.label}>
                    <p className={`text-xs font-medium ${
                      stat.key === "pl" && financeData?.totalPL >= 0 ? "text-[#16A34A]" :
                      stat.key === "pl" && financeData?.totalPL < 0 ? "text-[#DC2626]" : "text-[#F5F5F5]"
                    }`}>{displayValue}</p>
                    <p className="text-[10px] text-[#555]">{stat.label}</p>
                  </div>
                  )
                })}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
