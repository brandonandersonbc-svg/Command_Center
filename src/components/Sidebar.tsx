"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard, DollarSign, Dumbbell, Apple, Calendar,
  CheckSquare, Briefcase, GraduationCap, FileText, Settings,
  Terminal, X, Menu,
} from "lucide-react"
import { useState } from "react"

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/finance", label: "Finance", icon: DollarSign },
  { href: "/fitness", label: "Fitness", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", icon: Apple },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/work", label: "Work", icon: Briefcase },
  { href: "/school", label: "School", icon: GraduationCap },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-[#1A1A1A] border border-[#2D2D2D] text-[#A0A0A0] hover:text-[#F5F5F5]"
      >
        <Menu size={20} />
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/60 z-40" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-56 bg-[#111111] border-r border-[#1E1E1E] z-50 flex flex-col transition-transform duration-200 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}>
        {/* Logo */}
        <div className="px-5 py-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Terminal size={22} className="text-[#2563EB]" />
            <span className="text-sm font-bold text-[#F5F5F5] tracking-wide">Command Center</span>
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-[#A0A0A0] hover:text-[#F5F5F5]">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/20"
                    : "text-[#A0A0A0] hover:text-[#F5F5F5] hover:bg-[#1A1A1A]"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#1E1E1E]">
          <p className="text-xs text-[#A0A0A0]">Brian Rogers</p>
          <p className="text-[10px] text-[#555]">Command Center v1.0</p>
        </div>
      </aside>
    </>
  )
}
