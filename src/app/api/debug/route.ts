import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const tables = ["Note", "Task", "Exercise", "WorkoutRoutine", "WorkoutLog", "PersonalRecord", "Food", "FoodLog", "NutritionDay", "CalendarEvent", "Course"]
  const results: Record<string, any> = {}

  for (const table of tables) {
    try {
      const rows: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as cnt FROM "${table}"`)
      results[table] = { exists: true, count: Number(rows[0]?.cnt || 0) }
    } catch (e: any) {
      results[table] = { exists: false, error: e.message?.slice(0, 100) }
    }
  }

  // Test raw connection
  let connectionOk = false
  try {
    await prisma.$queryRawUnsafe(`SELECT 1`)
    connectionOk = true
  } catch {}

  return NextResponse.json({ connectionOk, tables: results })
}
