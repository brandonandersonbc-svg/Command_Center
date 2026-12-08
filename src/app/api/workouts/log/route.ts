import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const limit = Number(url.searchParams.get("limit")) || 50
    const date = url.searchParams.get("date")

    let q = `SELECT * FROM "WorkoutLog"`
    if (date) q += ` WHERE "date" = '${date.replace(/'/g, "''")}'`
    q += ` ORDER BY "date" DESC, "createdAt" DESC LIMIT ${limit}`

    const logs: any[] = await prisma.$queryRawUnsafe(q)
    return NextResponse.json({ logs })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch logs" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { routineId, routineName, date, startTime, endTime, duration, exercises, notes, rating, bodyweight } = body
    if (!date || !exercises) return NextResponse.json({ error: "date and exercises required" }, { status: 400 })

    const id = gid()
    const now = new Date().toISOString()
    await prisma.$executeRawUnsafe(
      `INSERT INTO "WorkoutLog" ("id","routineId","routineName","date","startTime","endTime","duration","exercises","notes","rating","bodyweight","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, routineId || null, routineName || null, date, startTime || null, endTime || null, duration || null,
      typeof exercises === 'string' ? exercises : JSON.stringify(exercises), notes || null, rating || null, bodyweight || null, now
    )

    // Auto-detect PRs
    const exerciseList = typeof exercises === 'string' ? JSON.parse(exercises) : exercises
    const prsCreated: string[] = []

    for (const ex of exerciseList) {
      if (!ex.name || !ex.sets) continue
      for (const set of ex.sets) {
        if (!set.weight || !set.reps) continue
        const existing: any[] = await prisma.$queryRawUnsafe(
          `SELECT * FROM "PersonalRecord" WHERE "exerciseName" = ? AND "type" = 'WEIGHT' ORDER BY "value" DESC LIMIT 1`, ex.name
        )
        if (existing.length === 0 || Number(set.weight) > Number(existing[0].value)) {
          const prId = gid()
          await prisma.$executeRawUnsafe(
            `INSERT INTO "PersonalRecord" ("id","exerciseId","exerciseName","type","value","unit","date","previousRecord","notes","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?)`,
            prId, ex.exerciseId || null, ex.name, 'WEIGHT', set.weight, 'lbs', date, existing[0]?.value || null, `${set.reps} reps`, now
          )
          prsCreated.push(ex.name)
        }
      }
    }

    return NextResponse.json({ success: true, id, prsCreated })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to log workout" }, { status: 500 })
  }
}
