"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Apple, Search, Plus, X, Loader2, Droplets, Flame, Target, TrendingUp,
  Coffee, Sun, Moon as MoonIcon, Cookie, ChevronLeft, ChevronRight, Settings,
} from "lucide-react"

interface Food { id: string; name: string; brand: string | null; category: string | null; servingSize: number; servingUnit: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; sodium: number; isCustom: number }
interface FoodLogEntry { id: string; date: string; meal: string; foodId: string | null; foodName: string; servings: number; calories: number; protein: number; carbs: number; fat: number; notes: string | null }
interface DaySummary { date: string; targetCalories: number; targetProtein: number; targetCarbs: number; targetFat: number; totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number; waterGlasses: number; bodyweight: number | null }

const MEALS = [
  { key: "breakfast", label: "Breakfast", icon: Coffee, color: "text-[#D97706]" },
  { key: "lunch", label: "Lunch", icon: Sun, color: "text-[#16A34A]" },
  { key: "dinner", label: "Dinner", icon: MoonIcon, color: "text-[#2563EB]" },
  { key: "snacks", label: "Snacks", icon: Cookie, color: "text-[#7C3AED]" },
]

const FOOD_CATEGORIES = ["All", "Protein", "Carbs", "Fats", "Vegetables", "Meals", "Custom"]

export default function NutritionPage() {
  const [activeTab, setActiveTab] = useState<"today" | "log" | "foods" | "goals">("today")
  const [date, setDate] = useState("")

  useEffect(() => { if (!date) setDate(new Date().toISOString().slice(0, 10)) }, [date])
  const [foodLog, setFoodLog] = useState<FoodLogEntry[]>([])
  const [daySummary, setDaySummary] = useState<DaySummary | null>(null)
  const [foods, setFoods] = useState<Food[]>([])
  const [loading, setLoading] = useState(true)

  // Add food form
  const [addingMeal, setAddingMeal] = useState<string | null>(null)
  const [foodSearch, setFoodSearch] = useState("")
  const [searchResults, setSearchResults] = useState<Food[]>([])
  const [selectedFood, setSelectedFood] = useState<Food | null>(null)
  const [servings, setServings] = useState("1")
  const [saving, setSaving] = useState(false)

  // Custom food form
  const [showAddCustom, setShowAddCustom] = useState(false)
  const [customForm, setCustomForm] = useState({ name: "", calories: "", protein: "", carbs: "", fat: "", servingSize: "1", servingUnit: "serving", category: "Custom" })

  // Goals form
  const [showGoals, setShowGoals] = useState(false)
  const [goalForm, setGoalForm] = useState({ targetCalories: 2500, targetProtein: 180, targetCarbs: 300, targetFat: 80 })

  // Food search
  const [foodBrowseSearch, setFoodBrowseSearch] = useState("")
  const [foodBrowseCategory, setFoodBrowseCategory] = useState("All")

  const fetchDay = useCallback(async (d: string) => {
    setLoading(true)
    try {
      const [logRes, sumRes] = await Promise.all([
        fetch(`/api/nutrition?date=${d}`),
        fetch(`/api/nutrition/summary?date=${d}`),
      ])
      if (logRes.ok) { const data = await logRes.json(); setFoodLog(data.logs || []) }
      if (sumRes.ok) { const data = await sumRes.json(); setDaySummary(data) }
    } catch {}
    setLoading(false)
  }, [])

  const fetchFoods = useCallback(async () => {
    try {
      const res = await fetch("/api/nutrition/foods")
      if (res.ok) setFoods((await res.json()).foods || [])
    } catch {}
  }, [])

  useEffect(() => { fetchDay(date) }, [date, fetchDay])
  useEffect(() => { fetchFoods() }, [fetchFoods])

  const searchFoods = async (q: string) => {
    setFoodSearch(q)
    if (q.length < 2) { setSearchResults([]); return }
    try {
      const res = await fetch(`/api/nutrition/foods?search=${encodeURIComponent(q)}`)
      if (res.ok) setSearchResults((await res.json()).foods || [])
    } catch {}
  }

  const addFoodToLog = async () => {
    if (!selectedFood || !addingMeal) return
    setSaving(true)
    const s = parseFloat(servings) || 1
    await fetch("/api/nutrition", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date, meal: addingMeal, foodId: selectedFood.id, foodName: selectedFood.name,
        servings: s, calories: selectedFood.calories, protein: selectedFood.protein,
        carbs: selectedFood.carbs, fat: selectedFood.fat,
      }),
    })
    setAddingMeal(null); setSelectedFood(null); setServings("1"); setFoodSearch(""); setSearchResults([])
    fetchDay(date)
    setSaving(false)
  }

  const removeFoodLog = async (id: string) => {
    await fetch(`/api/nutrition?id=${id}&date=${date}`, { method: "DELETE" })
    fetchDay(date)
  }

  const addCustomFood = async () => {
    if (!customForm.name.trim() || !customForm.calories) return
    setSaving(true)
    await fetch("/api/nutrition/foods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...customForm, calories: parseFloat(customForm.calories), protein: parseFloat(customForm.protein) || 0, carbs: parseFloat(customForm.carbs) || 0, fat: parseFloat(customForm.fat) || 0, servingSize: parseFloat(customForm.servingSize) || 1 }),
    })
    setShowAddCustom(false)
    setCustomForm({ name: "", calories: "", protein: "", carbs: "", fat: "", servingSize: "1", servingUnit: "serving", category: "Custom" })
    fetchFoods()
    setSaving(false)
  }

  const saveGoals = async () => {
    await fetch("/api/nutrition/summary", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, ...goalForm }),
    })
    setShowGoals(false)
    fetchDay(date)
  }

  const addWater = async () => {
    const current = daySummary?.waterGlasses || 0
    await fetch("/api/nutrition/summary", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, waterGlasses: current + 1 }),
    })
    fetchDay(date)
  }

  const changeDate = (dir: number) => {
    const d = new Date(date + "T12:00:00")
    d.setDate(d.getDate() + dir)
    setDate(d.toISOString().slice(0, 10))
  }

  const target = daySummary || { targetCalories: 2500, targetProtein: 180, targetCarbs: 300, targetFat: 80, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, waterGlasses: 0 }
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 }
  for (const l of foodLog) { totals.calories += Number(l.calories) || 0; totals.protein += Number(l.protein) || 0; totals.carbs += Number(l.carbs) || 0; totals.fat += Number(l.fat) || 0 }

  const calPct = target.targetCalories > 0 ? Math.min(100, Math.round((totals.calories / target.targetCalories) * 100)) : 0
  const proPct = target.targetProtein > 0 ? Math.min(100, Math.round((totals.protein / target.targetProtein) * 100)) : 0
  const carbPct = target.targetCarbs > 0 ? Math.min(100, Math.round((totals.carbs / target.targetCarbs) * 100)) : 0
  const fatPct = target.targetFat > 0 ? Math.min(100, Math.round((totals.fat / target.targetFat) * 100)) : 0

  const dateLabel = new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })
  const [isToday, setIsToday] = useState(true)
  useEffect(() => { setIsToday(date === new Date().toISOString().slice(0, 10)) }, [date])

  const filteredFoods = foods.filter(f => {
    if (foodBrowseCategory !== "All" && f.category !== foodBrowseCategory && !(foodBrowseCategory === "Custom" && f.isCustom)) return false
    if (foodBrowseSearch && !f.name.toLowerCase().includes(foodBrowseSearch.toLowerCase())) return false
    return true
  })

  if (loading && activeTab === "today") return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#16A34A]" /></div>

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3"><Apple className="w-7 h-7 text-[#16A34A]" />Nutrition</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">Track calories, macros, and meals</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {([["today", "Today", Flame], ["log", "History", TrendingUp], ["foods", "Foods", Search], ["goals", "Goals", Target]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${activeTab === key ? "bg-[#16A34A] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] hover:text-[#F5F5F5] border border-[#2D2D2D]"}`}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* ═══ TODAY ═══ */}
      {activeTab === "today" && (
        <div className="space-y-6">
          {/* Date Nav */}
          <div className="flex items-center justify-between bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3">
            <button onClick={() => changeDate(-1)} className="p-2 rounded-lg hover:bg-[#2D2D2D] text-[#A0A0A0]"><ChevronLeft className="w-5 h-5" /></button>
            <div className="text-center">
              <p className="text-sm font-semibold text-[#F5F5F5]">{isToday ? "Today" : dateLabel}</p>
              {!isToday && <p className="text-[10px] text-[#A0A0A0]">{dateLabel}</p>}
            </div>
            <button onClick={() => changeDate(1)} className="p-2 rounded-lg hover:bg-[#2D2D2D] text-[#A0A0A0]"><ChevronRight className="w-5 h-5" /></button>
          </div>

          {/* Calorie Ring + Macros */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6 flex flex-col items-center">
              <svg viewBox="0 0 36 36" className="w-32 h-32 mb-3">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#2D2D2D" strokeWidth="2.5" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke={calPct >= 100 ? "#DC2626" : calPct >= 80 ? "#D97706" : "#16A34A"} strokeWidth="2.5"
                  strokeDasharray={`${calPct} ${100 - calPct}`} strokeDashoffset="25" strokeLinecap="round" />
                <text x="18" y="16" textAnchor="middle" className="text-[8px] font-bold" fill="#F5F5F5">{Math.round(totals.calories)}</text>
                <text x="18" y="22" textAnchor="middle" className="text-[4px]" fill="#A0A0A0">/ {target.targetCalories} cal</text>
              </svg>
              <p className="text-sm font-semibold text-[#F5F5F5]">{calPct}% of daily goal</p>
              <p className="text-[10px] text-[#A0A0A0]">{Math.max(0, target.targetCalories - totals.calories)} cal remaining</p>
            </div>

            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6 space-y-4">
              {/* Protein */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-[#F5F5F5]">Protein</span>
                  <span className="text-xs text-[#A0A0A0]">{Math.round(totals.protein)}g / {target.targetProtein}g</span>
                </div>
                <div className="h-2.5 bg-[#2D2D2D] rounded-full overflow-hidden">
                  <div className="h-full bg-[#DC2626] rounded-full transition-all" style={{ width: `${proPct}%` }} />
                </div>
              </div>
              {/* Carbs */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-[#F5F5F5]">Carbs</span>
                  <span className="text-xs text-[#A0A0A0]">{Math.round(totals.carbs)}g / {target.targetCarbs}g</span>
                </div>
                <div className="h-2.5 bg-[#2D2D2D] rounded-full overflow-hidden">
                  <div className="h-full bg-[#2563EB] rounded-full transition-all" style={{ width: `${carbPct}%` }} />
                </div>
              </div>
              {/* Fat */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-[#F5F5F5]">Fat</span>
                  <span className="text-xs text-[#A0A0A0]">{Math.round(totals.fat)}g / {target.targetFat}g</span>
                </div>
                <div className="h-2.5 bg-[#2D2D2D] rounded-full overflow-hidden">
                  <div className="h-full bg-[#D97706] rounded-full transition-all" style={{ width: `${fatPct}%` }} />
                </div>
              </div>
              {/* Water */}
              <div className="flex items-center justify-between pt-2 border-t border-[#2D2D2D]">
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#60A5FA]" />
                  <span className="text-xs text-[#F5F5F5]">{target.waterGlasses || 0} glasses</span>
                </div>
                <button onClick={addWater} className="px-3 py-1 bg-[#2563EB]/15 text-[#60A5FA] rounded-lg text-xs hover:bg-[#2563EB]/25">+ Water</button>
              </div>
            </div>
          </div>

          {/* Meals */}
          {MEALS.map(meal => {
            const mealLogs = foodLog.filter(l => l.meal === meal.key)
            const mealCals = mealLogs.reduce((s, l) => s + (Number(l.calories) || 0), 0)
            const MealIcon = meal.icon
            return (
              <div key={meal.key} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#2D2D2D]">
                  <div className="flex items-center gap-2">
                    <MealIcon className={`w-4 h-4 ${meal.color}`} />
                    <span className="text-sm font-semibold text-[#F5F5F5]">{meal.label}</span>
                    {mealCals > 0 && <span className="text-xs text-[#A0A0A0]">{Math.round(mealCals)} cal</span>}
                  </div>
                  <button onClick={() => { setAddingMeal(meal.key); setFoodSearch(""); setSearchResults([]); setSelectedFood(null) }}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-[#16A34A] hover:bg-[#16A34A]/10 rounded-lg"><Plus className="w-3 h-3" />Add</button>
                </div>
                {mealLogs.length > 0 && (
                  <div>
                    {mealLogs.map(entry => (
                      <div key={entry.id} className="flex items-center justify-between px-4 py-2 border-b border-[#2D2D2D]/30 last:border-0 hover:bg-[#2D2D2D]/10">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-[#F5F5F5] truncate">{entry.foodName}</p>
                          <p className="text-[10px] text-[#555]">{entry.servings !== 1 ? `${entry.servings} servings · ` : ""}{Math.round(Number(entry.protein))}p · {Math.round(Number(entry.carbs))}c · {Math.round(Number(entry.fat))}f</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-medium text-[#F5F5F5]">{Math.round(Number(entry.calories))}</span>
                          <button onClick={() => removeFoodLog(entry.id)}><X className="w-3.5 h-3.5 text-[#555] hover:text-[#DC2626]" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {/* Add Food Modal */}
          {addingMeal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setAddingMeal(null)}>
              <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-lg w-full p-5 space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#F5F5F5]">Add to {MEALS.find(m => m.key === addingMeal)?.label}</h3>
                  <button onClick={() => setAddingMeal(null)}><X className="w-4 h-4 text-[#A0A0A0]" /></button>
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A0A0]" />
                  <input value={foodSearch} onChange={e => searchFoods(e.target.value)} placeholder="Search foods..." autoFocus
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none focus:border-[#16A34A]" />
                </div>

                {searchResults.length > 0 && !selectedFood && (
                  <div className="max-h-60 overflow-y-auto bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg">
                    {searchResults.map(food => (
                      <button key={food.id} onClick={() => setSelectedFood(food)}
                        className="w-full text-left px-3 py-2.5 hover:bg-[#2D2D2D]/30 border-b border-[#2D2D2D]/30 last:border-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-[#F5F5F5]">{food.name}</span>
                          <span className="text-xs text-[#A0A0A0]">{food.calories} cal</span>
                        </div>
                        <p className="text-[10px] text-[#555]">{food.servingSize} {food.servingUnit} · {food.protein}p · {food.carbs}c · {food.fat}f</p>
                      </button>
                    ))}
                  </div>
                )}

                {selectedFood && (
                  <div className="bg-[#0D0D0D] border border-[#16A34A]/30 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#F5F5F5]">{selectedFood.name}</p>
                        <p className="text-[10px] text-[#A0A0A0]">per {selectedFood.servingSize} {selectedFood.servingUnit}</p>
                      </div>
                      <button onClick={() => setSelectedFood(null)} className="text-xs text-[#DC2626]">Change</button>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div><p className="text-sm font-bold text-[#F5F5F5]">{Math.round(selectedFood.calories * (parseFloat(servings) || 1))}</p><p className="text-[9px] text-[#A0A0A0]">cal</p></div>
                      <div><p className="text-sm font-bold text-[#DC2626]">{Math.round(selectedFood.protein * (parseFloat(servings) || 1))}g</p><p className="text-[9px] text-[#A0A0A0]">protein</p></div>
                      <div><p className="text-sm font-bold text-[#2563EB]">{Math.round(selectedFood.carbs * (parseFloat(servings) || 1))}g</p><p className="text-[9px] text-[#A0A0A0]">carbs</p></div>
                      <div><p className="text-sm font-bold text-[#D97706]">{Math.round(selectedFood.fat * (parseFloat(servings) || 1))}g</p><p className="text-[9px] text-[#A0A0A0]">fat</p></div>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="text-xs text-[#A0A0A0]">Servings:</label>
                      <input value={servings} onChange={e => setServings(e.target.value)} type="number" step="0.5" min="0.25"
                        className="w-20 px-3 py-1.5 bg-[#1A1A1A] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] text-center" />
                    </div>
                  </div>
                )}

                <div className="flex justify-between">
                  <button onClick={() => { setAddingMeal(null); setShowAddCustom(true) }} className="text-xs text-[#2563EB] hover:underline">+ Add custom food</button>
                  <div className="flex gap-2">
                    <button onClick={() => setAddingMeal(null)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm">Cancel</button>
                    <button onClick={addFoodToLog} disabled={!selectedFood || saving} className="px-4 py-2 bg-[#16A34A] text-white rounded-lg text-sm font-medium disabled:opacity-40">{saving ? "Adding..." : "Add to Meal"}</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ HISTORY ═══ */}
      {activeTab === "log" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3">
            <button onClick={() => changeDate(-1)} className="p-2 rounded-lg hover:bg-[#2D2D2D] text-[#A0A0A0]"><ChevronLeft className="w-5 h-5" /></button>
            <p className="text-sm font-semibold text-[#F5F5F5]">{dateLabel}</p>
            <button onClick={() => changeDate(1)} className="p-2 rounded-lg hover:bg-[#2D2D2D] text-[#A0A0A0]"><ChevronRight className="w-5 h-5" /></button>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3 text-center">
              <p className="text-lg font-bold text-[#F5F5F5]">{Math.round(totals.calories)}</p>
              <p className="text-[9px] text-[#A0A0A0] uppercase">Calories</p>
            </div>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3 text-center">
              <p className="text-lg font-bold text-[#DC2626]">{Math.round(totals.protein)}g</p>
              <p className="text-[9px] text-[#A0A0A0] uppercase">Protein</p>
            </div>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3 text-center">
              <p className="text-lg font-bold text-[#2563EB]">{Math.round(totals.carbs)}g</p>
              <p className="text-[9px] text-[#A0A0A0] uppercase">Carbs</p>
            </div>
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-3 text-center">
              <p className="text-lg font-bold text-[#D97706]">{Math.round(totals.fat)}g</p>
              <p className="text-[9px] text-[#A0A0A0] uppercase">Fat</p>
            </div>
          </div>

          {foodLog.length === 0 ? (
            <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-12 text-center">
              <Apple className="w-12 h-12 text-[#2D2D2D] mx-auto mb-3" />
              <p className="text-[#A0A0A0]">No meals logged for this date</p>
            </div>
          ) : MEALS.map(meal => {
            const mealLogs = foodLog.filter(l => l.meal === meal.key)
            if (mealLogs.length === 0) return null
            const MealIcon = meal.icon
            return (
              <div key={meal.key} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D]">
                <div className="px-4 py-2 border-b border-[#2D2D2D] flex items-center gap-2">
                  <MealIcon className={`w-3.5 h-3.5 ${meal.color}`} />
                  <span className="text-xs font-semibold text-[#F5F5F5]">{meal.label}</span>
                </div>
                {mealLogs.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between px-4 py-2 border-b border-[#2D2D2D]/30 last:border-0">
                    <span className="text-xs text-[#F5F5F5]">{entry.foodName}</span>
                    <span className="text-xs text-[#A0A0A0]">{Math.round(Number(entry.calories))} cal</span>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* ═══ FOODS ═══ */}
      {activeTab === "foods" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A0A0]" />
              <input value={foodBrowseSearch} onChange={e => setFoodBrowseSearch(e.target.value)} placeholder="Search food database..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#1A1A1A] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] placeholder:text-[#555] focus:outline-none focus:border-[#16A34A]" />
            </div>
            <button onClick={() => setShowAddCustom(true)} className="flex items-center gap-2 px-4 py-2.5 bg-[#16A34A] text-white rounded-lg text-sm font-medium"><Plus className="w-4 h-4" />Add Custom Food</button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            {FOOD_CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setFoodBrowseCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${foodBrowseCategory === cat ? "bg-[#16A34A] text-white" : "bg-[#1A1A1A] text-[#A0A0A0] border border-[#2D2D2D]"}`}>{cat}</button>
            ))}
          </div>

          <p className="text-xs text-[#A0A0A0]">{filteredFoods.length} foods</p>

          <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
            <div className="grid grid-cols-5 gap-2 px-4 py-2 border-b border-[#2D2D2D] text-[10px] text-[#A0A0A0] uppercase tracking-wider">
              <span className="col-span-2">Food</span><span>Cal</span><span>P / C / F</span><span>Serving</span>
            </div>
            {filteredFoods.slice(0, 50).map(food => (
              <div key={food.id} className="grid grid-cols-5 gap-2 px-4 py-2.5 border-b border-[#2D2D2D]/30 hover:bg-[#2D2D2D]/10">
                <div className="col-span-2">
                  <p className="text-xs text-[#F5F5F5]">{food.name}</p>
                  {food.category && <span className="text-[9px] text-[#555]">{food.category}</span>}
                </div>
                <span className="text-xs font-medium text-[#F5F5F5]">{food.calories}</span>
                <span className="text-[10px] text-[#A0A0A0]">{food.protein} / {food.carbs} / {food.fat}</span>
                <span className="text-[10px] text-[#555]">{food.servingSize} {food.servingUnit}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ GOALS ═══ */}
      {activeTab === "goals" && (
        <div className="space-y-6">
          <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-2"><Target className="w-4 h-4 text-[#16A34A]" />Daily Targets</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-[10px] text-[#A0A0A0] uppercase">Calories</label>
                <input type="number" value={goalForm.targetCalories} onChange={e => setGoalForm({ ...goalForm, targetCalories: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] text-center" />
              </div>
              <div>
                <label className="text-[10px] text-[#A0A0A0] uppercase">Protein (g)</label>
                <input type="number" value={goalForm.targetProtein} onChange={e => setGoalForm({ ...goalForm, targetProtein: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] text-center" />
              </div>
              <div>
                <label className="text-[10px] text-[#A0A0A0] uppercase">Carbs (g)</label>
                <input type="number" value={goalForm.targetCarbs} onChange={e => setGoalForm({ ...goalForm, targetCarbs: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] text-center" />
              </div>
              <div>
                <label className="text-[10px] text-[#A0A0A0] uppercase">Fat (g)</label>
                <input type="number" value={goalForm.targetFat} onChange={e => setGoalForm({ ...goalForm, targetFat: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] text-center" />
              </div>
            </div>
            <button onClick={saveGoals} className="px-4 py-2 bg-[#16A34A] text-white rounded-lg text-sm font-medium">Save Goals</button>
          </div>

          <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F5F5]">Quick Presets</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button onClick={() => setGoalForm({ targetCalories: 1800, targetProtein: 150, targetCarbs: 180, targetFat: 60 })}
                className="bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg p-4 text-left hover:border-[#16A34A]/30">
                <p className="text-sm font-medium text-[#F5F5F5]">Fat Loss</p>
                <p className="text-[10px] text-[#A0A0A0] mt-1">1,800 cal · 150p · 180c · 60f</p>
              </button>
              <button onClick={() => setGoalForm({ targetCalories: 2500, targetProtein: 180, targetCarbs: 300, targetFat: 80 })}
                className="bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg p-4 text-left hover:border-[#16A34A]/30">
                <p className="text-sm font-medium text-[#F5F5F5]">Maintenance</p>
                <p className="text-[10px] text-[#A0A0A0] mt-1">2,500 cal · 180p · 300c · 80f</p>
              </button>
              <button onClick={() => setGoalForm({ targetCalories: 3200, targetProtein: 220, targetCarbs: 400, targetFat: 100 })}
                className="bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg p-4 text-left hover:border-[#16A34A]/30">
                <p className="text-sm font-medium text-[#F5F5F5]">Bulking</p>
                <p className="text-[10px] text-[#A0A0A0] mt-1">3,200 cal · 220p · 400c · 100f</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Food Modal */}
      {showAddCustom && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAddCustom(false)}>
          <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] max-w-md w-full p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-[#F5F5F5]">Add Custom Food</h3><button onClick={() => setShowAddCustom(false)}><X className="w-4 h-4 text-[#A0A0A0]" /></button></div>
            <input value={customForm.name} onChange={e => setCustomForm({ ...customForm, name: e.target.value })} placeholder="Food name *" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
            <div className="grid grid-cols-2 gap-3">
              <input value={customForm.servingSize} onChange={e => setCustomForm({ ...customForm, servingSize: e.target.value })} placeholder="Serving size" className="px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
              <input value={customForm.servingUnit} onChange={e => setCustomForm({ ...customForm, servingUnit: e.target.value })} placeholder="Unit (oz, cup, etc)" className="px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <div><label className="text-[9px] text-[#A0A0A0] uppercase">Calories *</label><input value={customForm.calories} onChange={e => setCustomForm({ ...customForm, calories: e.target.value })} type="number" className="w-full mt-1 px-2 py-1.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" /></div>
              <div><label className="text-[9px] text-[#A0A0A0] uppercase">Protein</label><input value={customForm.protein} onChange={e => setCustomForm({ ...customForm, protein: e.target.value })} type="number" className="w-full mt-1 px-2 py-1.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" /></div>
              <div><label className="text-[9px] text-[#A0A0A0] uppercase">Carbs</label><input value={customForm.carbs} onChange={e => setCustomForm({ ...customForm, carbs: e.target.value })} type="number" className="w-full mt-1 px-2 py-1.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" /></div>
              <div><label className="text-[9px] text-[#A0A0A0] uppercase">Fat</label><input value={customForm.fat} onChange={e => setCustomForm({ ...customForm, fat: e.target.value })} type="number" className="w-full mt-1 px-2 py-1.5 bg-[#0D0D0D] border border-[#2D2D2D] rounded text-xs text-[#F5F5F5] text-center" /></div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowAddCustom(false)} className="px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm">Cancel</button>
              <button onClick={addCustomFood} disabled={!customForm.name.trim() || !customForm.calories || saving} className="px-4 py-2 bg-[#16A34A] text-white rounded-lg text-sm font-medium disabled:opacity-40">{saving ? "Saving..." : "Add Food"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
