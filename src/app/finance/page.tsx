"use client"

import { useState, useEffect, useCallback } from "react"
import {
  DollarSign, RefreshCw, TrendingUp, TrendingDown, AlertTriangle,
  Shield, Target, Clock, ChevronRight, Activity, Loader2,
  Pencil, Plus, X, Check,
} from "lucide-react"

interface PortfolioAsset {
  qty: number; avgCost: number; label: string; symbol: string
  currentPrice: number; value: number; cost: number; pl: number; plPct: number
  change24h: number; marketCap: number; allocation: number
}

interface Alert { message: string; color: string }
interface Milestone { price: number; label: string; reached: boolean }

export default function FinancePage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [countdown, setCountdown] = useState(60)
  const [error, setError] = useState("")
  const [showEdit, setShowEdit] = useState(false)
  const [showLogPurchase, setShowLogPurchase] = useState(false)
  const [editForm, setEditForm] = useState({ btcQty: "", btcAvg: "", solQty: "", solAvg: "", ethQty: "", ethAvg: "" })
  const [purchaseForm, setPurchaseForm] = useState({ asset: "bitcoin", amountSpent: "", priceAt: "" })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [chartAsset, setChartAsset] = useState("BTCUSD")

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch("/api/finance")
      if (res.ok) {
        setData(await res.json())
        setError("")
        setCountdown(60)
      } else {
        setError("Failed to fetch market data")
      }
    } catch { setError("Network error") }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(() => fetchData(), 60000)
    return () => clearInterval(interval)
  }, [fetchData])

  useEffect(() => {
    const timer = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000)
    return () => clearInterval(timer)
  }, [])

  const openEdit = () => {
    if (data?.portfolio) {
      const p = data.portfolio
      setEditForm({
        btcQty: String(p.bitcoin?.qty || 0),
        btcAvg: String(p.bitcoin?.avgCost || 0),
        solQty: String(p.solana?.qty || 0),
        solAvg: String(p.solana?.avgCost || 0),
        ethQty: String(p.ethereum?.qty || 0),
        ethAvg: String(p.ethereum?.avgCost || 0),
      })
    }
    setShowEdit(true)
    setShowLogPurchase(false)
  }

  const savePositions = async () => {
    setSaving(true)
    try {
      await fetch("/api/finance/positions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          positions: {
            bitcoin: { qty: parseFloat(editForm.btcQty) || 0, avgCost: parseFloat(editForm.btcAvg) || 0 },
            solana: { qty: parseFloat(editForm.solQty) || 0, avgCost: parseFloat(editForm.solAvg) || 0 },
            ethereum: { qty: parseFloat(editForm.ethQty) || 0, avgCost: parseFloat(editForm.ethAvg) || 0 },
          },
        }),
      })
      setShowEdit(false)
      setToast("Positions updated")
      setTimeout(() => setToast(null), 3000)
      fetchData(true)
    } catch {}
    finally { setSaving(false) }
  }

  const logPurchase = async () => {
    if (!purchaseForm.amountSpent || !purchaseForm.priceAt) return
    setSaving(true)
    try {
      const res = await fetch("/api/finance/positions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logPurchase: {
            asset: purchaseForm.asset,
            amountSpent: parseFloat(purchaseForm.amountSpent),
            priceAt: parseFloat(purchaseForm.priceAt),
          },
        }),
      })
      if (res.ok) {
        const result = await res.json()
        setShowLogPurchase(false)
        setPurchaseForm({ asset: "bitcoin", amountSpent: "", priceAt: "" })
        setToast(`Logged: +${result.addedQty?.toFixed(6)} ${purchaseForm.asset.toUpperCase()} — new avg cost: $${result.newAvgCost?.toFixed(2)}`)
        setTimeout(() => setToast(null), 5000)
        fetchData(true)
      }
    } catch {}
    finally { setSaving(false) }
  }

  const purchasePreview = () => {
    const amt = parseFloat(purchaseForm.amountSpent) || 0
    const price = parseFloat(purchaseForm.priceAt) || 0
    if (!amt || !price) return null
    const newQty = amt / price
    return { newQty, label: purchaseForm.asset === "bitcoin" ? "BTC" : purchaseForm.asset === "solana" ? "SOL" : "ETH" }
  }

  const fmt = (n: number, dec = 2) => n.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })
  const fmtUsd = (n: number) => "$" + fmt(n)
  const fmtPct = (n: number) => (n >= 0 ? "+" : "") + fmt(n) + "%"
  const plColor = (n: number) => n >= 0 ? "text-[#16A34A]" : "text-[#DC2626]"

  if (loading) return (
    <div className="space-y-4">
      <div className="h-8 w-48 bg-[#2D2D2D] rounded animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1,2,3].map(i => <div key={i} className="h-40 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] animate-pulse" />)}
      </div>
      <div className="h-60 bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] animate-pulse" />
    </div>
  )

  if (!data) return <div className="text-center py-20 text-[#A0A0A0]">{error || "No data available"}</div>

  const { portfolio, totalValue, totalPL, totalPLPct, fearGreed, analysis, alerts, deployment, cycle } = data
  const assets = Object.entries(portfolio) as [string, PortfolioAsset][]

  const fgColor = fearGreed.value <= 25 ? "#16A34A" : fearGreed.value <= 40 ? "#16A34A" : fearGreed.value <= 60 ? "#D97706" : fearGreed.value <= 75 ? "#D97706" : "#DC2626"
  const fgLabel = fearGreed.value <= 25 ? "EXTREME FEAR — BUY" : fearGreed.value <= 40 ? "FEAR — ACCUMULATE" : fearGreed.value <= 60 ? "NEUTRAL" : fearGreed.value <= 75 ? "GREED — CAUTION" : "EXTREME GREED — SELL"

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5] flex items-center gap-3">
            <DollarSign className="w-7 h-7 text-[#16A34A]" />Finance
          </h1>
          <p className="text-xs text-[#555] mt-1">
            Last updated: {new Date(data.lastUpdated).toLocaleTimeString()} · Refreshes in {countdown}s
          </p>
        </div>
        <button onClick={() => fetchData(true)} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm hover:text-[#F5F5F5] transition-colors disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />Refresh
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-[#16A34A] text-white px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg">
          <Check className="w-4 h-4 inline mr-2" />{toast}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button onClick={() => { setShowLogPurchase(!showLogPurchase); setShowEdit(false) }}
          className="flex items-center gap-2 px-4 py-2 bg-[#16A34A] text-white rounded-lg text-sm font-medium hover:bg-[#16A34A]/80">
          <Plus className="w-4 h-4" />Log Purchase
        </button>
        <button onClick={openEdit}
          className="flex items-center gap-2 px-3 py-2 bg-[#2D2D2D] text-[#A0A0A0] rounded-lg text-sm hover:text-[#F5F5F5]">
          <Pencil className="w-3.5 h-3.5" />Edit Positions
        </button>
      </div>

      {/* Log Purchase Form */}
      {showLogPurchase && (
        <div className="bg-[#1A1A1A] rounded-xl border border-[#16A34A]/30 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-2"><Plus className="w-4 h-4 text-[#16A34A]" />Log New Purchase</h3>
            <button onClick={() => setShowLogPurchase(false)} className="text-[#555] hover:text-[#F5F5F5]"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] text-[#555] uppercase block mb-1">Asset</label>
              <select value={purchaseForm.asset} onChange={e => setPurchaseForm({ ...purchaseForm, asset: e.target.value })}
                className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]">
                <option value="bitcoin">Bitcoin (BTC)</option>
                <option value="solana">Solana (SOL)</option>
                <option value="ethereum">Ethereum (ETH)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-[#555] uppercase block mb-1">Amount Spent ($)</label>
              <input type="number" value={purchaseForm.amountSpent} onChange={e => setPurchaseForm({ ...purchaseForm, amountSpent: e.target.value })}
                placeholder="1000" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] placeholder:text-[#333]" />
            </div>
            <div>
              <label className="text-[10px] text-[#555] uppercase block mb-1">Price Bought At ($)</label>
              <input type="number" value={purchaseForm.priceAt} onChange={e => setPurchaseForm({ ...purchaseForm, priceAt: e.target.value })}
                placeholder="49000" className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5] placeholder:text-[#333]" />
            </div>
          </div>
          {(() => {
            const preview = purchasePreview()
            if (!preview) return null
            return (
              <div className="bg-[#16A34A]/10 rounded-lg px-3 py-2 text-xs text-[#16A34A]">
                This will add <span className="font-bold">+{preview.newQty.toFixed(6)} {preview.label}</span> to your position and recalculate your average cost.
              </div>
            )
          })()}
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowLogPurchase(false)} className="px-3 py-1.5 text-sm text-[#555] hover:text-[#F5F5F5]">Cancel</button>
            <button onClick={logPurchase} disabled={saving || !purchaseForm.amountSpent || !purchaseForm.priceAt}
              className="px-4 py-1.5 bg-[#16A34A] text-white rounded-lg text-sm font-medium hover:bg-[#16A34A]/80 disabled:opacity-40 flex items-center gap-2">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}Log Purchase
            </button>
          </div>
        </div>
      )}

      {/* Edit Positions Form */}
      {showEdit && (
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2563EB]/30 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-2"><Pencil className="w-4 h-4 text-[#2563EB]" />Edit Positions</h3>
            <button onClick={() => setShowEdit(false)} className="text-[#555] hover:text-[#F5F5F5]"><X className="w-4 h-4" /></button>
          </div>
          <div className="space-y-3">
            {[
              { label: "Bitcoin (BTC)", qtyKey: "btcQty" as const, avgKey: "btcAvg" as const },
              { label: "Solana (SOL)", qtyKey: "solQty" as const, avgKey: "solAvg" as const },
              { label: "Ethereum (ETH)", qtyKey: "ethQty" as const, avgKey: "ethAvg" as const },
            ].map(({ label, qtyKey, avgKey }) => (
              <div key={label} className="grid grid-cols-3 gap-3 items-end">
                <span className="text-xs text-[#F5F5F5] font-medium pb-2">{label}</span>
                <div>
                  <label className="text-[10px] text-[#555] uppercase block mb-1">Quantity</label>
                  <input type="number" step="any" value={editForm[qtyKey]} onChange={e => setEditForm({ ...editForm, [qtyKey]: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
                </div>
                <div>
                  <label className="text-[10px] text-[#555] uppercase block mb-1">Avg Cost ($)</label>
                  <input type="number" step="any" value={editForm[avgKey]} onChange={e => setEditForm({ ...editForm, [avgKey]: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-[#2D2D2D] rounded-lg text-sm text-[#F5F5F5]" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowEdit(false)} className="px-3 py-1.5 text-sm text-[#555] hover:text-[#F5F5F5]">Cancel</button>
            <button onClick={savePositions} disabled={saving}
              className="px-4 py-1.5 bg-[#2563EB] text-white rounded-lg text-sm font-medium hover:bg-[#2563EB]/80 disabled:opacity-40 flex items-center gap-2">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}Save
            </button>
          </div>
        </div>
      )}

      {/* ═══ PORTFOLIO OVERVIEW ═══ */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6">
        <div className="flex items-end gap-4 mb-6">
          <div>
            <p className="text-xs text-[#555] uppercase tracking-wider">Total Portfolio</p>
            <p className="text-4xl font-bold text-[#F5F5F5]">{fmtUsd(totalValue)}</p>
          </div>
          <div className="pb-1">
            <span className={`text-lg font-semibold ${plColor(totalPL)}`}>
              {totalPL >= 0 ? "+" : ""}{fmtUsd(totalPL)} ({fmtPct(totalPLPct)})
            </span>
          </div>
        </div>

        {/* Asset Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {assets.map(([coin, asset]) => (
            <div key={coin} className="bg-[#0D0D0D] rounded-xl border border-[#2D2D2D] p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-[#F5F5F5]">{asset.label}</p>
                  <p className="text-[10px] text-[#555]">{asset.symbol} · {asset.qty.toFixed(coin === "bitcoin" ? 4 : coin === "ethereum" ? 2 : 1)} units</p>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                  asset.change24h >= 0 ? "bg-[#16A34A]/15 text-[#16A34A]" : "bg-[#DC2626]/15 text-[#DC2626]"
                }`}>
                  {fmtPct(asset.change24h)} 24h
                </span>
              </div>
              <p className="text-xl font-bold text-[#F5F5F5]">{fmtUsd(asset.value)}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-[#555]">Price: {fmtUsd(asset.currentPrice)}</span>
                <span className={`text-xs font-medium ${plColor(asset.pl)}`}>
                  {asset.pl >= 0 ? "+" : ""}{fmtUsd(asset.pl)}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-[#555]">Avg: {fmtUsd(asset.avgCost)}</span>
                <span className="text-[10px] text-[#555]">{fmt(asset.allocation, 1)}% of portfolio</span>
              </div>
            </div>
          ))}
        </div>

        {/* Allocation Bar */}
        <div className="mt-4 flex h-3 rounded-full overflow-hidden bg-[#2D2D2D]">
          {assets.map(([coin, asset]) => {
            const colors: Record<string, string> = { bitcoin: "#D97706", solana: "#7C3AED", ethereum: "#2563EB" }
            return <div key={coin} style={{ width: `${asset.allocation}%`, backgroundColor: colors[coin] || "#555" }} className="transition-all duration-500" />
          })}
        </div>
        <div className="flex gap-4 mt-2">
          {assets.map(([coin, asset]) => {
            const colors: Record<string, string> = { bitcoin: "#D97706", solana: "#7C3AED", ethereum: "#2563EB" }
            return (
              <div key={coin} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors[coin] }} />
                <span className="text-[10px] text-[#555]">{asset.symbol} {fmt(asset.allocation, 0)}%</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ═══ MARKET DASHBOARD ═══ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Fear & Greed */}
        <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4 col-span-2 md:col-span-1">
          <p className="text-[10px] text-[#555] uppercase tracking-wider mb-2">Fear & Greed</p>
          <p className="text-3xl font-bold" style={{ color: fgColor }}>{fearGreed.value}</p>
          <p className="text-[10px] font-medium mt-1" style={{ color: fgColor }}>{fgLabel}</p>
        </div>
        {/* 24h Changes */}
        {assets.map(([coin, asset]) => (
          <div key={coin} className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-4">
            <p className="text-[10px] text-[#555] uppercase tracking-wider mb-2">{asset.symbol} 24h</p>
            <p className={`text-2xl font-bold ${plColor(asset.change24h)}`}>{fmtPct(asset.change24h)}</p>
            <p className="text-xs text-[#555] mt-1">{fmtUsd(asset.currentPrice)}</p>
          </div>
        ))}
      </div>

      {/* ═══ LIVE CHART ═══ */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] overflow-hidden">
        <div className="flex items-center gap-2 p-3 border-b border-[#2D2D2D]">
          <Activity className="w-4 h-4 text-[#2563EB]" />
          <h3 className="text-sm font-semibold text-[#F5F5F5]">Live Chart</h3>
          <div className="flex gap-1 ml-auto">
            {[
              { symbol: "BTCUSD", label: "BTC" },
              { symbol: "SOLUSD", label: "SOL" },
              { symbol: "ETHUSD", label: "ETH" },
            ].map(c => (
              <button key={c.symbol} onClick={() => setChartAsset(c.symbol)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  chartAsset === c.symbol ? "bg-[#2563EB] text-white" : "bg-[#2D2D2D] text-[#A0A0A0] hover:text-[#F5F5F5]"
                }`}>{c.label}</button>
            ))}
          </div>
        </div>
        <div className="h-[400px] sm:h-[500px]">
          <iframe
            key={chartAsset}
            src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_chart&symbol=${chartAsset}&interval=D&hidesidetoolbar=0&symboledit=0&saveimage=0&toolbarbg=0D0D0D&theme=dark&style=1&timezone=America%2FLos_Angeles&withdateranges=1&showpopupbutton=0&width=100%25&height=100%25`}
            style={{ width: "100%", height: "100%", border: "none" }}
            allowFullScreen
          />
        </div>
      </div>

      {/* ═══ TECHNICAL LEVELS ═══ */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6">
        <h2 className="text-sm font-semibold text-[#F5F5F5] mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#2563EB]" />Technical Levels
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Object.entries(analysis).map(([coin, a]: [string, any]) => {
            const signalColors: Record<string, { bg: string; text: string }> = {
              green: { bg: "bg-[#16A34A]/15", text: "text-[#16A34A]" },
              amber: { bg: "bg-[#D97706]/15", text: "text-[#D97706]" },
              red: { bg: "bg-[#DC2626]/15", text: "text-[#DC2626]" },
              blue: { bg: "bg-[#2563EB]/15", text: "text-[#2563EB]" },
            }
            const sc = signalColors[a.color] || signalColors.blue
            const allLevels = [...a.levels.resistance.slice().reverse(), ...a.levels.support]
            const coinLabels: Record<string, string> = { bitcoin: "Bitcoin", solana: "Solana", ethereum: "Ethereum" }

            return (
              <div key={coin} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F5F5F5]">{coinLabels[coin] || coin}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${sc.bg} ${sc.text}`}>{a.signal}</span>
                </div>
                <div className="space-y-1">
                  {allLevels.map((level: number, i: number) => {
                    const isResistance = a.levels.resistance.includes(level)
                    const isNearCurrent = Math.abs(a.currentPrice - level) / a.currentPrice < 0.02
                    const isBelowPrice = level < a.currentPrice

                    // Insert current price marker
                    const showCurrentAbove = i > 0 && allLevels[i - 1] > a.currentPrice && level < a.currentPrice

                    return (
                      <div key={level}>
                        {showCurrentAbove && (
                          <div className="flex items-center gap-2 py-1.5 px-3 bg-[#2563EB]/10 rounded border border-[#2563EB]/30">
                            <ChevronRight className="w-3 h-3 text-[#2563EB]" />
                            <span className="text-xs font-bold text-[#2563EB] flex-1">
                              {fmtUsd(a.currentPrice)}
                            </span>
                            <span className="text-[9px] text-[#2563EB]">YOU ARE HERE</span>
                          </div>
                        )}
                        <div className={`flex items-center gap-2 py-1 px-3 rounded ${
                          isNearCurrent ? "bg-[#2563EB]/5" : ""
                        }`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${isResistance ? "bg-[#DC2626]" : "bg-[#16A34A]"}`} />
                          <span className={`text-[11px] flex-1 ${isBelowPrice ? "text-[#16A34A]" : "text-[#DC2626]"}`}>
                            {fmtUsd(level)}
                          </span>
                          <span className="text-[9px] text-[#555]">{isResistance ? "R" : "S"}</span>
                        </div>
                      </div>
                    )
                  })}
                  {/* If price is below all levels */}
                  {a.currentPrice < allLevels[allLevels.length - 1] && (
                    <div className="flex items-center gap-2 py-1.5 px-3 bg-[#2563EB]/10 rounded border border-[#2563EB]/30">
                      <ChevronRight className="w-3 h-3 text-[#2563EB]" />
                      <span className="text-xs font-bold text-[#2563EB] flex-1">{fmtUsd(a.currentPrice)}</span>
                      <span className="text-[9px] text-[#2563EB]">YOU ARE HERE</span>
                    </div>
                  )}
                  {/* If price is above all levels */}
                  {a.currentPrice > allLevels[0] && (
                    <div className="flex items-center gap-2 py-1.5 px-3 bg-[#16A34A]/10 rounded border border-[#16A34A]/30 -order-1">
                      <ChevronRight className="w-3 h-3 text-[#16A34A]" />
                      <span className="text-xs font-bold text-[#16A34A] flex-1">{fmtUsd(a.currentPrice)}</span>
                      <span className="text-[9px] text-[#16A34A]">BREAKOUT</span>
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-[#555] italic">{a.detail}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* ═══ ALERTS & SIGNALS ═══ */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6">
        <h2 className="text-sm font-semibold text-[#F5F5F5] mb-4 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#D97706]" />Alerts & Signals
        </h2>
        <div className="space-y-2">
          {(alerts as Alert[]).map((alert, i) => {
            const colors: Record<string, { bg: string; border: string; text: string; dot: string }> = {
              green: { bg: "bg-[#16A34A]/5", border: "border-l-[#16A34A]", text: "text-[#16A34A]", dot: "bg-[#16A34A]" },
              amber: { bg: "bg-[#D97706]/5", border: "border-l-[#D97706]", text: "text-[#D97706]", dot: "bg-[#D97706]" },
              red: { bg: "bg-[#DC2626]/5", border: "border-l-[#DC2626]", text: "text-[#DC2626]", dot: "bg-[#DC2626]" },
              blue: { bg: "bg-[#2563EB]/5", border: "border-l-[#2563EB]", text: "text-[#2563EB]", dot: "bg-[#2563EB]" },
            }
            const c = colors[alert.color] || colors.blue
            return (
              <div key={i} className={`${c.bg} border-l-2 ${c.border} px-4 py-3 rounded-r-lg`}>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${c.dot} ${alert.color === "green" ? "animate-pulse" : ""}`} />
                  <p className={`text-xs ${c.text}`}>{alert.message}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ═══ DEPLOYMENT PLAN ═══ */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6">
        <h2 className="text-sm font-semibold text-[#F5F5F5] mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-[#7C3AED]" />Deployment Plan
        </h2>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="bg-[#0D0D0D] rounded-lg p-3">
            <p className="text-lg font-bold text-[#F5F5F5]">${deployment.dryPowder.toLocaleString()}</p>
            <p className="text-[10px] text-[#555]">TO DEPLOY</p>
          </div>
          <div className="bg-[#0D0D0D] rounded-lg p-3">
            <p className="text-lg font-bold text-[#D97706]">${deployment.reserve.toLocaleString()}</p>
            <p className="text-[10px] text-[#555]">RESERVE</p>
          </div>
          <div className="bg-[#0D0D0D] rounded-lg p-3">
            <p className="text-lg font-bold text-[#16A34A]">${deployment.weeklyDCA}/wk</p>
            <p className="text-[10px] text-[#555]">DCA</p>
          </div>
        </div>
        <div className="space-y-2">
          {deployment.triggers.map((trigger: any, i: number) => {
            const statusColors: Record<string, { bg: string; text: string }> = {
              WATCHING: { bg: "bg-[#D97706]/15", text: "text-[#D97706]" },
              NOT_TRIGGERED: { bg: "bg-[#555]/15", text: "text-[#555]" },
              TRIGGERED: { bg: "bg-[#16A34A]/15", text: "text-[#16A34A]" },
            }
            const sc = statusColors[trigger.status] || statusColors.NOT_TRIGGERED
            return (
              <div key={i} className="flex items-center gap-3 bg-[#0D0D0D] rounded-lg px-4 py-3">
                <div className="flex-1">
                  <p className="text-xs text-[#F5F5F5]">{trigger.label}</p>
                  <p className="text-[10px] text-[#555]">{trigger.action}</p>
                </div>
                <span className={`text-[9px] font-bold px-2 py-1 rounded ${sc.bg} ${sc.text}`}>{trigger.status.replace("_", " ")}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ═══ CYCLE POSITION ═══ */}
      <div className="bg-[#1A1A1A] rounded-xl border border-[#2D2D2D] p-6">
        <h2 className="text-sm font-semibold text-[#F5F5F5] mb-2 flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2563EB]" />Cycle Position
        </h2>
        <p className="text-[10px] text-[#555] mb-4">Month {cycle.monthsElapsed} of {cycle.monthsTotal} — {cycle.phase} Phase</p>

        {/* Cycle Progress Bar */}
        <div className="relative mb-6">
          <div className="w-full h-4 bg-[#2D2D2D] rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#16A34A] to-[#2563EB] rounded-full transition-all duration-1000" style={{ width: `${cycle.progress}%` }} />
          </div>
          {/* Milestones */}
          <div className="relative mt-2">
            {(cycle.milestones as Milestone[]).map((m, i) => {
              const position = ((m.price - cycle.bottom) / (cycle.target - cycle.bottom)) * 100
              return (
                <div key={i} className="absolute -translate-x-1/2" style={{ left: `${Math.min(100, position)}%` }}>
                  <div className={`w-1 h-3 mx-auto ${m.reached ? "bg-[#16A34A]" : "bg-[#555]"}`} />
                  <p className={`text-[8px] whitespace-nowrap mt-0.5 ${m.reached ? "text-[#16A34A]" : "text-[#555]"}`}>
                    ${(m.price / 1000).toFixed(0)}K
                  </p>
                  <p className="text-[7px] text-[#555] whitespace-nowrap">{m.label}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-10">
          <div>
            <p className="text-xs text-[#555]">Current</p>
            <p className="text-sm font-bold text-[#F5F5F5]">{fmtUsd(cycle.currentPrice)}</p>
          </div>
          <div>
            <p className="text-xs text-[#555]">From Bottom</p>
            <p className="text-sm font-bold text-[#16A34A]">+{fmt(((cycle.currentPrice - cycle.bottom) / cycle.bottom) * 100, 1)}%</p>
          </div>
          <div>
            <p className="text-xs text-[#555]">To Target</p>
            <p className="text-sm font-bold text-[#2563EB]">{fmt(((cycle.target - cycle.currentPrice) / cycle.currentPrice) * 100, 0)}% upside</p>
          </div>
        </div>
      </div>
    </div>
  )
}
