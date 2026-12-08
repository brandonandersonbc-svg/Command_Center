import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const muscleGroup = url.searchParams.get("muscleGroup")
    const equipmentType = url.searchParams.get("equipmentType")
    const search = url.searchParams.get("search")

    let q = `SELECT * FROM "Exercise" WHERE 1=1`
    if (muscleGroup) q += ` AND "muscleGroup" = '${muscleGroup.replace(/'/g, "''")}'`
    if (equipmentType) q += ` AND "equipmentType" = '${equipmentType.replace(/'/g, "''")}'`
    if (search) q += ` AND LOWER("name") LIKE '%${search.toLowerCase().replace(/'/g, "''")}%'`
    q += ` ORDER BY "muscleGroup", "name"`

    const exercises: any[] = await prisma.$queryRawUnsafe(q)
    return NextResponse.json({ exercises })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch exercises" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, description, muscleGroup, secondaryMuscles, equipmentType, difficulty, videoUrl, instructions, tips } = body
    if (!name || !muscleGroup || !equipmentType) return NextResponse.json({ error: "name, muscleGroup, equipmentType required" }, { status: 400 })

    const id = gid()
    const now = new Date().toISOString()
    await prisma.$executeRawUnsafe(
      `INSERT INTO "Exercise" ("id","name","description","muscleGroup","secondaryMuscles","equipmentType","difficulty","videoUrl","instructions","tips","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      id, name, description || null, muscleGroup, secondaryMuscles || null, equipmentType, difficulty || 'INTERMEDIATE', videoUrl || null, instructions || null, tips || null, now
    )
    return NextResponse.json({ exercise: { id, name, muscleGroup, equipmentType } })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to create exercise" }, { status: 500 })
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
      if (["name","description","muscleGroup","secondaryMuscles","equipmentType","difficulty","videoUrl","instructions","tips"].includes(k)) {
        sets.push(`"${k}" = ?`)
        vals.push(v)
      }
    }
    sets.push(`"updatedAt" = ?`)
    vals.push(new Date().toISOString())
    vals.push(id)

    await prisma.$executeRawUnsafe(`UPDATE "Exercise" SET ${sets.join(", ")} WHERE "id" = ?`, ...vals)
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
    await prisma.$executeRawUnsafe(`DELETE FROM "Exercise" WHERE "id" = ?`, id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
