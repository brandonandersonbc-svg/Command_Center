import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const date = url.searchParams.get("date") || new Date().toISOString().slice(0, 10)

    let day: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "NutritionDay" WHERE "date" = ?`, date)

    if (day.length === 0) {
      return NextResponse.json({
        date,
        targetCalories: 2500, targetProtein: 180, targetCarbs: 300, targetFat: 80,
        totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
        waterGlasses: 0
      })
    }

    return NextResponse.json(day[0])
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch summary" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { date, targetCalories, targetProtein, targetCarbs, targetFat, waterGlasses, bodyweight, notes } = body
    if (!date) return NextResponse.json({ error: "date required" }, { status: 400 })

    const existing: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "NutritionDay" WHERE "date" = ?`, date)

    if (existing.length > 0) {
      const sets: string[] = []
      const vals: any[] = []
      if (targetCalories !== undefined) { sets.push(`"targetCalories" = ?`); vals.push(targetCalories) }
      if (targetProtein !== undefined) { sets.push(`"targetProtein" = ?`); vals.push(targetProtein) }
      if (targetCarbs !== undefined) { sets.push(`"targetCarbs" = ?`); vals.push(targetCarbs) }
      if (targetFat !== undefined) { sets.push(`"targetFat" = ?`); vals.push(targetFat) }
      if (waterGlasses !== undefined) { sets.push(`"waterGlasses" = ?`); vals.push(waterGlasses) }
      if (bodyweight !== undefined) { sets.push(`"bodyweight" = ?`); vals.push(bodyweight) }
      if (notes !== undefined) { sets.push(`"notes" = ?`); vals.push(notes) }
      vals.push(date)

      if (sets.length > 0) {
        await prisma.$executeRawUnsafe(`UPDATE "NutritionDay" SET ${sets.join(", ")} WHERE "date" = ?`, ...vals)
      }
    } else {
      const id = gid()
      await prisma.$executeRawUnsafe(
        `INSERT INTO "NutritionDay" ("id","date","targetCalories","targetProtein","targetCarbs","targetFat","waterGlasses","bodyweight","notes","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?)`,
        id, date, targetCalories || 2500, targetProtein || 180, targetCarbs || 300, targetFat || 80, waterGlasses || 0, bodyweight || null, notes || null, new Date().toISOString()
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update summary" }, { status: 500 })
  }
}
