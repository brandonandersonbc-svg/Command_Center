import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const date = url.searchParams.get("date") || new Date().toISOString().slice(0, 10)
    const range = url.searchParams.get("range")

    if (range) {
      const days = parseInt(range)
      const startDate = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
      const logs: any[] = await prisma.$queryRawUnsafe(
        `SELECT * FROM "FoodLog" WHERE "date" >= ? ORDER BY "date" DESC, "meal", "createdAt"`, startDate
      )
      return NextResponse.json({ logs })
    }

    const logs: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "FoodLog" WHERE "date" = ? ORDER BY "meal", "createdAt"`, date
    )

    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 }
    for (const l of logs) {
      totals.calories += Number(l.calories) || 0
      totals.protein += Number(l.protein) || 0
      totals.carbs += Number(l.carbs) || 0
      totals.fat += Number(l.fat) || 0
    }

    let dayRecord: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "NutritionDay" WHERE "date" = ?`, date)

    return NextResponse.json({ logs, totals, day: dayRecord[0] || null, date })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch nutrition" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { date, meal, foodId, foodName, servings, calories, protein, carbs, fat, notes } = body
    if (!date || !meal || !foodName) return NextResponse.json({ error: "date, meal, foodName required" }, { status: 400 })

    const id = gid()
    const now = new Date().toISOString()
    const adjCalories = (calories || 0) * (servings || 1)
    const adjProtein = (protein || 0) * (servings || 1)
    const adjCarbs = (carbs || 0) * (servings || 1)
    const adjFat = (fat || 0) * (servings || 1)

    await prisma.$executeRawUnsafe(
      `INSERT INTO "FoodLog" ("id","date","meal","foodId","foodName","servings","calories","protein","carbs","fat","notes","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, date, meal, foodId || null, foodName, servings || 1, adjCalories, adjProtein, adjCarbs, adjFat, notes || null, now
    )

    // Update daily totals
    const dayLogs: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "FoodLog" WHERE "date" = ?`, date)
    const totalCal = dayLogs.reduce((s, l) => s + (Number(l.calories) || 0), 0)
    const totalPro = dayLogs.reduce((s, l) => s + (Number(l.protein) || 0), 0)
    const totalCarb = dayLogs.reduce((s, l) => s + (Number(l.carbs) || 0), 0)
    const totalFat2 = dayLogs.reduce((s, l) => s + (Number(l.fat) || 0), 0)

    const existing: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "NutritionDay" WHERE "date" = ?`, date)
    if (existing.length > 0) {
      await prisma.$executeRawUnsafe(
        `UPDATE "NutritionDay" SET "totalCalories" = ?, "totalProtein" = ?, "totalCarbs" = ?, "totalFat" = ? WHERE "date" = ?`,
        totalCal, totalPro, totalCarb, totalFat2, date
      )
    } else {
      const dayId = gid()
      await prisma.$executeRawUnsafe(
        `INSERT INTO "NutritionDay" ("id","date","totalCalories","totalProtein","totalCarbs","totalFat","createdAt") VALUES (?,?,?,?,?,?,?)`,
        dayId, date, totalCal, totalPro, totalCarb, totalFat2, now
      )
    }

    return NextResponse.json({ success: true, id, dailyTotals: { calories: totalCal, protein: totalPro, carbs: totalCarb, fat: totalFat2 } })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to log food" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    const date = url.searchParams.get("date")
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })

    await prisma.$executeRawUnsafe(`DELETE FROM "FoodLog" WHERE "id" = ?`, id)

    // Recalculate daily totals if date provided
    if (date) {
      const dayLogs: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "FoodLog" WHERE "date" = ?`, date)
      const totalCal = dayLogs.reduce((s, l) => s + (Number(l.calories) || 0), 0)
      const totalPro = dayLogs.reduce((s, l) => s + (Number(l.protein) || 0), 0)
      const totalCarb = dayLogs.reduce((s, l) => s + (Number(l.carbs) || 0), 0)
      const totalFat2 = dayLogs.reduce((s, l) => s + (Number(l.fat) || 0), 0)
      await prisma.$executeRawUnsafe(
        `UPDATE "NutritionDay" SET "totalCalories" = ?, "totalProtein" = ?, "totalCarbs" = ?, "totalFat" = ? WHERE "date" = ?`,
        totalCal, totalPro, totalCarb, totalFat2, date
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
