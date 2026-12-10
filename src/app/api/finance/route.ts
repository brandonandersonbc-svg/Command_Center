import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const DEFAULT_POSITIONS: Record<string, { qty: number; avgCost: number; label: string; symbol: string }> = {
  bitcoin: { qty: 0.21446188, avgCost: 46884.64, label: "Bitcoin", symbol: "BTC" },
  solana: { qty: 168.64663489, avgCost: 59.92, label: "Solana", symbol: "SOL" },
  ethereum: { qty: 4.44371343, avgCost: 1442.87, label: "Ethereum", symbol: "ETH" },
}

const LABELS: Record<string, { label: string; symbol: string }> = {
  bitcoin: { label: "Bitcoin", symbol: "BTC" },
  solana: { label: "Solana", symbol: "SOL" },
  ethereum: { label: "Ethereum", symbol: "ETH" },
}

async function getPositions(): Promise<Record<string, { qty: number; avgCost: number; label: string; symbol: string }>> {
  try {
    const rows: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "PortfolioPosition"`)
    if (rows.length > 0) {
      const positions: Record<string, { qty: number; avgCost: number; label: string; symbol: string }> = {}
      for (const r of rows) {
        const lbl = LABELS[r.asset] || { label: r.asset, symbol: r.asset.toUpperCase() }
        positions[r.asset] = { qty: Number(r.qty), avgCost: Number(r.avgCost), ...lbl }
      }
      // Fill in any missing assets from defaults
      for (const [asset, def] of Object.entries(DEFAULT_POSITIONS)) {
        if (!positions[asset]) positions[asset] = def
      }
      return positions
    }
  } catch {}
  return DEFAULT_POSITIONS
}

const KEY_LEVELS: Record<string, { support: number[]; resistance: number[]; breakoutTarget: number; cycleTarget: number }> = {
  bitcoin: {
    support: [47000, 45000, 43000],
    resistance: [50000, 52000, 55000],
    breakoutTarget: 65000,
    cycleTarget: 175000,
  },
  solana: {
    support: [58, 55, 52],
    resistance: [63, 68, 75],
    breakoutTarget: 100,
    cycleTarget: 400,
  },
  ethereum: {
    support: [1400, 1350, 1300],
    resistance: [1500, 1600, 1800],
    breakoutTarget: 2500,
    cycleTarget: 8000,
  },
}

const DEPLOYMENT_PLAN = {
  dryPowder: 8000,
  reserve: 10000,
  weeklyDCA: 500,
  triggers: [
    { label: "BTC holds $49K for 1 week", action: "Deploy $2,500", status: "WATCHING" },
    { label: "BTC breaks $52K daily close", action: "Deploy $2,500", status: "NOT_TRIGGERED" },
    { label: "BTC dips to $44-45K", action: "Deploy $3,000", status: "NOT_TRIGGERED" },
  ],
}

function getSignal(price: number, levels: { support: number[]; resistance: number[] }): { signal: string; color: string; detail: string } {
  const nearestSupport = levels.support.find(s => price > s * 0.97 && price < s * 1.03)
  const nearestResistance = levels.resistance.find(r => price > r * 0.97 && price < r * 1.03)
  const belowAllSupport = price < levels.support[levels.support.length - 1]
  const aboveAllResistance = price > levels.resistance[0]

  if (belowAllSupport) return { signal: "BELOW SUPPORT", color: "red", detail: "Price below all support levels — high risk zone" }
  if (nearestSupport) return { signal: "BUY ZONE", color: "green", detail: `Testing support at $${nearestSupport.toLocaleString()}` }
  if (nearestResistance) return { signal: "AT RESISTANCE", color: "amber", detail: `Testing resistance at $${nearestResistance.toLocaleString()}` }
  if (aboveAllResistance) return { signal: "BREAKOUT", color: "green", detail: "Above all resistance — momentum confirmed" }
  return { signal: "HOLD", color: "blue", detail: "Mid-range — no immediate action" }
}

function generateAlerts(prices: Record<string, any>, fearGreed: { value: number; classification: string }): { message: string; color: string }[] {
  const alerts: { message: string; color: string }[] = []
  const btc = prices.bitcoin?.usd || 0
  const sol = prices.solana?.usd || 0
  const eth = prices.ethereum?.usd || 0
  const btcChange = prices.bitcoin?.usd_24h_change || 0
  const solChange = prices.solana?.usd_24h_change || 0

  // Fear & Greed
  if (fearGreed.value <= 25) alerts.push({ message: `Fear & Greed at ${fearGreed.value} (Extreme Fear) — historically excellent time to accumulate`, color: "green" })
  else if (fearGreed.value <= 40) alerts.push({ message: `Fear & Greed at ${fearGreed.value} (Fear) — historically good time to accumulate`, color: "green" })
  else if (fearGreed.value >= 75) alerts.push({ message: `Fear & Greed at ${fearGreed.value} (Extreme Greed) — consider taking profits`, color: "red" })

  // BTC levels
  if (btc < 48000) alerts.push({ message: `BTC below $48K ($${btc.toLocaleString()}) — potential buy zone`, color: "green" })
  if (btc > 52000) alerts.push({ message: `BTC above $52K — breakout confirmed, consider deploying`, color: "green" })
  if (btc > 50000 && btcChange < -2) alerts.push({ message: `BTC pulling back from $50K+ (${btcChange.toFixed(1)}%) — watch for support`, color: "amber" })
  if (btc < 45000) alerts.push({ message: `BTC at $${btc.toLocaleString()} — approaching cycle bottom zone`, color: "green" })

  // SOL relative to BTC
  const btcPctFromBottom = ((btc - 43000) / 43000) * 100
  const solPctFromBottom = ((sol - 56) / 56) * 100
  const solLag = btcPctFromBottom - solPctFromBottom
  if (solLag > 5) alerts.push({ message: `SOL lagging BTC by ${solLag.toFixed(1)}% — potential catch-up opportunity`, color: "amber" })

  // Big daily moves
  if (btcChange < -5) alerts.push({ message: `BTC down ${Math.abs(btcChange).toFixed(1)}% today — sharp selloff, assess support levels`, color: "red" })
  if (btcChange > 5) alerts.push({ message: `BTC up ${btcChange.toFixed(1)}% today — strong momentum, don't chase`, color: "amber" })
  if (solChange < -5) alerts.push({ message: `SOL down ${Math.abs(solChange).toFixed(1)}% today — potential dip buy`, color: "green" })

  // Deployment triggers
  if (btc >= 55000) alerts.push({ message: `BTC at $55K+ — DEPLOYMENT TRIGGER: Deploy $5,000`, color: "green" })
  if (btc >= 60000) alerts.push({ message: `BTC at $60K+ — DEPLOYMENT TRIGGER: Go all in`, color: "green" })

  if (alerts.length === 0) alerts.push({ message: "No significant signals — DCA $500/week continues", color: "blue" })

  return alerts
}

export async function GET() {
  try {
    // Fetch live prices from CoinGecko
    const priceRes = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,solana,ethereum&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true&include_last_updated_at=true",
      { next: { revalidate: 30 } }
    )
    const prices = priceRes.ok ? await priceRes.json() : {}

    // Fetch Fear & Greed Index
    let fearGreed = { value: 50, classification: "Neutral" }
    try {
      const fgRes = await fetch("https://api.alternative.me/fng/?limit=1", { next: { revalidate: 300 } })
      if (fgRes.ok) {
        const fgData = await fgRes.json()
        if (fgData?.data?.[0]) {
          fearGreed = {
            value: parseInt(fgData.data[0].value),
            classification: fgData.data[0].value_classification,
          }
        }
      }
    } catch {}

    // Calculate portfolio
    const POSITIONS = await getPositions()
    const portfolio: Record<string, any> = {}
    let totalValue = 0
    let totalCost = 0

    for (const [coin, pos] of Object.entries(POSITIONS)) {
      const currentPrice = prices[coin]?.usd || 0
      const value = pos.qty * currentPrice
      const cost = pos.qty * pos.avgCost
      const pl = value - cost
      const plPct = cost > 0 ? (pl / cost) * 100 : 0

      portfolio[coin] = {
        ...pos,
        currentPrice,
        value,
        cost,
        pl,
        plPct,
        change24h: prices[coin]?.usd_24h_change || 0,
        marketCap: prices[coin]?.usd_market_cap || 0,
        volume24h: prices[coin]?.usd_24h_vol || 0,
      }

      totalValue += value
      totalCost += cost
    }

    const totalPL = totalValue - totalCost
    const totalPLPct = totalCost > 0 ? (totalPL / totalCost) * 100 : 0

    // Calculate allocation
    for (const coin of Object.keys(portfolio)) {
      portfolio[coin].allocation = totalValue > 0 ? (portfolio[coin].value / totalValue) * 100 : 0
    }

    // Technical analysis per asset
    const analysis: Record<string, any> = {}
    for (const [coin, levels] of Object.entries(KEY_LEVELS)) {
      const price = prices[coin]?.usd || 0
      const signal = getSignal(price, levels)

      const nearestSupportBelow = levels.support.find(s => s < price) || levels.support[levels.support.length - 1]
      const nearestResistanceAbove = levels.resistance.find(r => r > price) || levels.resistance[levels.resistance.length - 1]

      analysis[coin] = {
        ...signal,
        levels,
        currentPrice: price,
        distanceToSupport: price - nearestSupportBelow,
        distanceToSupportPct: ((price - nearestSupportBelow) / price) * 100,
        distanceToResistance: nearestResistanceAbove - price,
        distanceToResistancePct: ((nearestResistanceAbove - price) / price) * 100,
        fromCycleBottom: ((price - (coin === "bitcoin" ? 43000 : coin === "solana" ? 56 : 1300)) / (coin === "bitcoin" ? 43000 : coin === "solana" ? 56 : 1300)) * 100,
        toCycleTarget: ((levels.cycleTarget - price) / price) * 100,
      }
    }

    // Generate alerts
    const alerts = generateAlerts(prices, fearGreed)

    // Cycle position
    const btcPrice = prices.bitcoin?.usd || 43000
    const cycleBottom = 43000
    const cycleTarget = 175000
    const cycleProgress = Math.min(100, Math.max(0, ((btcPrice - cycleBottom) / (cycleTarget - cycleBottom)) * 100))
    const monthsElapsed = 0 // December 2026 = month 0
    const monthsTotal = 35

    return NextResponse.json({
      prices,
      fearGreed,
      portfolio,
      totalValue,
      totalCost,
      totalPL,
      totalPLPct,
      analysis,
      alerts,
      deployment: DEPLOYMENT_PLAN,
      cycle: {
        bottom: cycleBottom,
        target: cycleTarget,
        currentPrice: btcPrice,
        progress: cycleProgress,
        monthsElapsed,
        monthsTotal,
        phase: "Accumulation",
        milestones: [
          { price: 43000, label: "Bottom", reached: btcPrice >= 43000 },
          { price: 55000, label: "Recovery", reached: btcPrice >= 55000 },
          { price: 78000, label: "Pre-Halving", reached: btcPrice >= 78000 },
          { price: 126000, label: "ATH", reached: btcPrice >= 126000 },
          { price: 175000, label: "Cycle Target", reached: btcPrice >= 175000 },
        ],
      },
      lastUpdated: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error("Finance API error:", error)
    return NextResponse.json({ error: "Failed to fetch market data" }, { status: 500 })
  }
}
