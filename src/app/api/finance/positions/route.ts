import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const DEFAULT_POSITIONS: Record<string, { qty: number; avgCost: number }> = {
  bitcoin: { qty: 0.21446188, avgCost: 46884.64 },
  solana: { qty: 168.64663489, avgCost: 59.92 },
  ethereum: { qty: 4.44371343, avgCost: 1442.87 },
}

function gid() { return 'pp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET() {
  try {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "PortfolioPosition" ORDER BY "asset"`
    )

    if (rows.length === 0) {
      // Seed defaults
      const now = new Date().toISOString()
      for (const [asset, pos] of Object.entries(DEFAULT_POSITIONS)) {
        await prisma.$executeRawUnsafe(
          `INSERT OR IGNORE INTO "PortfolioPosition" ("id", "asset", "qty", "avgCost", "updatedAt") VALUES (?, ?, ?, ?, ?)`,
          gid(), asset, pos.qty, pos.avgCost, now
        )
      }
      const seeded: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "PortfolioPosition" ORDER BY "asset"`)
      const positions: Record<string, { qty: number; avgCost: number }> = {}
      for (const r of seeded) positions[r.asset] = { qty: Number(r.qty), avgCost: Number(r.avgCost) }
      return NextResponse.json({ positions })
    }

    const positions: Record<string, { qty: number; avgCost: number }> = {}
    for (const r of rows) positions[r.asset] = { qty: Number(r.qty), avgCost: Number(r.avgCost) }
    return NextResponse.json({ positions })
  } catch (error: any) {
    console.error("Positions GET error:", error)
    return NextResponse.json({ positions: DEFAULT_POSITIONS })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const now = new Date().toISOString()

    // Handle "log purchase" mode
    if (body.logPurchase) {
      const { asset, amountSpent, priceAt } = body.logPurchase
      if (!asset || !amountSpent || !priceAt) {
        return NextResponse.json({ error: "asset, amountSpent, and priceAt required" }, { status: 400 })
      }

      // Get current position
      let currentQty = DEFAULT_POSITIONS[asset]?.qty || 0
      let currentAvgCost = DEFAULT_POSITIONS[asset]?.avgCost || 0
      try {
        const rows: any[] = await prisma.$queryRawUnsafe(
          `SELECT * FROM "PortfolioPosition" WHERE "asset" = ?`, asset
        )
        if (rows.length > 0) {
          currentQty = Number(rows[0].qty)
          currentAvgCost = Number(rows[0].avgCost)
        }
      } catch {}

      const newQty = amountSpent / priceAt
      const totalQty = currentQty + newQty
      const newAvgCost = totalQty > 0
        ? ((currentQty * currentAvgCost) + (newQty * priceAt)) / totalQty
        : priceAt

      await prisma.$executeRawUnsafe(
        `INSERT INTO "PortfolioPosition" ("id", "asset", "qty", "avgCost", "updatedAt")
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT("asset") DO UPDATE SET "qty" = ?, "avgCost" = ?, "updatedAt" = ?`,
        gid(), asset, totalQty, newAvgCost, now,
        totalQty, newAvgCost, now
      )

      return NextResponse.json({
        success: true,
        asset,
        previousQty: currentQty,
        addedQty: newQty,
        newTotalQty: totalQty,
        previousAvgCost: currentAvgCost,
        newAvgCost,
      })
    }

    // Handle direct position update
    if (body.positions) {
      for (const [asset, pos] of Object.entries(body.positions as Record<string, { qty: number; avgCost: number }>)) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO "PortfolioPosition" ("id", "asset", "qty", "avgCost", "updatedAt")
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT("asset") DO UPDATE SET "qty" = ?, "avgCost" = ?, "updatedAt" = ?`,
          gid(), asset, pos.qty, pos.avgCost, now,
          pos.qty, pos.avgCost, now
        )
      }
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "Provide positions or logPurchase" }, { status: 400 })
  } catch (error: any) {
    console.error("Positions PUT error:", error)
    return NextResponse.json({ error: "Failed to update positions" }, { status: 500 })
  }
}
