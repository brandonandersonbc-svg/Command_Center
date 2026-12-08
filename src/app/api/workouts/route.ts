import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const type = url.searchParams.get("type") // "routines" or "logs"

    if (type === "logs") {
      const limit = Number(url.searchParams.get("limit")) || 50
      const logs: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "WorkoutLog" ORDER BY "date" DESC LIMIT ${limit}`)
      return NextResponse.json({ logs })
    }

    const routines: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "WorkoutRoutine" WHERE "isActive" = 1 ORDER BY "name"`)
    return NextResponse.json({ routines })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, description, type, targetMuscles, estimatedDuration, difficulty, exercises } = body
    if (!name || !type || !exercises) return NextResponse.json({ error: "name, type, exercises required" }, { status: 400 })

    const id = gid()
    const now = new Date().toISOString()
    await prisma.$executeRawUnsafe(
      `INSERT INTO "WorkoutRoutine" ("id","name","description","type","targetMuscles","estimatedDuration","difficulty","exercises","createdAt") VALUES (?,?,?,?,?,?,?,?,?)`,
      id, name, description || null, type, targetMuscles || null, estimatedDuration || null, difficulty || 'INTERMEDIATE', typeof exercises === 'string' ? exercises : JSON.stringify(exercises), now
    )
    return NextResponse.json({ routine: { id, name, type } })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to create routine" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { id, ...fields } = body
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })

    const sets: string[] = []
    const vals: any[] = []
    for (const [k, v] of Object.entries(fields)) {
      if (["name","description","type","targetMuscles","estimatedDuration","difficulty","exercises","isActive"].includes(k)) {
        sets.push(`"${k}" = ?`)
        vals.push(k === "exercises" && typeof v !== "string" ? JSON.stringify(v) : v)
      }
    }
    sets.push(`"updatedAt" = ?`)
    vals.push(new Date().toISOString())
    vals.push(id)

    await prisma.$executeRawUnsafe(`UPDATE "WorkoutRoutine" SET ${sets.join(", ")} WHERE "id" = ?`, ...vals)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })
    await prisma.$executeRawUnsafe(`UPDATE "WorkoutRoutine" SET "isActive" = 0 WHERE "id" = ?`, id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
