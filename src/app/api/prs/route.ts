import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const exerciseName = url.searchParams.get("exerciseName")

    let q = `SELECT * FROM "PersonalRecord"`
    if (exerciseName) q += ` WHERE "exerciseName" = '${exerciseName.replace(/'/g, "''")}'`
    q += ` ORDER BY "date" DESC`

    const records: any[] = await prisma.$queryRawUnsafe(q)

    // Get latest PR per exercise
    const latestByExercise: Record<string, any> = {}
    for (const r of records) {
      if (!latestByExercise[r.exerciseName] || Number(r.value) > Number(latestByExercise[r.exerciseName].value)) {
        latestByExercise[r.exerciseName] = r
      }
    }

    return NextResponse.json({ records, latestByExercise: Object.values(latestByExercise) })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch PRs" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { exerciseId, exerciseName, type, value, unit, date, notes } = body
    if (!exerciseName || !value || !date) return NextResponse.json({ error: "exerciseName, value, date required" }, { status: 400 })

    const existing: any[] = await prisma.$queryRawUnsafe(
      `SELECT "value" FROM "PersonalRecord" WHERE "exerciseName" = ? AND "type" = ? ORDER BY "value" DESC LIMIT 1`,
      exerciseName, type || 'WEIGHT'
    )

    const id = gid()
    const now = new Date().toISOString()
    await prisma.$executeRawUnsafe(
      `INSERT INTO "PersonalRecord" ("id","exerciseId","exerciseName","type","value","unit","date","previousRecord","notes","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?)`,
      id, exerciseId || null, exerciseName, type || 'WEIGHT', value, unit || 'lbs', date, existing[0]?.value || null, notes || null, now
    )
    return NextResponse.json({ success: true, id, isNewPR: !existing[0] || value > Number(existing[0].value) })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to add PR" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })
    await prisma.$executeRawUnsafe(`DELETE FROM "PersonalRecord" WHERE "id" = ?`, id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
